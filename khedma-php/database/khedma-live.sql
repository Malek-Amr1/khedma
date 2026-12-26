-- khedma-live.sql - for the live website (a real host, not XAMPP).
-- It creates the 7 tables and adds the courses only: no test accounts and no sample requests.
-- Create the database on the host first, choose it, then import this file.
-- WARNING: importing it again deletes all users, requests and messages.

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

-- ---------- Courses ----------

INSERT INTO courses (id, name, code) VALUES
(1, 'Software Engineering', 'CSC-211'),
(2, 'Probability and Statistics', 'MTH-212'),
(3, 'Network and Web Programming', 'CNC-111'),
(4, 'Computer Organization', 'CSC-221'),
(5, 'Biology', 'BIO-101'),
(6, 'Physics', 'PHY-101');
