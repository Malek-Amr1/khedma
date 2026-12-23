/* routes/auth.js - register, login, logout, and "who am I".
   It also exports two helper functions used by the other route files. */
const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../database/db');

const router = express.Router();

// Helper: only logged-in users may continue. Puts the user in req.user.
function requireLogin(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ error: 'Please log in first.' });
  const user = db.prepare('SELECT id, name, email, is_admin, is_blocked FROM users WHERE id = ?').get(req.session.userId);
  if (!user || user.is_blocked) {
    req.session.destroy();
    return res.status(403).json({ error: 'Your account is not allowed to use Khedma.' });
  }
  req.user = user;
  next();
}

// Helper: only admins may continue
function requireAdmin(req, res, next) {
  requireLogin(req, res, function () {
    if (!req.user.is_admin) return res.status(403).json({ error: 'Admins only.' });
    next();
  });
}

// POST /api/auth/register
router.post('/register', (req, res) => {
  const name = (req.body.name || '').trim();
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';

  if (!name || !email || !password) return res.status(400).json({ error: 'Please fill in all fields.' });
  if (!email.endsWith('@ejust.edu.eg')) return res.status(400).json({ error: 'Use your @ejust.edu.eg email.' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });

  const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (exists) return res.status(400).json({ error: 'This email is already registered.' });

  const hash = bcrypt.hashSync(password, 10);
  const result = db.prepare('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)').run(name, email, hash);
  req.session.userId = result.lastInsertRowid;
  res.json({ message: 'Account created.' });
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(400).json({ error: 'Wrong email or password.' });
  }
  if (user.is_blocked) return res.status(403).json({ error: 'This account is blocked.' });

  req.session.userId = user.id;
  res.json({ message: 'Logged in.' });
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  req.session.destroy();
  res.json({ message: 'Logged out.' });
});

// GET /api/auth/me - returns the logged-in user (or 401)
router.get('/me', requireLogin, (req, res) => {
  res.json(req.user);
});

module.exports = { router, requireLogin, requireAdmin };
