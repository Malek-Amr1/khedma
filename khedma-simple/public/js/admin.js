/* admin.js - admin panel: reports, block/unblock users, delete requests. */

// Simple numbers at the top
function loadReports() {
  api('GET', '/api/admin/reports', null, function (ok, r) {
    if (!ok) return showMessage(r.error, 'error');
    document.getElementById('reports').innerHTML =
      '<article class="card"><p class="number">' + r.users + '</p><p>Users</p></article>' +
      '<article class="card"><p class="number">' + r.requests + '</p><p>Requests</p></article>' +
      '<article class="card"><p class="number">' + r.completed + '</p><p>Completed sessions</p></article>';
  });
}

// Users table
function loadUsers() {
  api('GET', '/api/admin/users', null, function (ok, users) {
    if (!ok) return;
    document.getElementById('user-table').innerHTML = users.map(function (u) {
      const status = u.is_admin ? 'Admin' : (u.is_blocked ? 'Blocked' : 'Active');
      const button = u.is_admin ? '' : '<button data-user="' + u.id + '">' + (u.is_blocked ? 'Unblock' : 'Block') + '</button>';
      return '<tr><td>' + escapeHtml(u.name) + '</td><td>' + escapeHtml(u.email) + '</td><td>' + status + '</td><td>' + button + '</td></tr>';
    }).join('');
  });
}

// Requests table
function loadRequests() {
  api('GET', '/api/admin/requests', null, function (ok, requests) {
    if (!ok) return;
    document.getElementById('request-table').innerHTML = requests.map(function (r) {
      return '<tr><td>' + escapeHtml(r.lecture_title) + '</td><td>' + escapeHtml(r.learner_name) + '</td><td>' +
        escapeHtml(r.status) + '</td><td><button data-request="' + r.id + '">Delete</button></td></tr>';
    }).join('');
  });
}

// One click handler for all the buttons in the two tables
document.addEventListener('click', function (event) {
  const userId = event.target.dataset.user;
  const requestId = event.target.dataset.request;

  if (userId) {
    api('POST', '/api/admin/users/' + userId + '/block', null, function () {
      loadUsers();
    });
  }
  if (requestId && confirm('Delete this request and its chat?')) {
    api('DELETE', '/api/admin/requests/' + requestId, null, function () {
      loadRequests();
      loadReports();
    });
  }
});

// Start: only admins may stay on this page
const user = requireUser();
if (user && !user.is_admin) {
  showMessage('This page is for admins only.', 'error');
} else if (user) {
  loadReports();
  loadUsers();
  loadRequests();
}
