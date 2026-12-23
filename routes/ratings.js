/* routes/ratings.js - the learner rates the tutor after a completed session. */
const express = require('express');
const db = require('../database/db');
const { requireLogin } = require('./auth');

const router = express.Router();

// GET /api/ratings/:requestId - has this request been rated already?
router.get('/:requestId', requireLogin, (req, res) => {
  const rating = db.prepare('SELECT * FROM ratings WHERE request_id = ?').get(req.params.requestId);
  res.json({ rated: !!rating, rating: rating || null });
});

// POST /api/ratings - save a rating
router.post('/', requireLogin, (req, res) => {
  const requestId = Number(req.body.request_id);
  const stars = Number(req.body.stars);
  const comment = (req.body.comment || '').trim();

  const request = db.prepare('SELECT * FROM requests WHERE id = ?').get(requestId);
  if (!request || request.learner_id !== req.user.id) return res.status(403).json({ error: 'Only the learner can rate.' });
  if (request.status !== 'completed') return res.status(400).json({ error: 'Complete the session before rating.' });
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) return res.status(400).json({ error: 'Choose 1 to 5 stars.' });
  if (comment.length > 300) return res.status(400).json({ error: 'Comment is too long (max 300).' });
  if (db.prepare('SELECT id FROM ratings WHERE request_id = ?').get(requestId)) {
    return res.status(400).json({ error: 'You already rated this session.' });
  }

  db.prepare('INSERT INTO ratings (request_id, tutor_id, learner_id, stars, comment) VALUES (?, ?, ?, ?, ?)')
    .run(requestId, request.tutor_id, req.user.id, stars, comment);
  res.json({ message: 'Thank you for your rating!' });
});

module.exports = router;
