/* rating.js - the learner rates the tutor (only after the session is completed). */
const requestId = getParam('id');
requireUser();

document.getElementById('rating-form').addEventListener('submit', function (event) {
  event.preventDefault();
  const checked = document.querySelector('input[name="stars"]:checked');
  if (!checked) return showMessage('Please choose 1 to 5 stars.', 'error');

  const rating = {
    request_id: requestId,
    stars: checked.value,
    comment: document.getElementById('comment').value.trim()
  };

  api('POST', '/api/ratings', rating, function (ok, data) {
    if (!ok) return showMessage(data.error, 'error');
    showMessage(data.message, 'success');
    setTimeout(function () { window.location.href = 'my-sessions.html'; }, 1500);
  });
});
