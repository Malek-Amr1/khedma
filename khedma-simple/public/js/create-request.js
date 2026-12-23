/* create-request.js - form to post a new help request. */
requireUser();
fillCourses(document.getElementById('course'), false);

document.getElementById('request-form').addEventListener('submit', function (event) {
  event.preventDefault();
  const request = {
    course_id: document.getElementById('course').value,
    lecture_title: document.getElementById('lecture-title').value.trim(),
    description: document.getElementById('description').value.trim(),
    budget: document.getElementById('budget').value,
    preferred_time: document.getElementById('preferred-time').value.trim()
  };

  // Front-end checks (the server checks again)
  if (!request.lecture_title || !request.description || !request.preferred_time) {
    return showMessage('Please fill in all fields.', 'error');
  }
  if (request.budget === '' || isNaN(Number(request.budget)) || Number(request.budget) < 0) {
    return showMessage('Budget must be a number, 0 or more.', 'error');
  }

  api('POST', '/api/requests', request, function (ok, data) {
    if (!ok) return showMessage(data.error, 'error');
    window.location.href = 'request-details.html?id=' + data.id;
  });
});
