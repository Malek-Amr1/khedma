<?php
/* chat.php - the chat of one request.
   Only the learner and the tutor of that request can read or write. */
require __DIR__ . '/helpers.php';

$user = requireUser();
$requestId = (int) ($_GET['id'] ?? 0);

// The chat must belong to this user
$request = runQuery(
    'SELECT id, status FROM requests WHERE id = ? AND (learner_id = ? OR tutor_id = ?)',
    [$requestId, $user['id'], $user['id']]
)->fetch();
if (!$request) sendError('This chat is not yours.', 403);

// POST chat.php?id=7 - send a message
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    if ($request['status'] !== 'accepted') sendError('The chat is closed.');

    $text = readText(readBody(), 'text');
    if (!preg_match(MESSAGE_RULE, $text)) sendError('Message must be 1 to 500 characters.');

    // Stop spam: 30 messages per minute is more than enough for a real chat
    $recent = runQuery('SELECT COUNT(*) FROM messages WHERE sender_id = ? AND created_at > DATE_SUB(NOW(), INTERVAL 1 MINUTE)', [$user['id']])->fetchColumn();
    if ($recent >= 30) sendError('You are sending messages too fast. Wait a minute.', 429);

    runQuery('INSERT INTO messages (request_id, sender_id, text) VALUES (?, ?, ?)', [$requestId, $user['id'], $text]);
    sendJson(['message' => 'Sent.']);
}

// GET chat.php?id=7&after=12 - messages that are newer than message 12
$after = (int) ($_GET['after'] ?? 0);
$messages = runQuery(
    'SELECT messages.id, messages.sender_id, messages.text, users.name AS sender_name
     FROM messages JOIN users ON users.id = messages.sender_id
     WHERE messages.request_id = ? AND messages.id > ? ORDER BY messages.id',
    [$requestId, $after]
)->fetchAll();
sendJson(['status' => $request['status'], 'messages' => $messages]);
