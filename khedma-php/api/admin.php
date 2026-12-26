<?php
/* admin.php - for admins only: reports, users and requests. */
require __DIR__ . '/helpers.php';

requireAdmin();   // everything below this line is for admins only
$action = $_GET['action'] ?? '';
$id = (int) ($_GET['id'] ?? 0);

// GET admin.php?action=reports - simple counts
if ($action === 'reports') {
    sendJson([
        'users' => runQuery('SELECT COUNT(*) FROM users')->fetchColumn(),
        'requests' => runQuery('SELECT COUNT(*) FROM requests')->fetchColumn(),
        'completed' => runQuery("SELECT COUNT(*) FROM requests WHERE status = 'completed'")->fetchColumn()
    ]);
}

// GET admin.php?action=users
if ($action === 'users') {
    sendJson(runQuery('SELECT id, name, email, is_admin, is_blocked, is_verified FROM users ORDER BY id')->fetchAll());
}

// GET admin.php?action=requests
if ($action === 'requests') {
    sendJson(runQuery(
        'SELECT requests.id, requests.lecture_title, requests.status, users.name AS learner_name
         FROM requests JOIN users ON users.id = requests.learner_id ORDER BY requests.id DESC'
    )->fetchAll());
}

// POST admin.php?action=block&id=3 - block, or unblock if already blocked
if ($action === 'block') {
    requirePost();
    $user = runQuery('SELECT is_admin FROM users WHERE id = ?', [$id])->fetch();
    if (!$user) sendError('User not found.', 404);
    if ($user['is_admin']) sendError('You cannot block an admin.');

    runQuery('UPDATE users SET is_blocked = 1 - is_blocked WHERE id = ?', [$id]);
    sendJson(['message' => 'User updated.']);
}

// POST admin.php?action=delete&id=5 - the database also deletes its messages and rating (CASCADE)
if ($action === 'delete') {
    requirePost();
    $result = runQuery('DELETE FROM requests WHERE id = ?', [$id]);
    if ($result->rowCount() === 0) sendError('Request not found.', 404);
    sendJson(['message' => 'Request deleted.']);
}

sendError('Unknown action.', 404);
