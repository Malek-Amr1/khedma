/* create-request.js - form to post a new help request. */
document.body.dataset.needsLogin = 'yes';
requireUser();
fillCourses(document.getElementById('course'), false);

document.getElementById('request-form').addEventListener('submit', async function (event) {
  event.preventDefault();
  const data = {
    course_id: document.getElementById('course').value,
    lecture_title: document.getElementById('lecture-title').value.trim(),
    description: document.getElementById('description').value.trim(),
    budget: document.getElementById('budget').value,
    preferred_time: document.getElementById('preferred-time').value.trim()
  };

  // Front-end checks (the server checks again)
  if (!data.lecture_title || !data.description || !data.preferred_time) {
    return showMessage('Please fill in all fields.', 'error');
  }
  if (data.budget === '' || isNaN(Number(data.budget)) || Number(data.budget) < 0) {
    return showMessage('Budget must be a number, 0 or more.', 'error');
  }

  const result = await api('/api/requests', 'POST', data);
  if (!result.ok) return showMessage(result.data.error, 'error');
  window.location.href = 'request-details.html?id=' + result.data.id;
});
