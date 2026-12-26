<?php
/* mailer.php - sends one email through an SMTP server (Gmail).
   Free hosts do not allow the PHP mail() function, so we talk to the mail server ourselves.
   SMTP is a simple conversation: we send a command, the server answers with a 3-digit number.
   The settings ($mailHost, $mailPort, $mailUser, $mailPassword) are in db.php / config.php. */

// Send one command and check that the answer starts with the number we expect
function smtpSay($connection, $command, $expected) {
    if ($command !== null) fwrite($connection, $command . "\r\n");

    // An answer can have several lines. Only the last line has a space after the number: "250 OK"
    do {
        $line = fgets($connection, 1000);
    } while ($line !== false && strlen($line) > 3 && $line[3] === '-');

    if ($line === false || substr($line, 0, 3) !== $expected) {
        throw new Exception('The email server answered: ' . trim((string) $line));
    }
}

// Send a plain-text email. Throws an Exception if something goes wrong.
function sendEmail($to, $subject, $text) {
    global $mailHost, $mailPort, $mailUser, $mailPassword;

    $connection = stream_socket_client("tcp://$mailHost:$mailPort", $errorNumber, $errorText, 15);
    if (!$connection) throw new Exception("Cannot connect to the email server: $errorText");
    stream_set_timeout($connection, 15);

    smtpSay($connection, null, '220');                   // the server says hello
    smtpSay($connection, 'EHLO khedma', '250');
    smtpSay($connection, 'STARTTLS', '220');             // from here everything is encrypted
    if (!stream_socket_enable_crypto($connection, true, STREAM_CRYPTO_METHOD_TLS_CLIENT)) {
        throw new Exception('Could not start the encrypted connection.');
    }
    smtpSay($connection, 'EHLO khedma', '250');

    // Log in (the user name and password travel as base64 text inside the encrypted connection)
    smtpSay($connection, 'AUTH LOGIN', '334');
    smtpSay($connection, base64_encode($mailUser), '334');
    smtpSay($connection, base64_encode($mailPassword), '235');

    // Who sends, who receives, then the message itself
    smtpSay($connection, "MAIL FROM:<$mailUser>", '250');
    smtpSay($connection, "RCPT TO:<$to>", '250');
    smtpSay($connection, 'DATA', '354');

    $message = "From: Khedma <$mailUser>\r\n"
        . "To: <$to>\r\n"
        . "Subject: $subject\r\n"
        . 'Date: ' . date('r') . "\r\n"
        . "MIME-Version: 1.0\r\n"
        . "Content-Type: text/plain; charset=utf-8\r\n"
        . "\r\n"
        . str_replace("\n", "\r\n", $text) . "\r\n"
        . '.';                                           // a line with only a dot ends the message
    smtpSay($connection, $message, '250');

    fwrite($connection, "QUIT\r\n");
    fclose($connection);
}
