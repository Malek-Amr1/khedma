/* common.js - helper functions shared by all pages. */

// ---------- AJAX with JSON ----------

// Send a request to the server. When the answer arrives, whenDone(ok, data) is called.
//   method: 'GET' or 'POST'     body: an object to send, or null
//   ok: true if it worked       data: the answer from the server, or { error: '...' }
function api(method, url, body, whenDone) {
  const options = { method: method };
  if (body) {
    options.headers = { 'Content-Type': 'application/json' };
    options.body = JSON.stringify(body);          // object -> JSON text
  }

  fetch('api/' + url, options)
    .then(function (response) {
      return response.json().then(function (data) {   // JSON text -> object
        return { ok: response.ok, data: data };
      });
    })
    .catch(function () {
      return { ok: false, data: { error: 'Cannot reach the server. Check your internet (or start Apache and MySQL in XAMPP).' } };
    })
    .then(function (result) {
      whenDone(result.ok, result.data);
    });
}

// ---------- AJAX with XML ----------

// Get all courses. The server answers with XML like this:
//   <courses><course id="1"><code>CSC-211</code><name>Software Engineering</name></course></courses>
// whenDone receives a normal array: [{ id: '1', code: 'CSC-211', name: '...' }]
function loadCourses(whenDone) {
  const xhr = new XMLHttpRequest();
  xhr.open('GET', 'api/courses.php');

  xhr.onload = function () {
    const xml = xhr.responseXML;                  // the browser parses the XML for us
    if (xhr.status !== 200 || !xml) return showMessage('Could not load the courses.', 'error');

    const courses = [];
    for (const item of xml.getElementsByTagName('course')) {
      courses.push({
        id: item.getAttribute('id'),
        code: item.getElementsByTagName('code')[0].textContent,
        name: item.getElementsByTagName('name')[0].textContent
      });
    }
    whenDone(courses);
  };
  xhr.onerror = function () {
    showMessage('Could not load the courses.', 'error');
  };
  xhr.send();
}

// Add all courses to a <select> list. whenDone is optional.
function fillCourses(select, whenDone) {
  loadCourses(function (courses) {
    for (const course of courses) {
      const option = document.createElement('option');
      option.value = course.id;
      option.textContent = course.code + ' - ' + course.name;
      select.appendChild(option);
    }
    if (whenDone) whenDone();
  });
}

// ---------- Small helpers ----------

// Show a message in the <p id="message"> box. type is 'error' or 'success'.
function showMessage(text, type) {
  const box = document.getElementById('message');
  box.textContent = text;
  box.className = 'message ' + type;
  box.setAttribute('role', 'status');             // screen readers read it aloud
}

// Make text safe before putting it inside HTML (stops script injection).
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Read a value from the page address, for example ?id=5
function getParam(name) {
  return new URLSearchParams(window.location.search).get(name);
}

// 0 -> "Free", 50 -> "50 EGP"
function priceText(budget) {
  return budget > 0 ? budget + ' EGP' : 'Free';
}

// ---------- Who is logged in? ----------

// Ask the server who is logged in, then call whenDone(user). user is null for visitors.
function loadUser(whenDone) {
  api('GET', 'auth.php?action=me', null, function (ok, data) {
    if (!ok) return showMessage(data.error, 'error');
    whenDone(data.user);
  });
}

// For pages that need a login: visitors go to the login page.
function requireUser(whenDone) {
  loadUser(function (user) {
    if (user) whenDone(user);
    else window.location.href = 'login.html';
  });
}

// After registering (or logging in with an email that is not verified yet): go to the code page.
// In test mode the server sends the code itself; we keep it for the next page.
function goToVerifyPage(data) {
  if (data.test_code) sessionStorage.setItem('testCode', data.test_code);
  window.location.href = 'verify.html';
}

// ---------- Navigation bar ----------

// Show the right links for this user
function updateNavbar(user) {
  if (!user) return;
  document.getElementById('login-item').classList.add('hidden');
  document.getElementById('logout-item').classList.remove('hidden');
  if (user.is_admin) document.getElementById('admin-link').classList.remove('hidden');
}

// Color the link of the page we are on
function markActiveLink() {
  const page = window.location.pathname.split('/').pop();
  for (const link of document.querySelectorAll('.navbar li a')) {
    if (link.getAttribute('href') === page) link.classList.add('active');
  }
}

document.getElementById('logout-link').addEventListener('click', function (event) {
  event.preventDefault();
  api('POST', 'auth.php?action=logout', null, function () {
    window.location.href = 'index.html';
  });
});

// ---------- Request cards (home page and requests page) ----------

// Build the HTML of one request card
function requestCardHtml(r) {
  return '<div class="card">' +
    '<span class="tag">' + escapeHtml(r.course_code) + '</span>' +
    '<h3>' + escapeHtml(r.lecture_title) + '</h3>' +
    '<p>' + escapeHtml(r.description) + '</p>' +
    '<p class="meta">Asked by ' + escapeHtml(r.learner_name) + ' - ' + priceText(r.budget) + '</p>' +
    '<a class="button small" href="request-details.html?id=' + r.id + '">View details</a>' +
    '</div>';
}

// Put a list of cards inside a container, or a friendly text if the list is empty.
// cardHtml is the function that builds one card.
function showCards(containerId, list, cardHtml, emptyText) {
  const container = document.getElementById(containerId);
  if (list.length === 0) {
    container.innerHTML = '<p class="empty">' + emptyText + '</p>';
  } else {
    container.innerHTML = list.map(cardHtml).join('');
  }
}

// ---------- Start (runs on every page) ----------
markActiveLink();
if (window.location.protocol === 'file:') {
  showMessage('Do not double-click the file. Start XAMPP and open http://localhost/khedma-php/ instead.', 'error');
} else {
  loadUser(updateNavbar);
}
