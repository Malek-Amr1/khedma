/* routes/chat.js - chat messages of one request.
   Only the learner and the tutor of that request can read or write. */
const express = require('express');
const db = require('../database/db');
const { requireLogin } = require('./auth');

const router = express.Router();

// Helper: get the request only if the user is its learner or tutor
function getMyRequest(requestId, userId) {
  const request = db.prepare('SELECT * FROM requests WHERE id = ?').get(requestId);
  if (!request) return null;
  if (request.learner_id !== userId && request.tutor_id !== userId) return null;
  return request;
}

// GET /api/chat/:id/messages?after=5 - messages newer than message 5
router.get('/:id/messages', requireLogin, (req, res) => {
  if (!getMyRequest(req.params.id, req.user.id)) return res.status(403).json({ error: 'This chat is not yours.' });
  const after = Number(req.query.after) || 0;
  const messages = db.prepare(`SELECT m.id, m.sender_id, m.text, m.created_at, u.name AS sender_name
    FROM messages m JOIN users u ON u.id = m.sender_id
    WHERE m.request_id = ? AND m.id > ? ORDER BY m.id`).all(req.params.id, after);
  res.json(messages);
});

// POST /api/chat/:id/messages - send a message
router.post('/:id/messages', requireLogin, (req, res) => {
  const request = getMyRequest(req.params.id, req.user.id);
  if (!request) return res.status(403).json({ error: 'This chat is not yours.' });
  if (request.status !== 'accepted') return res.status(400).json({ error: 'The chat is closed.' });

  const text = (req.body.text || '').trim();
  if (!text) return res.status(400).json({ error: 'Write a message first.' });
  if (text.length > 500) return res.status(400).json({ error: 'Message is too long (max 500).' });

  db.prepare('INSERT INTO messages (request_id, sender_id, text) VALUES (?, ?, ?)').run(request.id, req.user.id, text);
  res.json({ message: 'Sent.' });
});

module.exports = router;
