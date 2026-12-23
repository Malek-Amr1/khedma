/* routes/profile.js - user info, courses a user can explain, average rating. */
const express = require('express');
const db = require('../database/db');
const { requireLogin } = require('./auth');

const router = express.Router();

// POST /api/profile/courses - save the courses I can explain
router.post('/courses', requireLogin, (req, res) => {
  const ids = Array.isArray(req.body.course_ids) ? req.body.course_ids : [];
  db.prepare('DELETE FROM tutor_courses WHERE user_id = ?').run(req.user.id);
  const add = db.prepare('INSERT OR IGNORE INTO tutor_courses (user_id, course_id) VALUES (?, ?)');
  for (const id of ids) {
    if (db.prepare('SELECT id FROM courses WHERE id = ?').get(Number(id))) add.run(req.user.id, Number(id));
  }
  res.json({ message: 'Courses saved.' });
});

// GET /api/profile/me or /api/profile/:id
router.get('/:id', requireLogin, (req, res) => {
  const id = req.params.id === 'me' ? req.user.id : Number(req.params.id);
  const user = db.prepare('SELECT id, name, email, created_at FROM users WHERE id = ?').get(id);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  const courses = db.prepare(`SELECT c.id, c.name, c.code FROM tutor_courses tc
    JOIN courses c ON c.id = tc.course_id WHERE tc.user_id = ?`).all(id);
  const stats = db.prepare('SELECT AVG(stars) AS average, COUNT(*) AS total FROM ratings WHERE tutor_id = ?').get(id);
  const reviews = db.prepare(`SELECT r.stars, r.comment, u.name AS learner_name FROM ratings r
    JOIN users u ON u.id = r.learner_id WHERE r.tutor_id = ? ORDER BY r.id DESC LIMIT 5`).all(id);

  res.json({ user, courses, average: stats.average, total: stats.total, reviews, isMe: id === req.user.id });
});

module.exports = router;
