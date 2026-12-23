/* routes/chat.js - chat messages of one request.
   Only the learner and the tutor of that request can read or write. */
const express = require('express');
const { data, saveData, nextId, getUser } = require('../data');

const router = express.Router();

// Helper: get the request only if the user is its learner or tutor
function getMyRequest(requestId, user) {
  const request = data.requests.find(r => r.id === Number(requestId));
  if (!request) return null;
  if (request.learner_id !== user.id && request.tutor_id !== user.id) return null;
  return request;
}

// GET /api/chat/:id/messages?after=5 - messages newer than message 5
router.get('/:id/messages', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first.' });
  const request = getMyRequest(req.params.id, user);
  if (!request) return res.status(403).json({ error: 'This chat is not yours.' });

  const after = Number(req.query.after) || 0;
  const newMessages = data.messages.filter(m => m.request_id === request.id && m.id > after);
  const result = newMessages.map(function (m) {
    const sender = data.users.find(u => u.id === m.sender_id);
    return Object.assign({}, m, { sender_name: sender.name });
  });
  res.json(result);
});

// POST /api/chat/:id/messages - send a message
router.post('/:id/messages', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first.' });
  const request = getMyRequest(req.params.id, user);
  if (!request) return res.status(403).json({ error: 'This chat is not yours.' });
  if (request.status !== 'accepted') return res.status(400).json({ error: 'The chat is closed.' });

  const text = (req.body.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Write a message first.' });
  if (text.length > 500) return res.status(400).json({ error: 'Message is too long (max 500).' });

  data.messages.push({
    id: nextId(data.messages), request_id: request.id, sender_id: user.id,
    text: text, created_at: new Date().toISOString()
  });
  saveData();
  res.json({ message: 'Sent.' });
});

module.exports = router;
