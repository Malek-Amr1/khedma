/* rating.js - the learner rates the tutor (only after the session is completed). */
requireUser(function () { });   // visitors go to the login page

document.getElementById('rating-form').addEventListener('submit', function (event) {
  event.preventDefault();
  const star = document.querySelector('input[name="stars"]:checked');
  if (!star) return showMessage('Please choose 1 to 5 stars.', 'error');
  if (!checkForm(['comment'])) return;

  const body = { request_id: getParam('id'), stars: star.value, comment: getValue('comment') };
  api('POST', 'ratings.php', body, function (ok, data) {
    if (!ok) return showMessage(data.error, 'error');
    showMessage(data.message, 'success');
    setTimeout(function () { window.location.href = 'my-sessions.html'; }, 1500);
  });
});
