/* create-request.js - form to post a new help request. */

// Only logged-in students can post, so load the courses after the login check
requireUser(function () {
  fillCourses(document.getElementById('course'));
});

document.getElementById('request-form').addEventListener('submit', function (event) {
  event.preventDefault();
  if (!checkForm(['course', 'lecture-title', 'description', 'budget', 'preferred-time'])) return;

  const body = {
    course_id: getValue('course'),
    lecture_title: getValue('lecture-title'),
    description: getValue('description'),
    budget: getValue('budget'),
    preferred_time: getValue('preferred-time')
  };
  api('POST', 'requests.php?action=create', body, function (ok, data) {
    if (!ok) return showMessage(data.error, 'error');
    window.location.href = 'request-details.html?id=' + data.id;
  });
});
