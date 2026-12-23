<?php
/* auth.php - register, log in, log out, and "who am I?" */
require __DIR__ . '/helpers.php';

$action = $_GET['action'] ?? '';

// GET auth.php?action=me - the logged-in user, or null
if ($action === 'me') {
    sendJson(['user' => getUser()]);
}

// POST auth.php?action=register
if ($action === 'register') {
    requirePost();
    $body = readBody();
    $name = readText($body, 'name');
    $email = strtolower(readText($body, 'email'));
    $password = readText($body, 'password');

    if (!preg_match(NAME_RULE, $name)) sendError('Name must be 2 to 50 letters.');
    if (!preg_match(EMAIL_RULE, $email)) sendError('Use your @ejust.edu.eg email.');
    if (!preg_match(PASSWORD_RULE, $password)) sendError('Password must be 6 to 50 characters with a letter and a number.');

    $found = runQuery('SELECT id FROM users WHERE email = ?', [$email])->fetch();
    if ($found) sendError('This email is already registered.');

    // Never save the real password, only its hash
    $hash = password_hash($password, PASSWORD_DEFAULT);
    runQuery('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)', [$name, $email, $hash]);

    // The new user is logged in directly
    $newId = $pdo->lastInsertId();
    session_regenerate_id(true);
    $_SESSION['user_id'] = $newId;
    sendJson(['message' => 'Account created.']);
}

// POST auth.php?action=login
if ($action === 'login') {
    requirePost();
    $body = readBody();
    $email = strtolower(readText($body, 'email'));
    $password = readText($body, 'password');

    $user = runQuery('SELECT * FROM users WHERE email = ?', [$email])->fetch();
    if (!$user || !password_verify($password, $user['password_hash'])) sendError('Wrong email or password.');
    if ($user['is_blocked']) sendError('This account is blocked.', 403);

    session_regenerate_id(true);   // a new session id after login (safer)
    $_SESSION['user_id'] = $user['id'];
    sendJson(['message' => 'Logged in.']);
}

// POST auth.php?action=logout
if ($action === 'logout') {
    requirePost();
    $_SESSION = [];
    session_destroy();
    sendJson(['message' => 'Logged out.']);
}

sendError('Unknown action.', 404);
