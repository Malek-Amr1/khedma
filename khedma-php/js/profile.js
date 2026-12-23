/* profile.js - user info, courses they can explain, and ratings.
   profile.html shows me; profile.html?id=3 shows user 3. */

// One review card
function reviewHtml(r) {
  return '<div class="card"><p><strong>' + r.stars + ' / 5</strong> - ' + escapeHtml(r.learner_name) + '</p>' +
    '<p>' + escapeHtml(r.comment || 'No comment') + '</p></div>';
}

// One course tag
function courseTagHtml(c) {
  return '<span class="tag">' + escapeHtml(c.code + ' - ' + c.name) + '</span> ';
}

// Show the profile
function showProfile() {
  const id = getParam('id');
  api('GET', id ? 'profile.php?id=' + Number(id) : 'profile.php', null, function (ok, p) {
    if (!ok) return showMessage(p.error, 'error');

    document.getElementById('profile-name').textContent = p.user.name;
    document.getElementById('profile-email').textContent = p.user.email;
    document.getElementById('profile-rating').textContent = p.total > 0
      ? 'Average rating: ' + p.average.toFixed(1) + ' / 5 (ratings: ' + p.total + ')'
      : 'No ratings yet.';
    showCards('reviews', p.reviews, reviewHtml, 'No reviews yet.');

    // My own courses can be edited, the courses of others are a simple list
    if (p.is_me) showCourseEditor(p.courses);
    else showCards('course-area', p.courses, courseTagHtml, 'No courses listed.');
  });
}

// Checkboxes for all courses, with my courses ticked
function showCourseEditor(myCourses) {
  const myIds = myCourses.map(function (c) { return String(c.id); });

  loadCourses(function (allCourses) {
    const boxes = allCourses.map(function (c) {
      const checked = myIds.includes(c.id) ? ' checked="checked"' : '';
      return '<label class="check-label"><input type="checkbox" value="' + c.id + '"' + checked + ' />' +
        escapeHtml(c.code + ' - ' + c.name) + '</label>';
    });
    document.getElementById('course-area').innerHTML =
      '<form id="course-form" action="#" method="post"><div>' + boxes.join('') +
      '<button type="submit">Save courses</button></div></form>';
    document.getElementById('course-form').addEventListener('submit', saveCourses);
  });
}

// Send the ticked courses to the server
function saveCourses(event) {
  event.preventDefault();
  const ids = [];
  for (const box of document.querySelectorAll('#course-form input:checked')) ids.push(box.value);

  api('POST', 'profile.php', { course_ids: ids }, function (ok, data) {
    showMessage(ok ? data.message : data.error, ok ? 'success' : 'error');
  });
}

requireUser(showProfile);
