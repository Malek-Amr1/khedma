/* validation.js - checks the forms with regular expressions.
   The server (api/helpers.php) checks the same rules again. */

// One rule for each field. The name of the rule is the id of the input.
const rules = {
  'name': { regex: /^[\p{L} .'-]{2,50}$/u, text: 'Name must be 2 to 50 letters.' },
  'email': { regex: /^[a-z0-9._-]{2,50}@ejust\.edu\.eg$/i, text: 'Use your @ejust.edu.eg email.' },
  'password': { regex: /^(?=.*[A-Za-z])(?=.*[0-9]).{8,50}$/u, text: 'Use 8 to 50 characters with a letter and a number.' },
  'code': { regex: /^[0-9]{6}$/, text: 'The code is 6 digits.' },
  'new-password': { regex: /^(?=.*[A-Za-z])(?=.*[0-9]).{8,50}$/u, text: 'Use 8 to 50 characters with a letter and a number.' },
  'login-password': { regex: /^.+$/, text: 'Please enter your password.' },
  'course': { regex: /^[0-9]+$/, text: 'Please choose a course.' },
  'lecture-title': { regex: /^.{3,100}$/u, text: 'Lecture title must be 3 to 100 characters.' },
  'description': { regex: /^[\s\S]{10,1000}$/u, text: 'Description must be 10 to 1000 characters.' },
  'budget': { regex: /^[0-9]{1,4}$/, text: 'Budget must be a whole number from 0 to 9999.' },
  'preferred-time': { regex: /^.{3,50}$/u, text: 'Preferred time must be 3 to 50 characters.' },
  'comment': { regex: /^[\s\S]{0,300}$/u, text: 'Comment is too long (max 300 characters).' },
  'chat-text': { regex: /^.{1,500}$/u, text: 'Write a message first (max 500 characters).' }
};

// Get the text of a field without spaces around it
function getValue(id) {
  return document.getElementById(id).value.trim();
}

// Check one field. Shows or clears the message under it. Returns true if it is correct.
function checkField(id) {
  const isCorrect = rules[id].regex.test(getValue(id));
  document.getElementById(id + '-error').textContent = isCorrect ? '' : rules[id].text;
  document.getElementById(id).classList.toggle('invalid', !isCorrect);
  return isCorrect;
}

// Check a list of fields. Returns true only if all of them are correct.
function checkForm(ids) {
  const wrong = ids.filter(function (id) { return !checkField(id); });
  if (wrong.length > 0) document.getElementById(wrong[0]).focus();
  return wrong.length === 0;
}
