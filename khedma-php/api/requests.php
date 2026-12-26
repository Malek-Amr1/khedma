<?php
/* requests.php - help requests: list, details, create, accept, complete, mark as paid. */
require __DIR__ . '/helpers.php';

$action = $_GET['action'] ?? '';

// A request together with the course name and the names of the two students
const REQUEST_SQL = 'SELECT requests.*, courses.name AS course_name, courses.code AS course_code,
        learner.name AS learner_name, tutor.name AS tutor_name,
        (SELECT COUNT(*) FROM ratings WHERE ratings.request_id = requests.id) AS is_rated
    FROM requests
    JOIN courses ON courses.id = requests.course_id
    JOIN users AS learner ON learner.id = requests.learner_id
    LEFT JOIN users AS tutor ON tutor.id = requests.tutor_id ';

// Get one request by its id, or stop with an error
function findRequest($id) {
    $request = runQuery(REQUEST_SQL . 'WHERE requests.id = ?', [(int) $id])->fetch();
    if (!$request) sendError('Request not found.', 404);
    return $request;
}

// GET requests.php?action=latest - the newest 5 open requests (home page)
if ($action === 'latest') {
    sendJson(runQuery(REQUEST_SQL . "WHERE requests.status = 'open' ORDER BY requests.id DESC LIMIT 5")->fetchAll());
}

// GET requests.php?action=list&course=1&price=free - open requests with filters
if ($action === 'list') {
    $sql = REQUEST_SQL . "WHERE requests.status = 'open'";
    $values = [];

    $course = (int) ($_GET['course'] ?? 0);
    if ($course > 0) {
        $sql .= ' AND requests.course_id = ?';
        $values[] = $course;
    }
    $price = $_GET['price'] ?? '';
    if ($price === 'free') $sql .= ' AND requests.budget = 0';
    if ($price === 'paid') $sql .= ' AND requests.budget > 0';

    sendJson(runQuery($sql . ' ORDER BY requests.id DESC', $values)->fetchAll());
}

// GET requests.php?action=details&id=5
if ($action === 'details') {
    sendJson(findRequest($_GET['id'] ?? 0));
}

// GET requests.php?action=mine - my requests as a learner and as a tutor
if ($action === 'mine') {
    $user = requireUser();
    sendJson([
        'as_learner' => runQuery(REQUEST_SQL . 'WHERE requests.learner_id = ? ORDER BY requests.id DESC', [$user['id']])->fetchAll(),
        'as_tutor' => runQuery(REQUEST_SQL . 'WHERE requests.tutor_id = ? ORDER BY requests.id DESC', [$user['id']])->fetchAll()
    ]);
}

// POST requests.php?action=create
if ($action === 'create') {
    requirePost();
    $user = requireUser();
    $body = readBody();
    $courseId = (int) readText($body, 'course_id');
    $title = readText($body, 'lecture_title');
    $description = readText($body, 'description');
    $budget = readText($body, 'budget');
    $time = readText($body, 'preferred_time');

    // Stop spam: one student can post 10 requests per hour
    $recent = runQuery('SELECT COUNT(*) FROM requests WHERE learner_id = ? AND created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)', [$user['id']])->fetchColumn();
    if ($recent >= 10) sendError('You posted many requests. Try again in one hour.', 429);

    $course = runQuery('SELECT id FROM courses WHERE id = ?', [$courseId])->fetch();
    if (!$course) sendError('Please choose a course.');
    if (!preg_match(TITLE_RULE, $title)) sendError('Lecture title must be 3 to 100 characters.');
    if (!preg_match(DESCRIPTION_RULE, $description)) sendError('Description must be 10 to 1000 characters.');
    if (!preg_match(BUDGET_RULE, $budget)) sendError('Budget must be a whole number from 0 to 9999.');
    if (!preg_match(TIME_RULE, $time)) sendError('Preferred time must be 3 to 50 characters.');

    runQuery(
        'INSERT INTO requests (learner_id, course_id, lecture_title, description, budget, preferred_time) VALUES (?, ?, ?, ?, ?, ?)',
        [$user['id'], $courseId, $title, $description, $budget, $time]
    );
    sendJson(['id' => (int) $pdo->lastInsertId()]);
}

// POST requests.php?action=accept&id=5 - a tutor says "I'll explain"
if ($action === 'accept') {
    requirePost();
    $user = requireUser();
    $request = findRequest($_GET['id'] ?? 0);
    if ((int) $request['learner_id'] === (int) $user['id']) sendError('You cannot accept your own request.');

    // "AND status = 'open'" makes sure that only one tutor can take it
    $result = runQuery(
        "UPDATE requests SET tutor_id = ?, status = 'accepted' WHERE id = ? AND status = 'open'",
        [$user['id'], $request['id']]
    );
    if ($result->rowCount() === 0) sendError('Someone already accepted this request.');
    sendJson(['message' => 'Accepted.']);
}

// POST requests.php?action=complete&id=5 - the learner ends the session
if ($action === 'complete') {
    requirePost();
    $user = requireUser();
    $request = findRequest($_GET['id'] ?? 0);
    if ((int) $request['learner_id'] !== (int) $user['id']) sendError('Only the learner can do this.', 403);
    if ($request['status'] !== 'accepted') sendError('The session is not in progress.');

    runQuery("UPDATE requests SET status = 'completed' WHERE id = ?", [$request['id']]);
    sendJson(['message' => 'Session completed.']);
}

// POST requests.php?action=paid&id=5 - the learner marks it as paid (no real payment)
if ($action === 'paid') {
    requirePost();
    $user = requireUser();
    $request = findRequest($_GET['id'] ?? 0);
    if ((int) $request['learner_id'] !== (int) $user['id']) sendError('Only the learner can do this.', 403);
    if (!$request['tutor_id']) sendError('No tutor yet.');
    if ((int) $request['budget'] === 0) sendError('This session is free.');

    runQuery('UPDATE requests SET is_paid = 1 WHERE id = ?', [$request['id']]);
    sendJson(['message' => 'Marked as paid.']);
}

sendError('Unknown action.', 404);
