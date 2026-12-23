/* common.js - helper functions shared by all pages. */

// Call the server. Returns { ok: true/false, data: the JSON answer }.
async function api(url, method, body) {
  const options = { method: method || 'GET', headers: {} };
  if (body) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(url, options);
  } catch (error) {
    // The browser could not connect at all
    return { ok: false, data: { error: 'Cannot reach the server. Start it with "npm start" and open http://localhost:3000' } };
  }

  try {
    return { ok: response.ok, data: await response.json() };
  } catch (error) {
    // The address answered, but not with JSON (wrong server, for example Live Server)
    return { ok: false, data: { error: 'The server sent an unexpected answer (code ' + response.status + '). Open the site from http://localhost:3000' } };
  }
}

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

// Ask the server who is logged in, then update the navbar.
async function loadUser() {
  const result = await api('/api/auth/me');
  const user = result.ok ? result.data : null;
  const authLink = document.getElementById('auth-link');

  if (user && authLink) {
    authLink.innerHTML = '<a href="#" id="logout-link">Log out</a>';
    document.getElementById('logout-link').addEventListener('click', async function (event) {
      event.preventDefault();
      await api('/api/auth/logout', 'POST');
      window.location.href = 'index.html';
    });
    if (user.is_admin) document.getElementById('admin-link').classList.remove('hidden');
  }
  return user;
}

// For pages that need a login: send visitors to the login page.
async function requireUser() {
  const user = await loadUser();
  if (!user) window.location.href = 'login.html';
  return user;
}

// Fill a <select> with all courses. If withAll is true, add an "All courses" option.
async function fillCourses(select, withAll) {
  const result = await api('/api/requests/courses');
  if (!result.ok) return showMessage(result.data.error, 'error');
  let html = withAll ? '<option value="">All courses</option>' : '';
  for (const course of result.data) {
    html += '<option value="' + course.id + '">' + escapeHtml(course.code + ' - ' + course.name) + '</option>';
  }
  select.innerHTML = html;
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
  if (!document.body.dataset.needsLogin) loadUser();
});
