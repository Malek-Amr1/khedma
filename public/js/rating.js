/* rating.js - the learner rates the tutor (only after the session is completed). */
document.body.dataset.needsLogin = 'yes';
const requestId = getParam('id');

document.getElementById('rating-form').addEventListener('submit', async function (event) {
  event.preventDefault();
  const checked = document.querySelector('input[name="stars"]:checked');
  if (!checked) return showMessage('Please choose 1 to 5 stars.', 'error');

  const result = await api('/api/ratings', 'POST', {
    request_id: requestId,
    stars: checked.value,
    comment: document.getElementById('comment').value.trim()
  });
  if (!result.ok) return showMessage(result.data.error, 'error');
  showMessage(result.data.message, 'success');
  setTimeout(() => { window.location.href = 'my-sessions.html'; }, 1500);
});

requireUser();
