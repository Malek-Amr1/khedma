/* routes/requests.js - everything about help requests:
   list, create, details, accept, complete, mark paid, and "my sessions". */
const express = require('express');
const { data, saveData, nextId, getUser, newestFirst, withNames } = require('../data');

const router = express.Router();

// GET /api/requests/courses - all courses (for dropdowns)
router.get('/courses', (req, res) => {
  res.json(data.courses.slice().sort((a, b) => a.name.localeCompare(b.name)));
});

// GET /api/requests/latest - latest 5 open requests (home page)
router.get('/latest', (req, res) => {
  const open = data.requests.filter(r => r.status === 'open');
  res.json(newestFirst(open).slice(0, 5).map(withNames));
});

// GET /api/requests/mine - my requests as learner and as tutor
router.get('/mine', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first.' });

  const asLearner = data.requests.filter(r => r.learner_id === user.id);
  const asTutor = data.requests.filter(r => r.tutor_id === user.id);
  res.json({ asLearner: newestFirst(asLearner).map(withNames), asTutor: newestFirst(asTutor).map(withNames) });
});

// GET /api/requests?course=1&price=free|paid - open requests with filters
router.get('/', (req, res) => {
  let list = data.requests.filter(r => r.status === 'open');
  if (req.query.course) list = list.filter(r => r.course_id === Number(req.query.course));
  if (req.query.price === 'free') list = list.filter(r => r.budget === 0);
  if (req.query.price === 'paid') list = list.filter(r => r.budget > 0);
  res.json(newestFirst(list).map(withNames));
});

// GET /api/requests/:id - one request
router.get('/:id', (req, res) => {
  const request = data.requests.find(r => r.id === Number(req.params.id));
  if (!request) return res.status(404).json({ error: 'Request not found.' });
  res.json(withNames(request));
});

// POST /api/requests - create a new request
router.post('/', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first.' });

  const courseId = Number(req.body.course_id);
  const title = (req.body.lecture_title || '').trim();
  const description = (req.body.description || '').trim();
  const budget = Number(req.body.budget);
  const time = (req.body.preferred_time || '').trim();

  if (!data.courses.find(c => c.id === courseId)) return res.status(400).json({ error: 'Please choose a course.' });
  if (!title || !description || !time) return res.status(400).json({ error: 'Please fill in all fields.' });
  if (req.body.budget === '' || isNaN(budget) || budget < 0) return res.status(400).json({ error: 'Budget must be a number, 0 or more.' });

  const request = {
    id: nextId(data.requests), learner_id: user.id, tutor_id: null, course_id: courseId,
    lecture_title: title, description: description, budget: budget, preferred_time: time,
    status: 'open', is_paid: false, created_at: new Date().toISOString()
  };
  data.requests.push(request);
  saveData();
  res.json({ id: request.id });
});

// POST /api/requests/:id/accept - a tutor says "I'll explain"
router.post('/:id/accept', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first.' });

  const request = data.requests.find(r => r.id === Number(req.params.id));
  if (!request) return res.status(404).json({ error: 'Request not found.' });
  if (request.learner_id === user.id) return res.status(400).json({ error: 'You cannot accept your own request.' });
  if (request.status !== 'open') return res.status(400).json({ error: 'Someone already accepted this request.' });

  request.tutor_id = user.id;
  request.status = 'accepted';
  saveData();
  res.json({ message: 'Accepted.' });
});

// POST /api/requests/:id/complete - the learner marks the session as completed
router.post('/:id/complete', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first.' });

  const request = data.requests.find(r => r.id === Number(req.params.id));
  if (!request || request.learner_id !== user.id) return res.status(403).json({ error: 'Only the learner can do this.' });
  if (request.status !== 'accepted') return res.status(400).json({ error: 'The session is not in progress.' });

  request.status = 'completed';
  saveData();
  res.json({ message: 'Session completed.' });
});

// POST /api/requests/:id/paid - the learner marks the session as paid (status only)
router.post('/:id/paid', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first.' });

  const request = data.requests.find(r => r.id === Number(req.params.id));
  if (!request || request.learner_id !== user.id) return res.status(403).json({ error: 'Only the learner can do this.' });
  if (!request.tutor_id) return res.status(400).json({ error: 'No tutor yet.' });

  request.is_paid = true;
  saveData();
  res.json({ message: 'Marked as paid.' });
});

module.exports = router;
