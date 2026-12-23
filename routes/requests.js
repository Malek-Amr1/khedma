/* routes/requests.js - everything about help requests:
   list, create, details, accept, complete, mark paid, and "my sessions". */
const express = require('express');
const db = require('../database/db');
const { requireLogin } = require('./auth');

const router = express.Router();

// Shared SQL: a request together with its course and people names
const SELECT_REQUEST = `
  SELECT r.*, c.name AS course_name, c.code AS course_code,
         l.name AS learner_name, t.name AS tutor_name
  FROM requests r
  JOIN courses c ON c.id = r.course_id
  JOIN users l ON l.id = r.learner_id
  LEFT JOIN users t ON t.id = r.tutor_id`;

// GET /api/requests/courses - all courses (for dropdowns)
router.get('/courses', (req, res) => {
  res.json(db.prepare('SELECT * FROM courses ORDER BY name').all());
});

// GET /api/requests/latest - latest 5 open requests (landing page)
router.get('/latest', (req, res) => {
  res.json(db.prepare(SELECT_REQUEST + " WHERE r.status = 'open' ORDER BY r.id DESC LIMIT 5").all());
});

// GET /api/requests/mine - my requests as learner and as tutor
router.get('/mine', requireLogin, (req, res) => {
  const asLearner = db.prepare(SELECT_REQUEST + ' WHERE r.learner_id = ? ORDER BY r.id DESC').all(req.user.id);
  const asTutor = db.prepare(SELECT_REQUEST + ' WHERE r.tutor_id = ? ORDER BY r.id DESC').all(req.user.id);
  res.json({ asLearner, asTutor });
});

// GET /api/requests?course=1&price=free|paid - open requests with filters
router.get('/', (req, res) => {
  let sql = SELECT_REQUEST + " WHERE r.status = 'open'";
  const params = [];
  if (req.query.course) {
    sql += ' AND r.course_id = ?';
    params.push(req.query.course);
  }
  if (req.query.price === 'free') sql += ' AND r.budget = 0';
  if (req.query.price === 'paid') sql += ' AND r.budget > 0';
  sql += ' ORDER BY r.id DESC';
  res.json(db.prepare(sql).all(...params));
});

// GET /api/requests/:id - one request
router.get('/:id', (req, res) => {
  const request = db.prepare(SELECT_REQUEST + ' WHERE r.id = ?').get(req.params.id);
  if (!request) return res.status(404).json({ error: 'Request not found.' });
  res.json(request);
});

// POST /api/requests - create a new request
router.post('/', requireLogin, (req, res) => {
  const courseId = Number(req.body.course_id);
  const title = (req.body.lecture_title || '').trim();
  const description = (req.body.description || '').trim();
  const budget = Number(req.body.budget);
  const time = (req.body.preferred_time || '').trim();

  const course = db.prepare('SELECT id FROM courses WHERE id = ?').get(courseId);
  if (!course) return res.status(400).json({ error: 'Please choose a course.' });
  if (!title || !description || !time) return res.status(400).json({ error: 'Please fill in all fields.' });
  if (req.body.budget === '' || isNaN(budget) || budget < 0) return res.status(400).json({ error: 'Budget must be a number, 0 or more.' });

  const result = db.prepare(`INSERT INTO requests (learner_id, course_id, lecture_title, description, budget, preferred_time)
    VALUES (?, ?, ?, ?, ?, ?)`).run(req.user.id, courseId, title, description, budget, time);
  res.json({ id: result.lastInsertRowid });
});

// POST /api/requests/:id/accept - a tutor says "I'll explain"
router.post('/:id/accept', requireLogin, (req, res) => {
  const request = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
  if (!request) return res.status(404).json({ error: 'Request not found.' });
  if (request.learner_id === req.user.id) return res.status(400).json({ error: 'You cannot accept your own request.' });

  // Only works while the request is still open
  const result = db.prepare("UPDATE requests SET tutor_id = ?, status = 'accepted' WHERE id = ? AND status = 'open'")
    .run(req.user.id, request.id);
  if (result.changes === 0) return res.status(400).json({ error: 'Someone already accepted this request.' });
  res.json({ message: 'Accepted.' });
});

// POST /api/requests/:id/complete - the learner marks the session as completed
router.post('/:id/complete', requireLogin, (req, res) => {
  const request = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
  if (!request || request.learner_id !== req.user.id) return res.status(403).json({ error: 'Only the learner can do this.' });
  if (request.status !== 'accepted') return res.status(400).json({ error: 'The session is not in progress.' });
  db.prepare("UPDATE requests SET status = 'completed' WHERE id = ?").run(request.id);
  res.json({ message: 'Session completed.' });
});

// POST /api/requests/:id/paid - the learner marks the session as paid (status only)
router.post('/:id/paid', requireLogin, (req, res) => {
  const request = db.prepare('SELECT * FROM requests WHERE id = ?').get(req.params.id);
  if (!request || request.learner_id !== req.user.id) return res.status(403).json({ error: 'Only the learner can do this.' });
  if (!request.tutor_id) return res.status(400).json({ error: 'No tutor yet.' });
  db.prepare('UPDATE requests SET is_paid = 1 WHERE id = ?').run(request.id);
  res.json({ message: 'Marked as paid.' });
});

module.exports = router;
