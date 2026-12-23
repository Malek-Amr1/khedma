/* routes/admin.js - admin only: users, requests, and simple reports. */
const express = require('express');
const db = require('../database/db');
const { requireAdmin } = require('./auth');

const router = express.Router();

// Every route in this file is for admins only
router.use(requireAdmin);

// GET /api/admin/users
router.get('/users', (req, res) => {
  res.json(db.prepare('SELECT id, name, email, is_admin, is_blocked FROM users ORDER BY id').all());
});

// POST /api/admin/users/:id/block - block or unblock
router.post('/users/:id/block', (req, res) => {
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  if (user.is_admin) return res.status(400).json({ error: 'You cannot block an admin.' });
  db.prepare('UPDATE users SET is_blocked = ? WHERE id = ?').run(user.is_blocked ? 0 : 1, user.id);
  res.json({ message: 'Updated.' });
});

// GET /api/admin/requests
router.get('/requests', (req, res) => {
  res.json(db.prepare(`SELECT r.id, r.lecture_title, r.status, u.name AS learner_name
    FROM requests r JOIN users u ON u.id = r.learner_id ORDER BY r.id DESC`).all());
});

// DELETE /api/admin/requests/:id - also removes its messages and ratings
router.delete('/requests/:id', (req, res) => {
  db.prepare('DELETE FROM messages WHERE request_id = ?').run(req.params.id);
  db.prepare('DELETE FROM ratings WHERE request_id = ?').run(req.params.id);
  db.prepare('DELETE FROM requests WHERE id = ?').run(req.params.id);
  res.json({ message: 'Request deleted.' });
});

// GET /api/admin/reports - simple counts
router.get('/reports', (req, res) => {
  res.json({
    users: db.prepare('SELECT COUNT(*) AS n FROM users').get().n,
    requests: db.prepare('SELECT COUNT(*) AS n FROM requests').get().n,
    completed: db.prepare("SELECT COUNT(*) AS n FROM requests WHERE status = 'completed'").get().n
  });
});

module.exports = router;
