/* data.js - loads and saves the data file and has small helper functions.
   All the website data lives in one JavaScript object called "data":
     data.users, data.courses, data.tutor_courses,
     data.requests, data.messages, data.ratings   (each one is an array)
   It is stored in the file data/data.json, so it is still there after a restart. */
const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'data', 'data.json');
const SAMPLE_FILE = path.join(__dirname, 'data', 'sample-data.json');

// First start: copy the sample data to create data.json
if (!fs.existsSync(DATA_FILE)) fs.copyFileSync(SAMPLE_FILE, DATA_FILE);

// Read the file once, when the server starts
const data = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));

// Write the data back to the file. Call this after every change.
function saveData() {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// The next free id for a list (biggest id + 1)
function nextId(list) {
  let biggest = 0;
  for (const item of list) {
    if (item.id > biggest) biggest = item.id;
  }
  return biggest + 1;
}

// Who is asking? The browser adds ?userId=3 to every address.
// Returns the user, or null if there is no such user or the user is blocked.
function getUser(req) {
  const id = Number(req.query.userId);
  const user = data.users.find(u => u.id === id);
  if (!user || user.is_blocked) return null;
  return user;
}

// A copy of a list with the newest item first
function newestFirst(list) {
  return list.slice().sort((a, b) => b.id - a.id);
}

// A request plus the course and people names (the pages need them)
function withNames(request) {
  const course = data.courses.find(c => c.id === request.course_id);
  const learner = data.users.find(u => u.id === request.learner_id);
  const tutor = data.users.find(u => u.id === request.tutor_id);
  return Object.assign({}, request, {
    course_name: course.name,
    course_code: course.code,
    learner_name: learner.name,
    tutor_name: tutor ? tutor.name : null
  });
}

module.exports = { data, saveData, nextId, getUser, newestFirst, withNames };
