/* routes/ratings.js - the learner rates the tutor after a completed session. */
const express = require('express');
const { data, saveData, nextId, getUser } = require('../data');

const router = express.Router();

// POST /api/ratings - save a rating
router.post('/', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first.' });

  const requestId = Number(req.body.request_id);
  const stars = Number(req.body.stars);
  const comment = (req.body.comment || '').trim();

  const request = data.requests.find(r => r.id === requestId);
  if (!request || request.learner_id !== user.id) return res.status(403).json({ error: 'Only the learner can rate.' });
  if (request.status !== 'completed') return res.status(400).json({ error: 'Complete the session before rating.' });
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return res.status(400).json({ error: 'Choose 1 to 5 stars.' });
  if (comment.length > 300) return res.status(400).json({ error: 'Comment is too long (max 300).' });
  if (data.ratings.find(r => r.request_id === requestId)) return res.status(400).json({ error: 'You already rated this session.' });

  data.ratings.push({
    id: nextId(data.ratings), request_id: requestId, tutor_id: request.tutor_id, learner_id: user.id,
    stars: stars, comment: comment, created_at: new Date().toISOString()
  });
  saveData();
  res.json({ message: 'Thank you for your rating!' });
});

module.exports = router;
