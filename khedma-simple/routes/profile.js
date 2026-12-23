/* routes/profile.js - user info, courses a user can explain, average rating. */
const express = require('express');
const { data, saveData, getUser, newestFirst } = require('../data');

const router = express.Router();

// POST /api/profile/courses - save the courses I can explain
router.post('/courses', (req, res) => {
  const user = getUser(req);
  if (!user) return res.status(401).json({ error: 'Please log in first.' });

  const ids = Array.isArray(req.body.course_ids) ? req.body.course_ids : [];

  // Remove my old courses, then add the chosen ones
  data.tutor_courses = data.tutor_courses.filter(tc => tc.user_id !== user.id);
  for (const id of ids) {
    if (data.courses.find(c => c.id === Number(id))) data.tutor_courses.push({ user_id: user.id, course_id: Number(id) });
  }
  saveData();
  res.json({ message: 'Courses saved.' });
});

// GET /api/profile/me or /api/profile/:id
router.get('/:id', (req, res) => {
  const me = getUser(req);
  if (!me) return res.status(401).json({ error: 'Please log in first.' });

  const id = req.params.id === 'me' ? me.id : Number(req.params.id);
  const user = data.users.find(u => u.id === id);
  if (!user) return res.status(404).json({ error: 'User not found.' });

  // Courses this user can explain
  const courses = data.tutor_courses.filter(tc => tc.user_id === id)
    .map(tc => data.courses.find(c => c.id === tc.course_id));

  // Ratings this user received as a tutor
  const ratings = data.ratings.filter(r => r.tutor_id === id);
  let sum = 0;
  for (const r of ratings) sum += r.stars;
  const average = ratings.length > 0 ? sum / ratings.length : 0;

  // The 5 newest reviews
  const reviews = newestFirst(ratings).slice(0, 5).map(function (r) {
    const learner = data.users.find(u => u.id === r.learner_id);
    return { stars: r.stars, comment: r.comment, learner_name: learner.name };
  });

  res.json({
    user: { id: user.id, name: user.name, email: user.email, created_at: user.created_at },
    courses: courses, average: average, total: ratings.length, reviews: reviews, isMe: id === me.id
  });
});

module.exports = router;
