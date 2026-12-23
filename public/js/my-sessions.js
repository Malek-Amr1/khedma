/* my-sessions.js - my requests as a learner and as a tutor (current and past). */
document.body.dataset.needsLogin = 'yes';

// One session card with a link to its chat
function sessionCardHtml(r, otherName) {
  const price = r.budget > 0 ? r.budget + ' EGP (' + (r.is_paid ? 'paid' : 'unpaid') + ')' : 'Free';
  const link = r.status === 'open' ? 'request-details.html?id=' + r.id : 'chat.html?id=' + r.id;
  return '<article class="card"><span class="tag">' + escapeHtml(r.status) + '</span>' +
    '<h3>' + escapeHtml(r.lecture_title) + '</h3>' +
    '<p class="meta">' + escapeHtml(r.course_code) + ' - ' + escapeHtml(otherName) + ' - ' + price + '</p>' +
    '<a class="button small" href="' + link + '">Open</a></article>';
}

function showList(containerId, list, nameField, emptyText) {
  const container = document.getElementById(containerId);
  container.innerHTML = list.length === 0 ? '<p class="empty">' + emptyText + '</p>'
    : list.map(r => sessionCardHtml(r, r[nameField] || 'Waiting for a tutor')).join('');
}

async function loadSessions() {
  const user = await requireUser();
  if (!user) return;
  const result = await api('/api/requests/mine');
  if (!result.ok) return showMessage(result.data.error, 'error');
  showList('learner-list', result.data.asLearner, 'tutor_name', 'You have not asked for help yet.');
  showList('tutor-list', result.data.asTutor, 'learner_name', 'You are not explaining any lecture yet. Visit the Requests Board.');
}
loadSessions();
