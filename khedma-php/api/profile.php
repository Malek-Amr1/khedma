<?php
/* profile.php - user info, the courses a user can explain, and the ratings. */
require __DIR__ . '/helpers.php';

$me = requireUser();

// POST profile.php - save the courses I can explain
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $body = readBody();
    $ids = is_array($body['course_ids'] ?? null) ? array_slice($body['course_ids'], 0, 50) : [];

    // Remove my old courses, then add the chosen ones (only courses that exist)
    runQuery('DELETE FROM tutor_courses WHERE user_id = ?', [$me['id']]);
    foreach ($ids as $id) {
        runQuery('INSERT IGNORE INTO tutor_courses (user_id, course_id) SELECT ?, id FROM courses WHERE id = ?', [$me['id'], (int) $id]);
    }
    sendJson(['message' => 'Courses saved.']);
}

// GET profile.php (me) or profile.php?id=3 (another user)
$id = (int) ($_GET['id'] ?? $me['id']);
$user = runQuery('SELECT id, name, email FROM users WHERE id = ? AND is_verified = 1', [$id])->fetch();
if (!$user) sendError('User not found.', 404);

// Privacy: the email address is shown only to its owner and to admins
if ($id !== (int) $me['id'] && !$me['is_admin']) $user['email'] = '';

$courses = runQuery(
    'SELECT courses.id, courses.code, courses.name
     FROM tutor_courses JOIN courses ON courses.id = tutor_courses.course_id
     WHERE tutor_courses.user_id = ? ORDER BY courses.name',
    [$id]
)->fetchAll();

$rating = runQuery('SELECT COUNT(*) AS total, AVG(stars) AS average FROM ratings WHERE tutor_id = ?', [$id])->fetch();

// The 5 newest reviews
$reviews = runQuery(
    'SELECT ratings.stars, ratings.comment, users.name AS learner_name
     FROM ratings JOIN users ON users.id = ratings.learner_id
     WHERE ratings.tutor_id = ? ORDER BY ratings.id DESC LIMIT 5',
    [$id]
)->fetchAll();

sendJson([
    'user' => $user,
    'courses' => $courses,
    'total' => $rating['total'],
    'average' => (float) $rating['average'],
    'reviews' => $reviews,
    'is_me' => $id === (int) $me['id']
]);
