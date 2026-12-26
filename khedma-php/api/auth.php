<?php
/* auth.php - register, verify the email with a code, log in, log out, and "who am I?"

   How registration works:
   1. register  -> the account is saved as "not verified" and a 6-digit code is emailed
   2. verify    -> the student types the code; if it is right the account is verified and logged in
   3. resend    -> sends a new code (the old one stops working)
   The session remembers who is waiting for a code ($_SESSION['pending_id']), so a code only
   works in the same browser where the right password was typed. */
require __DIR__ . '/helpers.php';
require __DIR__ . '/mailer.php';

$action = $_GET['action'] ?? '';

// Test mode: XAMPP on your own computer with no email settings. The code is shown on the page.
// On a real host this is never true, because visitors do not come from 127.0.0.1.
function isTestMode() {
    global $mailUser;
    return $mailUser === '' && in_array(visitorIp(), ['127.0.0.1', '::1'], true);
}

// Make a new code for this user, save its hash and email the code.
// Returns the code in test mode, or null when a real email was sent.
function sendCode($user) {
    global $mailUser;

    // Not more than 1 code per minute and 5 codes per hour for one email address
    if (tooManyTries('code', $user['email'], 1, 1)) sendError('A code was just sent. Wait one minute before asking again.', 429);
    if (tooManyTries('code', $user['email'], 5, 60)) sendError('Too many codes were sent. Try again in one hour.', 429);
    addTry('code', $user['email']);

    // random_int is safe for secrets (rand is not). Only the hash of the code is saved.
    $code = (string) random_int(100000, 999999);
    runQuery(
        'UPDATE users SET verify_code_hash = ?, verify_expires = DATE_ADD(NOW(), INTERVAL 15 MINUTE), verify_tries = 0 WHERE id = ?',
        [password_hash($code, PASSWORD_DEFAULT), $user['id']]
    );

    if (isTestMode()) return $code;
    if ($mailUser === '') sendError('Email is not set up on this server yet.', 500);

    $text = "Hello " . $user['name'] . ",\n\n"
        . "Your Khedma verification code is: $code\n\n"
        . "The code works for 15 minutes.\n"
        . "If you did not create a Khedma account, ignore this email.";
    try {
        sendEmail($user['email'], 'Your Khedma verification code', $text);
    } catch (Exception $error) {
        error_log('Email problem: ' . $error->getMessage());
        sendError('Could not send the email. Please try again in a minute.', 500);
    }
    return null;
}

// The answer after a code was sent
function sendCodeAnswer($code) {
    $answer = ['message' => 'We sent a 6-digit code to your email.'];
    if ($code !== null) $answer['test_code'] = $code;   // test mode only
    sendJson($answer);
}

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
    if (!preg_match(PASSWORD_RULE, $password)) sendError('Password must be 8 to 50 characters with a letter and a number.');

    // One visitor cannot create accounts without end
    if (tooManyTries('register', visitorIp(), 20, 60)) sendError('Too many new accounts from this network. Try again later.', 429);
    addTry('register', visitorIp());

    // Accounts that were never verified are removed after one day
    runQuery('DELETE FROM users WHERE is_verified = 0 AND created_at < DATE_SUB(NOW(), INTERVAL 1 DAY)');

    // Never save the real password, only its hash
    $hash = password_hash($password, PASSWORD_DEFAULT);

    $found = runQuery('SELECT id, is_verified FROM users WHERE email = ?', [$email])->fetch();
    if ($found && $found['is_verified']) sendError('This email is already registered.');

    if ($found) {
        // Registered before but never verified: start again with the new name and password
        runQuery('UPDATE users SET name = ?, password_hash = ? WHERE id = ?', [$name, $hash, $found['id']]);
        $id = $found['id'];
    } else {
        runQuery('INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)', [$name, $email, $hash]);
        $id = $pdo->lastInsertId();
    }

    // The user is NOT logged in yet. First the code from the email must be typed.
    session_regenerate_id(true);
    $_SESSION = ['pending_id' => (int) $id];
    sendCodeAnswer(sendCode(['id' => $id, 'name' => $name, 'email' => $email]));
}

// POST auth.php?action=verify - check the code from the email
if ($action === 'verify') {
    requirePost();
    $code = readText(readBody(), 'code');
    if (!preg_match(CODE_RULE, $code)) sendError('The code must be 6 digits.');

    // "verify_expires > NOW()" means: only a code that is still fresh
    $user = runQuery(
        'SELECT id, verify_code_hash, verify_tries FROM users
         WHERE id = ? AND is_verified = 0 AND is_blocked = 0 AND verify_expires > NOW()',
        [$_SESSION['pending_id'] ?? 0]
    )->fetch();
    if (!$user || !$user['verify_code_hash']) sendError('Wrong or expired code. Ask for a new code.');

    // 5 wrong codes -> this code is dead (so nobody can try all 1,000,000 codes)
    if ($user['verify_tries'] >= 5) sendError('Too many wrong codes. Ask for a new code.', 429);

    if (!password_verify($code, $user['verify_code_hash'])) {
        runQuery('UPDATE users SET verify_tries = verify_tries + 1 WHERE id = ?', [$user['id']]);
        sendError('Wrong or expired code. Ask for a new code.');
    }

    // Correct: the account is verified, the code is deleted and the user is logged in
    runQuery('UPDATE users SET is_verified = 1, verify_code_hash = NULL, verify_expires = NULL WHERE id = ?', [$user['id']]);
    session_regenerate_id(true);
    $_SESSION = ['user_id' => $user['id']];
    sendJson(['message' => 'Email verified.']);
}

// POST auth.php?action=resend - send a new code to the user who is waiting for one
if ($action === 'resend') {
    requirePost();
    $user = runQuery(
        'SELECT id, name, email FROM users WHERE id = ? AND is_verified = 0 AND is_blocked = 0',
        [$_SESSION['pending_id'] ?? 0]
    )->fetch();
    if (!$user) sendError('Please register or log in again first.');
    sendCodeAnswer(sendCode($user));
}

// POST auth.php?action=login
if ($action === 'login') {
    requirePost();
    $body = readBody();
    $email = strtolower(readText($body, 'email'));
    $password = readText($body, 'password');

    // Stop password guessing: 8 wrong passwords for one email, or 40 from one network, in 15 minutes
    if (tooManyTries('login', $email, 8, 15) || tooManyTries('login', visitorIp(), 40, 15)) {
        sendError('Too many wrong passwords. Wait 15 minutes and try again.', 429);
    }

    $user = runQuery('SELECT * FROM users WHERE email = ?', [$email])->fetch();
    if (!$user || !password_verify($password, $user['password_hash'])) {
        addTry('login', $email);
        addTry('login', visitorIp());
        sendError('Wrong email or password.');
    }
    if ($user['is_blocked']) sendError('This account is blocked.', 403);

    // The password is right but the email was never verified: go to the code page
    if (!$user['is_verified']) {
        session_regenerate_id(true);
        $_SESSION = ['pending_id' => $user['id']];
        sendJson(['error' => 'Please verify your email first.', 'need_code' => true], 403);
    }

    session_regenerate_id(true);   // a new session id after login (safer)
    $_SESSION = ['user_id' => $user['id']];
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
