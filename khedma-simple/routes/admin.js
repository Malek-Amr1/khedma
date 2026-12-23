/* routes/admin.js - admin only: users, requests, and simple reports. */
const express = require('express');
const { data, saveData, getUser, newestFirst } = require('../data');

const router = express.Router();

// Helper: returns the user only if he or she is an admin
function getAdmin(req) {
  const user = getUser(req);
  return user && user.is_admin ? user : null;
}

// GET /api/admin/users
router.get('/users', (req, res) => {
  if (!getAdmin(req)) return res.status(403).json({ error: 'Admins only.' });
  res.json(data.users.map(u => ({ id: u.id, name: u.name, email: u.email, is_admin: u.is_admin, is_blocked: u.is_blocked })));
});

// POST /api/admin/users/:id/block - block or unblock
router.post('/users/:id/block', (req, res) => {
  if (!getAdmin(req)) return res.status(403).json({ error: 'Admins only.' });

  const user = data.users.find(u => u.id === Number(req.params.id));
  if (!user) return res.status(404).json({ error: 'User not found.' });
  if (user.is_admin) return res.status(400).json({ error: 'You cannot block an admin.' });

  user.is_blocked = !user.is_blocked;
  saveData();
  res.json({ message: 'Updated.' });
});

// GET /api/admin/requests
router.get('/requests', (req, res) => {
  if (!getAdmin(req)) return res.status(403).json({ error: 'Admins only.' });
  const list = newestFirst(data.requests).map(function (r) {
    const learner = data.users.find(u => u.id === r.learner_id);
    return { id: r.id, lecture_title: r.lecture_title, status: r.status, learner_name: learner.name };
  });
  res.json(list);
});

// DELETE /api/admin/requests/:id - also removes its messages and ratings
router.delete('/requests/:id', (req, res) => {
  if (!getAdmin(req)) return res.status(403).json({ error: 'Admins only.' });

  const id = Number(req.params.id);
  data.messages = data.messages.filter(m => m.request_id !== id);
  data.ratings = data.ratings.filter(r => r.request_id !== id);
  data.requests = data.requests.filter(r => r.id !== id);
  saveData();
  res.json({ message: 'Request deleted.' });
});

// GET /api/admin/reports - simple counts
router.get('/reports', (req, res) => {
  if (!getAdmin(req)) return res.status(403).json({ error: 'Admins only.' });
  res.json({
    users: data.users.length,
    requests: data.requests.length,
    completed: data.requests.filter(r => r.status === 'completed').length
  });
});

module.exports = router;
