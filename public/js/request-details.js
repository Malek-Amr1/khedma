/* request-details.js - shows one request and the right buttons for this user. */
document.body.dataset.needsLogin = 'yes';
const requestId = getParam('id');

async function showDetails() {
  const user = await loadUser();
  const result = await api('/api/requests/' + requestId);
  if (!result.ok) return showMessage(result.data.error, 'error');
  const r = result.data;

  const price = r.budget > 0 ? r.budget + ' EGP' : 'Free';
  document.getElementById('details').innerHTML =
    '<span class="tag">' + escapeHtml(r.course_code) + '</span> ' +
    '<span class="tag">' + escapeHtml(r.status) + '</span>' +
    '<h1>' + escapeHtml(r.lecture_title) + '</h1>' +
    '<p>' + escapeHtml(r.description) + '</p>' +
    '<p class="meta">Course: ' + escapeHtml(r.course_name) + '</p>' +
    '<p class="meta">Asked by: ' + escapeHtml(r.learner_name) + '</p>' +
    '<p class="meta">Budget: ' + price + ' - Preferred time: ' + escapeHtml(r.preferred_time) + '</p>' +
    (r.tutor_name ? '<p class="meta">Tutor: ' + escapeHtml(r.tutor_name) + '</p>' : '');

  const actions = document.getElementById('actions');
  const isInvolved = user && (user.id === r.learner_id || user.id === r.tutor_id);

  if (r.status === 'open' && !user) {
    actions.innerHTML = '<a class="button" href="login.html">Log in to help</a>';
  } else if (r.status === 'open' && user.id !== r.learner_id) {
    actions.innerHTML = '<button id="accept-button">I\'ll explain</button>';
    document.getElementById('accept-button').addEventListener('click', acceptRequest);
  } else if (r.status === 'open') {
    actions.innerHTML = '<p class="meta">This is your request. Wait for a tutor to accept it.</p>';
  } else if (isInvolved) {
    actions.innerHTML = '<a class="button" href="chat.html?id=' + r.id + '">Open chat</a>';
  } else {
    actions.innerHTML = '<p class="meta">This request is already taken.</p>';
  }
}

// The tutor accepts the request, then goes to the chat
async function acceptRequest() {
  const result = await api('/api/requests/' + requestId + '/accept', 'POST');
  if (!result.ok) return showMessage(result.data.error, 'error');
  window.location.href = 'chat.html?id=' + requestId;
}

showDetails();
