/* common.js - helper functions shared by all pages. */

// ---------- Who is logged in? (kept in the browser, in localStorage) ----------

// Get the saved user, or null if nobody is logged in
function getSavedUser() {
  const text = localStorage.getItem('khedmaUser');
  if (text) return JSON.parse(text);
  return null;
}

// Save the user after login or register
function saveUser(user) {
  localStorage.setItem('khedmaUser', JSON.stringify(user));
}

// Forget the user and go to the home page
function logout() {
  localStorage.removeItem('khedmaUser');
  window.location.href = 'index.html';
}

// ---------- Talking to the server ----------

// Send a request to the server. When the answer arrives, whenDone(ok, data) is called.
//   method: 'GET', 'POST' or 'DELETE'    body: an object to send, or null
//   ok: true if it worked    data: the answer from the server (or { error: '...' })
function api(method, url, body, whenDone) {
  // Tell the server who is asking by adding ?userId=... to the address
  const user = getSavedUser();
  if (user) {
    if (url.includes('?')) url += '&userId=' + user.id;
    else url += '?userId=' + user.id;
  }

  const options = { method: method, headers: { 'Content-Type': 'application/json' } };
  if (body) options.body = JSON.stringify(body);

  fetch(url, options)
    .then(function (response) {
      return response.json().then(function (data) {
        return { ok: response.ok, data: data };
      });
    })
    .catch(function () {
      // The server did not answer, or did not send JSON
      return { ok: false, data: { error: 'Cannot reach the server. Start it with "npm start" and open http://localhost:3000' } };
    })
    .then(function (result) {
      whenDone(result.ok, result.data);
    });
}

// ---------- Small helpers ----------

// Show a message in the <p id="message"> box. type is "error" or "success".
function showMessage(text, type) {
  const box = document.getElementById('message');
  if (!box) return;
  box.textContent = text;
  box.className = 'message ' + type;
}

// Make text safe before putting it inside HTML (stops script injection).
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Read ?id=5 from the page address.
function getParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

// ---------- Navbar and login check ----------

// Show "Log out" (and the Admin link for admins) in the navbar when someone is logged in.
function loadUser() {
  const user = getSavedUser();
  const authLink = document.getElementById('auth-link');

  if (user && authLink) {
    authLink.innerHTML = '<a href="#" id="logout-link">Log out</a>';
    document.getElementById('logout-link').addEventListener('click', function (event) {
      event.preventDefault();
      logout();
    });
    if (user.is_admin) document.getElementById('admin-link').classList.remove('hidden');
  }
  return user;
}

// For pages that need a login: send visitors to the login page.
function requireUser() {
  const user = getSavedUser();
  if (!user) window.location.href = 'login.html';
  return user;
}

// ---------- Shared page parts ----------

// Fill a <select> with all courses. If withAll is true, add an "All courses" option.
// whenDone is optional: it runs after the list is filled.
function fillCourses(select, withAll, whenDone) {
  api('GET', '/api/requests/courses', null, function (ok, courses) {
    if (!ok) return showMessage(courses.error, 'error');
    let html = withAll ? '<option value="">All courses</option>' : '';
    for (const course of courses) {
      html += '<option value="' + course.id + '">' + escapeHtml(course.code + ' - ' + course.name) + '</option>';
    }
    select.innerHTML = html;
    if (whenDone) whenDone();
  });
}

// Build the HTML of one request card (used on the home and requests pages).
function requestCardHtml(r) {
  const price = r.budget > 0 ? r.budget + ' EGP' : 'Free';
  return '<article class="card">' +
    '<span class="tag">' + escapeHtml(r.course_code) + '</span>' +
    '<h3>' + escapeHtml(r.lecture_title) + '</h3>' +
    '<p>' + escapeHtml(r.description) + '</p>' +
    '<p class="meta">Asked by ' + escapeHtml(r.learner_name) + ' - ' + price + '</p>' +
    '<a class="button small" href="request-details.html?id=' + r.id + '">View details</a>' +
    '</article>';
}

// Show a list of request cards inside a container, or a friendly empty message.
function showRequestCards(container, requests, emptyText) {
  if (requests.length === 0) {
    container.innerHTML = '<p class="empty">' + emptyText + '</p>';
    return;
  }
  container.innerHTML = requests.map(requestCardHtml).join('');
}

// If the page was opened by double-clicking the file, the server is not involved: tell the user.
function warnIfOpenedAsFile() {
  if (window.location.protocol !== 'file:') return;
  const notice = document.createElement('p');
  notice.className = 'notice';
  notice.textContent = 'This page was opened as a file. Run "npm start" and open http://localhost:3000 instead.';
  document.body.insertBefore(notice, document.body.firstChild);
}

// Every page: update the navbar when the page loads
document.addEventListener('DOMContentLoaded', function () {
  warnIfOpenedAsFile();
  loadUser();
});
