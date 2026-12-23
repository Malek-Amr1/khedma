<?php
/* courses.php - the list of all courses.
   This file answers with XML. All the other API files answer with JSON. */
require __DIR__ . '/helpers.php';

$courses = runQuery('SELECT id, code, name FROM courses ORDER BY name')->fetchAll();

header('Content-Type: application/xml; charset=utf-8');
echo '<?xml version="1.0" encoding="UTF-8"?>' . "\n";
echo "<courses>\n";
foreach ($courses as $course) {
    // htmlspecialchars makes characters like & and < safe inside XML
    echo '  <course id="' . $course['id'] . '">';
    echo '<code>' . htmlspecialchars($course['code'], ENT_XML1) . '</code>';
    echo '<name>' . htmlspecialchars($course['name'], ENT_XML1) . '</name>';
    echo "</course>\n";
}
echo '</courses>';
