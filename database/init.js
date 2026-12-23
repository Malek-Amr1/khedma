/* database/init.js - creates all tables and inserts sample data.
   - server.js calls ensureDatabase() on every start: it builds the database
     only if it does not exist yet, so you never have to run anything by hand.
   - "npm run init" calls createDatabase() and RESETS the database (deletes all data). */
const bcrypt = require('bcryptjs');
const db = require('./db');

// Build the tables and the sample data from zero
function createDatabase() {
// 1) Remove old tables, then create new ones
db.exec(`
  DROP TABLE IF EXISTS ratings;
  DROP TABLE IF EXISTS messages;
  DROP TABLE IF EXISTS requests;
  DROP TABLE IF EXISTS tutor_courses;
  DROP TABLE IF EXISTS courses;
  DROP TABLE IF EXISTS users;

  CREATE TABLE users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    is_admin INTEGER DEFAULT 0,
    is_blocked INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE courses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    code TEXT NOT NULL
  );
  CREATE TABLE tutor_courses (
    user_id INTEGER NOT NULL,
    course_id INTEGER NOT NULL,
    PRIMARY KEY (user_id, course_id),
    FOREIGN KEY (user_id) REFERENCES users(id),
    FOREIGN KEY (course_id) REFERENCES courses(id)
  );
  CREATE TABLE requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    learner_id INTEGER NOT NULL,
    tutor_id INTEGER,
    course_id INTEGER NOT NULL,
    lecture_title TEXT NOT NULL,
    description TEXT NOT NULL,
    budget REAL DEFAULT 0,
    preferred_time TEXT,
    status TEXT DEFAULT 'open',
    is_paid INTEGER DEFAULT 0,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (learner_id) REFERENCES users(id),
    FOREIGN KEY (tutor_id) REFERENCES users(id),
    FOREIGN KEY (course_id) REFERENCES courses(id)
  );
  CREATE TABLE messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id INTEGER NOT NULL,
    sender_id INTEGER NOT NULL,
    text TEXT NOT NULL,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (request_id) REFERENCES requests(id),
    FOREIGN KEY (sender_id) REFERENCES users(id)
  );
  CREATE TABLE ratings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    request_id INTEGER NOT NULL,
    tutor_id INTEGER NOT NULL,
    learner_id INTEGER NOT NULL,
    stars INTEGER NOT NULL,
    comment TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (request_id) REFERENCES requests(id),
    FOREIGN KEY (tutor_id) REFERENCES users(id),
    FOREIGN KEY (learner_id) REFERENCES users(id)
  );
`);
// status is: open / accepted / completed.  is_paid is 0 (unpaid) or 1 (paid); no real payment.

// 2) Sample users (1 admin + 4 students)
const addUser = db.prepare('INSERT INTO users (name, email, password_hash, is_admin) VALUES (?, ?, ?, ?)');
addUser.run('Admin', 'admin@ejust.edu.eg', bcrypt.hashSync('admin123', 10), 1);
const students = [
  ['Ahmed Samir', 'ahmed@ejust.edu.eg'],
  ['Mariam Hassan', 'mariam@ejust.edu.eg'],
  ['Omar Khaled', 'omar@ejust.edu.eg'],
  ['Nour Adel', 'nour@ejust.edu.eg']
];
for (const s of students) addUser.run(s[0], s[1], bcrypt.hashSync('student123', 10), 0);

// 3) Sample courses (6)
const addCourse = db.prepare('INSERT INTO courses (name, code) VALUES (?, ?)');
const courses = [
  ['Software Engineering', 'CSC-211'], ['Probability and Statistics', 'MTH-212'],
  ['Network and Web Programming', 'CNC-111'], ['Computer Organization', 'CSC-221'],
  ['Biology', 'BIO-101'], ['Physics', 'PHY-101']
];
for (const c of courses) addCourse.run(c[0], c[1]);

// 4) Which courses each student can explain (user id, course id)
const addTutorCourse = db.prepare('INSERT INTO tutor_courses (user_id, course_id) VALUES (?, ?)');
[[2, 1], [2, 3], [3, 2], [3, 5], [4, 4], [4, 6], [5, 1], [5, 3]].forEach(p => addTutorCourse.run(p[0], p[1]));

// 5) Sample requests (8): 6 open, 1 accepted, 1 completed
const addRequest = db.prepare(`INSERT INTO requests
  (learner_id, tutor_id, course_id, lecture_title, description, budget, preferred_time, status, is_paid)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
addRequest.run(3, null, 1, 'Lecture 1: Introduction', 'I did not understand the software process models.', 0, 'Sunday evening', 'open', 0);
addRequest.run(4, null, 2, 'Lecture 3: Conditional probability', 'Please explain Bayes rule with examples.', 50, 'Monday 6 PM', 'open', 0);
addRequest.run(5, null, 3, 'Lecture 4: CSS selectors', 'Need help with combinators and pseudo-classes.', 0, 'Any evening', 'open', 0);
addRequest.run(2, null, 4, 'Lecture 5: Common bus system', 'How do multiplexers build a common bus?', 30, 'Tuesday afternoon', 'open', 0);
addRequest.run(3, null, 5, 'Lecture 2: Kingdoms of life', 'I want a short summary of the kingdoms.', 0, 'Wednesday', 'open', 0);
addRequest.run(5, null, 6, 'Lecture 6: Newton laws', 'Confused about friction problems.', 40, 'Thursday 8 PM', 'open', 0);
addRequest.run(3, 2, 3, 'Lecture 6: HTTP basics', 'Explain request and response headers.', 20, 'Friday', 'accepted', 0);
addRequest.run(4, 5, 1, 'Lecture 2: Agile', 'What is the difference between Scrum and XP?', 0, 'Saturday', 'completed', 1);

// 6) A short chat and one rating for the sample sessions
const addMessage = db.prepare('INSERT INTO messages (request_id, sender_id, text) VALUES (?, ?, ?)');
addMessage.run(7, 2, 'Hi Mariam! I accepted your request. When are you free?');
addMessage.run(7, 3, 'Hello Ahmed, thank you! Friday evening works for me.');
addMessage.run(8, 5, 'Hi! Let us start with the Agile values.');
db.prepare('INSERT INTO ratings (request_id, tutor_id, learner_id, stars, comment) VALUES (?, ?, ?, ?, ?)')
  .run(8, 5, 4, 5, 'Very clear explanation, thank you!');

console.log('Database created with sample data.');
}

// Build the database only if the "users" table is missing (first run)
function ensureDatabase() {
  const table = db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'users'").get();
  if (!table) createDatabase();
}

module.exports = { createDatabase, ensureDatabase };

// "node database/init.js" (or "npm run init") resets the database
if (require.main === module) createDatabase();
