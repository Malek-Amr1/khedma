/* my-sessions.js - my requests as a learner and as a tutor (current and past). */

// One session card. otherName is the name of the other student.
function sessionCardHtml(r, otherName) {
  const payment = r.budget > 0 ? priceText(r.budget) + (r.is_paid ? ' (paid)' : ' (not paid)') : 'Free';
  const page = r.status === 'open' ? 'request-details.html' : 'chat.html';
  return '<div class="card"><span class="tag">' + r.status + '</span>' +
    '<h3>' + escapeHtml(r.lecture_title) + '</h3>' +
    '<p class="meta">' + escapeHtml(r.course_code + ' - ' + otherName) + ' - ' + payment + '</p>' +
    '<a class="button small" href="' + page + '?id=' + r.id + '">Open</a></div>';
}

// When I am the learner the other student is the tutor, and the opposite
function learnerCardHtml(r) { return sessionCardHtml(r, r.tutor_name || 'Waiting for a tutor'); }
function tutorCardHtml(r) { return sessionCardHtml(r, r.learner_name); }

requireUser(function () {
  api('GET', 'requests.php?action=mine', null, function (ok, data) {
    if (!ok) return showMessage(data.error, 'error');
    showCards('learner-list', data.as_learner, learnerCardHtml, 'You have not asked for help yet.');
    showCards('tutor-list', data.as_tutor, tutorCardHtml, 'You are not explaining any lecture yet.');
  });
});
