<?php
/* helpers.php - every API file includes this file first.
   It starts the session, connects to the database and has small shared functions. */

// Show no PHP warnings inside our JSON. Errors go to the PHP error log instead.
ini_set('display_errors', '0');

// Any unexpected error (for example MySQL is not running) -> a clear JSON message
set_exception_handler(function ($error) {
    error_log($error->getMessage());
    sendError('Server error. Check that MySQL is running and that khedma.sql was imported.', 500);
});

// ---------- Security headers (sent with every answer) ----------
header('X-Content-Type-Options: nosniff');       // the browser must not guess the file type
header('X-Frame-Options: DENY');                 // other sites cannot put our pages in a frame
header('Referrer-Policy: same-origin');          // our addresses are not sent to other sites
header('Cache-Control: no-store');               // private answers are not kept in a cache
header_remove('X-Powered-By');                   // do not tell which PHP version we use

// CSRF protection: a form on ANOTHER website must not change data here.
// The browser sends the 'Origin' header with every POST, so we compare it with our own address.
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$ourHost = explode(':', $_SERVER['HTTP_HOST'] ?? '')[0];
if ($_SERVER['REQUEST_METHOD'] === 'POST' && $origin !== '' && parse_url($origin, PHP_URL_HOST) !== $ourHost) {
    http_response_code(403);
    header('Content-Type: application/json; charset=utf-8');
    exit('{"error":"A request from another website was blocked."}');
}

// Only accept session ids that this server created (stops "session fixation")
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');

// Session cookie: JavaScript cannot read it, and other websites cannot use it to send forms
// On a live site with https the cookie is also sent over https only ('secure')
session_set_cookie_params(['httponly' => true, 'samesite' => 'Lax', 'secure' => !empty($_SERVER['HTTPS'])]);
session_start();

require __DIR__ . '/db.php';

// ---------- Validation rules (regular expressions, the same as js/validation.js) ----------
const NAME_RULE = "/^[\p{L} .'-]{2,50}$/u";
const EMAIL_RULE = '/^[a-z0-9._-]{2,50}@ejust\.edu\.eg$/';
const PASSWORD_RULE = '/^(?=.*[A-Za-z])(?=.*[0-9]).{8,50}$/u';
const TITLE_RULE = '/^.{3,100}$/u';
const DESCRIPTION_RULE = '/^[\s\S]{10,1000}$/u';
const BUDGET_RULE = '/^[0-9]{1,4}$/';
const TIME_RULE = '/^.{3,50}$/u';
const MESSAGE_RULE = '/^.{1,500}$/u';
const CODE_RULE = '/^[0-9]{6}$/';
const STARS_RULE = '/^[1-5]$/';
const COMMENT_RULE = '/^[\s\S]{0,300}$/u';

// ---------- Answers to the browser ----------

// Send data as JSON and stop
function sendJson($data, $status = 200) {
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode($data);
    exit;
}

// Send an error message as JSON and stop
function sendError($text, $status = 400) {
    sendJson(['error' => $text], $status);
}

// ---------- Reading what the browser sent ----------

// Actions that change data must use POST
function requirePost() {
    if ($_SERVER['REQUEST_METHOD'] !== 'POST') sendError('This action needs POST.', 405);
}

// Read the JSON body as a PHP array
function readBody() {
    $body = json_decode(file_get_contents('php://input'), true);
    return is_array($body) ? $body : [];
}

// Get one value from the body as clean text ('' if it is missing)
function readText($body, $key) {
    $value = $body[$key] ?? '';
    if (!is_string($value) && !is_int($value)) return '';
    return trim((string) $value);
}

// ---------- Database shortcut ----------

// Run a query safely: the values replace the ? marks (no SQL injection)
function runQuery($sql, $values = []) {
    global $pdo;
    $statement = $pdo->prepare($sql);
    $statement->execute($values);
    return $statement;
}

// ---------- Protection against guessing (brute force) ----------
// Every wrong password or sent code is saved in the 'attempts' table.
// $who is an email address or an IP address.

// true if $who already did this action $max times in the last $minutes minutes
function tooManyTries($action, $who, $max, $minutes) {
    $count = runQuery(
        'SELECT COUNT(*) FROM attempts WHERE action = ? AND who = ? AND created_at > DATE_SUB(NOW(), INTERVAL ? MINUTE)',
        [$action, $who, (int) $minutes]
    )->fetchColumn();
    return $count >= $max;
}

// Remember one try (and delete tries that are older than one day)
function addTry($action, $who) {
    runQuery('DELETE FROM attempts WHERE created_at < DATE_SUB(NOW(), INTERVAL 1 DAY)');
    runQuery('INSERT INTO attempts (action, who) VALUES (?, ?)', [$action, $who]);
}

// The IP address of the visitor
function visitorIp() {
    return $_SERVER['REMOTE_ADDR'] ?? 'unknown';
}

// ---------- Who is logged in? ----------

// The logged-in user, or null (a blocked or not verified user counts as logged out)
function getUser() {
    $id = $_SESSION['user_id'] ?? 0;
    $user = runQuery('SELECT id, name, email, is_admin FROM users WHERE id = ? AND is_blocked = 0 AND is_verified = 1', [$id])->fetch();
    return $user ? $user : null;
}

// Stop if nobody is logged in
function requireUser() {
    $user = getUser();
    if (!$user) sendError('Please log in first.', 401);
    return $user;
}

// Stop if the user is not an admin
function requireAdmin() {
    $user = requireUser();
    if (!$user['is_admin']) sendError('Admins only.', 403);
    return $user;
}
