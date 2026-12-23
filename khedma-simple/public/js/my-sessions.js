/* my-sessions.js - my requests as a learner and as a tutor (current and past). */

// One session card with a link to its chat
function sessionCardHtml(r, otherName) {
  const price = r.budget > 0 ? r.budget + ' EGP (' + (r.is_paid ? 'paid' : 'unpaid') + ')' : 'Free';
  const link = r.status === 'open' ? 'request-details.html?id=' + r.id : 'chat.html?id=' + r.id;
  return '<article class="card"><span class="tag">' + escapeHtml(r.status) + '</span>' +
    '<h3>' + escapeHtml(r.lecture_title) + '</h3>' +
    '<p class="meta">' + escapeHtml(r.course_code) + ' - ' + escapeHtml(otherName) + ' - ' + price + '</p>' +
    '<a class="button small" href="' + link + '">Open</a></article>';
}

// Show a list of session cards, or a friendly empty message.
// nameField tells which name to show: the tutor's or the learner's.
function showList(containerId, list, nameField, emptyText) {
  const container = document.getElementById(containerId);
  if (list.length === 0) {
    container.innerHTML = '<p class="empty">' + emptyText + '</p>';
    return;
  }
  container.innerHTML = list.map(function (r) {
    return sessionCardHtml(r, r[nameField] || 'Waiting for a tutor');
  }).join('');
}

function loadSessions() {
  api('GET', '/api/requests/mine', null, function (ok, data) {
    if (!ok) return showMessage(data.error, 'error');
    showList('learner-list', data.asLearner, 'tutor_name', 'You have not asked for help yet.');
    showList('tutor-list', data.asTutor, 'learner_name', 'You are not explaining any lecture yet. Visit the Requests Board.');
  });
}

if (requireUser()) loadSessions();
