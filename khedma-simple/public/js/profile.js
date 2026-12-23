/* profile.js - shows a user's info, courses they can explain, and average rating.
   profile.html shows me; profile.html?id=3 shows user 3. */

// Show the profile
function showProfile() {
  api('GET', '/api/profile/' + (getParam('id') || 'me'), null, function (ok, p) {
    if (!ok) return showMessage(p.error, 'error');

    document.getElementById('profile-name').textContent = p.user.name;
    document.getElementById('profile-email').textContent = p.user.email;
    document.getElementById('profile-rating').textContent = p.total > 0
      ? 'Average rating: ' + p.average.toFixed(1) + ' / 5 (' + p.total + ' ratings)'
      : 'No ratings yet.';

    // Reviews
    const reviews = document.getElementById('reviews');
    if (p.reviews.length === 0) {
      reviews.innerHTML = '<p class="empty">No reviews yet.</p>';
    } else {
      reviews.innerHTML = p.reviews.map(function (r) {
        return '<article class="card"><p>' + r.stars + ' / 5 - ' + escapeHtml(r.learner_name) + '</p><p>' +
          escapeHtml(r.comment || 'No comment') + '</p></article>';
      }).join('');
    }

    // Courses: editable on my own profile, a simple list on others
    if (p.isMe) {
      showCourseEditor(p.courses);
    } else if (p.courses.length === 0) {
      document.getElementById('course-area').innerHTML = '<p class="empty">No courses listed.</p>';
    } else {
      document.getElementById('course-area').innerHTML = p.courses.map(function (c) {
        return '<span class="tag">' + escapeHtml(c.code) + '</span> ';
      }).join('');
    }
  });
}

// Checkboxes for all courses, with my courses ticked
function showCourseEditor(myCourses) {
  api('GET', '/api/requests/courses', null, function (ok, allCourses) {
    if (!ok) return showMessage(allCourses.error, 'error');

    const myIds = myCourses.map(function (c) { return c.id; });
    let html = '<form id="course-form">';
    for (const c of allCourses) {
      html += '<label><input type="checkbox" value="' + c.id + '"' + (myIds.includes(c.id) ? ' checked' : '') + '> ' +
        escapeHtml(c.code + ' - ' + c.name) + '</label>';
    }
    html += '<button type="submit">Save courses</button></form>';
    document.getElementById('course-area').innerHTML = html;

    document.getElementById('course-form').addEventListener('submit', function (event) {
      event.preventDefault();
      const ids = [];
      for (const box of document.querySelectorAll('#course-form input:checked')) ids.push(box.value);

      api('POST', '/api/profile/courses', { course_ids: ids }, function (ok, data) {
        showMessage(ok ? data.message : data.error, ok ? 'success' : 'error');
      });
    });
  });
}

if (requireUser()) showProfile();
