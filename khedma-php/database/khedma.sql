-- khedma.sql - creates the Khedma database, its 7 tables and the sample data.
-- Import this file in phpMyAdmin (Import tab). Importing it again resets everything.

CREATE DATABASE IF NOT EXISTS khedma CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE khedma;

-- Delete the old tables first (tables with foreign keys go first)
DROP TABLE IF EXISTS ratings;
DROP TABLE IF EXISTS messages;
DROP TABLE IF EXISTS requests;
DROP TABLE IF EXISTS tutor_courses;
DROP TABLE IF EXISTS courses;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS attempts;

-- ---------- Tables ----------

-- Everyone who has an account (students and admins)
CREATE TABLE users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL,
  email VARCHAR(100) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  is_admin TINYINT NOT NULL DEFAULT 0,
  is_blocked TINYINT NOT NULL DEFAULT 0,
  is_verified TINYINT NOT NULL DEFAULT 0,      -- 1 after the email code was entered
  verify_code_hash VARCHAR(255) NULL,          -- hash of the 6-digit code (never the code itself)
  verify_expires DATETIME NULL,                -- the code works until this time
  verify_tries TINYINT NOT NULL DEFAULT 0,     -- wrong codes typed so far
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Security log: wrong passwords and sent codes. Used to stop guessing (see helpers.php)
CREATE TABLE attempts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  action VARCHAR(20) NOT NULL,
  who VARCHAR(100) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (action, who)
) ENGINE=InnoDB;

-- University courses
CREATE TABLE courses (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  code VARCHAR(20) NOT NULL UNIQUE
) ENGINE=InnoDB;

-- Which user can explain which course (many to many)
CREATE TABLE tutor_courses (
  user_id INT NOT NULL,
  course_id INT NOT NULL,
  PRIMARY KEY (user_id, course_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (course_id) REFERENCES courses(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Help requests. tutor_id is NULL until a tutor accepts.
CREATE TABLE requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  learner_id INT NOT NULL,
  tutor_id INT NULL,
  course_id INT NOT NULL,
  lecture_title VARCHAR(100) NOT NULL,
  description TEXT NOT NULL,
  budget INT NOT NULL DEFAULT 0,
  preferred_time VARCHAR(50) NOT NULL,
  status ENUM('open', 'accepted', 'completed') NOT NULL DEFAULT 'open',
  is_paid TINYINT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (learner_id) REFERENCES users(id),
  FOREIGN KEY (tutor_id) REFERENCES users(id),
  FOREIGN KEY (course_id) REFERENCES courses(id)
) ENGINE=InnoDB;

-- Chat messages of one request (deleted together with the request)
CREATE TABLE messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  request_id INT NOT NULL,
  sender_id INT NOT NULL,
  text VARCHAR(500) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (request_id) REFERENCES requests(id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES users(id)
) ENGINE=InnoDB;

-- One rating per request (request_id is UNIQUE)
CREATE TABLE ratings (
  id INT AUTO_INCREMENT PRIMARY KEY,
  request_id INT NOT NULL UNIQUE,
  tutor_id INT NOT NULL,
  learner_id INT NOT NULL,
  stars TINYINT NOT NULL,
  comment VARCHAR(300) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (request_id) REFERENCES requests(id) ON DELETE CASCADE,
  FOREIGN KEY (tutor_id) REFERENCES users(id),
  FOREIGN KEY (learner_id) REFERENCES users(id)
) ENGINE=InnoDB;

-- ---------- Sample data ----------

-- Passwords: admin123 for the admin, student123 for the students (saved as hashes)
-- The sample accounts are already verified (is_verified = 1)
INSERT INTO users (id, name, email, password_hash, is_admin, is_verified) VALUES
(1, 'Admin', 'admin@ejust.edu.eg', '$2y$10$PFkj3QPXpslSfUk7NsYsROLyysINH8MKZ7Piu0uiWD4nrcUu2FLx.', 1, 1),
(2, 'Ahmed Samir', 'ahmed@ejust.edu.eg', '$2y$10$yT6.p3Hwc.rG7LtWmx0zPeCN7bHN5TtncrKv/B8UW46nqtNRBrhkO', 0, 1),
(3, 'Mariam Hassan', 'mariam@ejust.edu.eg', '$2y$10$yT6.p3Hwc.rG7LtWmx0zPeCN7bHN5TtncrKv/B8UW46nqtNRBrhkO', 0, 1),
(4, 'Omar Khaled', 'omar@ejust.edu.eg', '$2y$10$yT6.p3Hwc.rG7LtWmx0zPeCN7bHN5TtncrKv/B8UW46nqtNRBrhkO', 0, 1),
(5, 'Nour Adel', 'nour@ejust.edu.eg', '$2y$10$yT6.p3Hwc.rG7LtWmx0zPeCN7bHN5TtncrKv/B8UW46nqtNRBrhkO', 0, 1);

INSERT INTO courses (id, name, code) VALUES
(1, 'Software Engineering', 'CSC-211'),
(2, 'Probability and Statistics', 'MTH-212'),
(3, 'Network and Web Programming', 'CNC-111'),
(4, 'Computer Organization', 'CSC-221'),
(5, 'Biology', 'BIO-101'),
(6, 'Physics', 'PHY-101');

INSERT INTO tutor_courses (user_id, course_id) VALUES
(2, 1), (2, 3), (3, 2), (3, 5), (4, 4), (4, 6), (5, 1), (5, 3);

INSERT INTO requests (id, learner_id, tutor_id, course_id, lecture_title, description, budget, preferred_time, status, is_paid) VALUES
(1, 3, NULL, 1, 'Lecture 1: Introduction', 'I did not understand the software process models.', 0, 'Sunday evening', 'open', 0),
(2, 4, NULL, 2, 'Lecture 3: Conditional probability', 'Please explain Bayes rule with examples.', 50, 'Monday 6 PM', 'open', 0),
(3, 5, NULL, 3, 'Lecture 4: CSS selectors', 'Need help with combinators and pseudo-classes.', 0, 'Any evening', 'open', 0),
(4, 2, NULL, 4, 'Lecture 5: Common bus system', 'How do multiplexers build a common bus?', 30, 'Tuesday afternoon', 'open', 0),
(5, 3, NULL, 5, 'Lecture 2: Kingdoms of life', 'I want a short summary of the kingdoms.', 0, 'Wednesday', 'open', 0),
(6, 5, NULL, 6, 'Lecture 6: Newton laws', 'Confused about friction problems.', 40, 'Thursday 8 PM', 'open', 0),
(7, 3, 2, 3, 'Lecture 6: HTTP basics', 'Explain request and response headers.', 20, 'Friday', 'accepted', 0),
(8, 4, 5, 1, 'Lecture 2: Agile', 'What is the difference between Scrum and XP?', 0, 'Saturday', 'completed', 0);

INSERT INTO messages (request_id, sender_id, text) VALUES
(7, 2, 'Hi Mariam! I accepted your request. When are you free?'),
(7, 3, 'Hello Ahmed, thank you! Friday evening works for me.'),
(8, 5, 'Hi! Let us start with the Agile values.');

INSERT INTO ratings (request_id, tutor_id, learner_id, stars, comment) VALUES
(8, 5, 4, 5, 'Very clear explanation, thank you!');
