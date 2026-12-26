-- update-verification.sql - for a database that ALREADY has users (the live site).
-- It adds the email verification columns and the attempts table WITHOUT deleting any data.
-- Run it one time only (phpMyAdmin, SQL tab). New installs do not need it.

ALTER TABLE users
  ADD is_verified TINYINT NOT NULL DEFAULT 0 AFTER is_blocked,
  ADD verify_code_hash VARCHAR(255) NULL AFTER is_verified,
  ADD verify_expires DATETIME NULL AFTER verify_code_hash,
  ADD verify_tries TINYINT NOT NULL DEFAULT 0 AFTER verify_expires;

-- The accounts that existed before this update stay usable
UPDATE users SET is_verified = 1;

CREATE TABLE attempts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  action VARCHAR(20) NOT NULL,
  who VARCHAR(100) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (action, who)
) ENGINE=InnoDB;
