<?php
/* ratings.php - the learner rates the tutor after a completed session. */
require __DIR__ . '/helpers.php';

requirePost();
$user = requireUser();
$body = readBody();
$requestId = (int) readText($body, 'request_id');
$stars = readText($body, 'stars');
$comment = readText($body, 'comment');

$request = runQuery('SELECT * FROM requests WHERE id = ? AND learner_id = ?', [$requestId, $user['id']])->fetch();
if (!$request) sendError('Only the learner can rate.', 403);
if ($request['status'] !== 'completed') sendError('Complete the session before rating.');
if (!preg_match(STARS_RULE, $stars)) sendError('Please choose 1 to 5 stars.');
if (!preg_match(COMMENT_RULE, $comment)) sendError('Comment is too long (max 300 characters).');

$found = runQuery('SELECT id FROM ratings WHERE request_id = ?', [$requestId])->fetch();
if ($found) sendError('You already rated this session.');

runQuery(
    'INSERT INTO ratings (request_id, tutor_id, learner_id, stars, comment) VALUES (?, ?, ?, ?, ?)',
    [$requestId, $request['tutor_id'], $user['id'], $stars, $comment]
);
sendJson(['message' => 'Thank you for your rating!']);
