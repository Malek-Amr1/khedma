/* routes/auth.js - register and login.
   There are no sessions: the page keeps the user in the browser (localStorage)
   and sends the user id with every request. */
const express = require('express');
const { data, saveData, nextId } = require('../data');

const router = express.Router();

// Send back only the safe parts of a user (never the password)
function publicUser(user) {
  return { id: user.id, name: user.name, email: user.email, is_admin: user.is_admin };
}

// POST /api/auth/register
router.post('/register', (req, res) => {
  const name = (req.body.name || '').trim();
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';

  if (!name || !email || !password) return res.status(400).json({ error: 'Please fill in all fields.' });
  if (!email.endsWith('@ejust.edu.eg')) return res.status(400).json({ error: 'Use your @ejust.edu.eg email.' });
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  if (data.users.find(u => u.email === email)) return res.status(400).json({ error: 'This email is already registered.' });

  const user = {
    id: nextId(data.users), name: name, email: email, password: password,
    is_admin: false, is_blocked: false, created_at: new Date().toISOString()
  };
  data.users.push(user);
  saveData();
  res.json({ message: 'Account created.', user: publicUser(user) });
});

// POST /api/auth/login
router.post('/login', (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const password = req.body.password || '';

  const user = data.users.find(u => u.email === email && u.password === password);
  if (!user) return res.status(400).json({ error: 'Wrong email or password.' });
  if (user.is_blocked) return res.status(403).json({ error: 'This account is blocked.' });

  res.json({ message: 'Logged in.', user: publicUser(user) });
});

module.exports = router;
