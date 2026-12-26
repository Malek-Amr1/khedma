<?php
/* db.php - connects to the MySQL database with PDO.
   These are the default XAMPP settings. Change them here if yours are different. */
$dbHost = 'localhost';
$dbName = 'khedma';
$dbUser = 'root';
$dbPassword = '';

// Email settings (used to send the verification code, see mailer.php).
// Empty on XAMPP = test mode: no email is sent and the code is shown on the page.
$mailHost = 'smtp.gmail.com';
$mailPort = 587;
$mailUser = '';        // the Gmail address that sends the codes
$mailPassword = '';    // a Gmail "app password" (not the normal Gmail password)

// On a real host (not XAMPP) the settings are different. They are written in config.php,
// which stays on the server only and is never uploaded to GitHub (see config.example.php).
if (file_exists(__DIR__ . '/config.php')) require __DIR__ . '/config.php';

$pdo = new PDO("mysql:host=$dbHost;dbname=$dbName;charset=utf8mb4", $dbUser, $dbPassword, [
    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,       // SQL problems become exceptions
    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,  // rows are arrays: $row['name']
    PDO::ATTR_EMULATE_PREPARES => false                // real prepared statements
]);
