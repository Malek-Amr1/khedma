/* request-details.js - shows one request and the right button for this user. */
const requestId = Number(getParam('id'));

// Link to the profile of a student
function profileLink(id, name) {
  return '<a href="profile.html?id=' + id + '">' + escapeHtml(name) + '</a>';
}

// Show the request
function showDetails(r) {
  document.getElementById('details').innerHTML =
    '<span class="tag">' + escapeHtml(r.course_code) + '</span> ' +
    '<span class="tag">' + r.status + '</span>' +
    '<h1>' + escapeHtml(r.lecture_title) + '</h1>' +
    '<p class="description">' + escapeHtml(r.description) + '</p>' +
    '<p class="meta">Course: ' + escapeHtml(r.course_name) + '</p>' +
    '<p class="meta">Asked by: ' + profileLink(r.learner_id, r.learner_name) + '</p>' +
    (r.tutor_id ? '<p class="meta">Tutor: ' + profileLink(r.tutor_id, r.tutor_name) + '</p>' : '') +
    '<p class="meta">Budget: ' + priceText(r.budget) + '</p>' +
    '<p class="meta">Preferred time: ' + escapeHtml(r.preferred_time) + '</p>';
}

// Show the right button. user is null for visitors.
function showActions(r, user) {
  const actions = document.getElementById('actions');
  const isLearner = user && user.id === r.learner_id;
  const isTutor = user && user.id === r.tutor_id;

  if (r.status !== 'open') {
    if (isLearner || isTutor) actions.innerHTML = '<a class="button" href="chat.html?id=' + r.id + '">Open chat</a>';
    else actions.innerHTML = '<p class="meta">This request is already taken.</p>';
  } else if (!user) {
    actions.innerHTML = '<a class="button" href="login.html">Log in to help</a>';
  } else if (isLearner) {
    actions.innerHTML = '<p class="meta">This is your request. Wait for a tutor to accept it.</p>';
  } else {
    actions.innerHTML = '<button type="button" id="accept-button">I\'ll explain</button>';
    document.getElementById('accept-button').addEventListener('click', acceptRequest);
  }
}

// The tutor accepts the request, then goes to the chat
function acceptRequest() {
  api('POST', 'requests.php?action=accept&id=' + requestId, null, function (ok, data) {
    if (!ok) return showMessage(data.error, 'error');
    window.location.href = 'chat.html?id=' + requestId;
  });
}

// Start: get the user, then the request
loadUser(function (user) {
  api('GET', 'requests.php?action=details&id=' + requestId, null, function (ok, r) {
    if (!ok) {
      document.getElementById('details').classList.add('hidden');
      return showMessage(r.error, 'error');
    }
    showDetails(r);
    showActions(r, user);
  });
});
