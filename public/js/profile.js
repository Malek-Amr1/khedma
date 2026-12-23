/* profile.js - shows a user's info, courses they can explain, and average rating.
   profile.html shows me; profile.html?id=3 shows user 3. */
document.body.dataset.needsLogin = 'yes';

async function showProfile() {
  const user = await requireUser();
  if (!user) return;
  const result = await api('/api/profile/' + (getParam('id') || 'me'));
  if (!result.ok) return showMessage(result.data.error, 'error');
  const p = result.data;

  document.getElementById('profile-name').textContent = p.user.name;
  document.getElementById('profile-email').textContent = p.user.email;
  document.getElementById('profile-rating').textContent = p.total > 0
    ? 'Average rating: ' + p.average.toFixed(1) + ' / 5 (' + p.total + ' ratings)'
    : 'No ratings yet.';

  // Reviews
  const reviews = document.getElementById('reviews');
  reviews.innerHTML = p.reviews.length === 0 ? '<p class="empty">No reviews yet.</p>' : p.reviews.map(function (r) {
    return '<article class="card"><p>' + r.stars + ' / 5 - ' + escapeHtml(r.learner_name) + '</p><p>' +
      escapeHtml(r.comment || 'No comment') + '</p></article>';
  }).join('');

  // Courses: editable on my own profile, a simple list on others
  if (p.isMe) showCourseEditor(p.courses);
  else document.getElementById('course-area').innerHTML = p.courses.length === 0 ? '<p class="empty">No courses listed.</p>'
    : p.courses.map(c => '<span class="tag">' + escapeHtml(c.code) + '</span> ').join('');
}

// Checkboxes for all courses, with my courses ticked
async function showCourseEditor(myCourses) {
  const all = await api('/api/requests/courses');
  const myIds = myCourses.map(c => c.id);
  let html = '<form id="course-form">';
  for (const c of all.data) {
    html += '<label><input type="checkbox" value="' + c.id + '"' + (myIds.includes(c.id) ? ' checked' : '') + '> ' +
      escapeHtml(c.code + ' - ' + c.name) + '</label>';
  }
  html += '<button type="submit">Save courses</button></form>';
  document.getElementById('course-area').innerHTML = html;

  document.getElementById('course-form').addEventListener('submit', async function (event) {
    event.preventDefault();
    const ids = Array.from(document.querySelectorAll('#course-form input:checked')).map(box => box.value);
    const result = await api('/api/profile/courses', 'POST', { course_ids: ids });
    showMessage(result.ok ? result.data.message : result.data.error, result.ok ? 'success' : 'error');
  });
}

showProfile();
