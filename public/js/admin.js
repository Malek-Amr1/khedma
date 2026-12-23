/* admin.js - admin panel: reports, block/unblock users, delete requests. */
document.body.dataset.needsLogin = 'yes';

// Simple numbers at the top
async function loadReports() {
  const result = await api('/api/admin/reports');
  if (!result.ok) return showMessage(result.data.error, 'error');
  const r = result.data;
  document.getElementById('reports').innerHTML =
    '<article class="card"><p class="number">' + r.users + '</p><p>Users</p></article>' +
    '<article class="card"><p class="number">' + r.requests + '</p><p>Requests</p></article>' +
    '<article class="card"><p class="number">' + r.completed + '</p><p>Completed sessions</p></article>';
}

// Users table
async function loadUsers() {
  const result = await api('/api/admin/users');
  if (!result.ok) return;
  document.getElementById('user-table').innerHTML = result.data.map(function (u) {
    const status = u.is_admin ? 'Admin' : (u.is_blocked ? 'Blocked' : 'Active');
    const button = u.is_admin ? '' : '<button data-user="' + u.id + '">' + (u.is_blocked ? 'Unblock' : 'Block') + '</button>';
    return '<tr><td>' + escapeHtml(u.name) + '</td><td>' + escapeHtml(u.email) + '</td><td>' + status + '</td><td>' + button + '</td></tr>';
  }).join('');
}

// Requests table
async function loadRequests() {
  const result = await api('/api/admin/requests');
  if (!result.ok) return;
  document.getElementById('request-table').innerHTML = result.data.map(function (r) {
    return '<tr><td>' + escapeHtml(r.lecture_title) + '</td><td>' + escapeHtml(r.learner_name) + '</td><td>' +
      escapeHtml(r.status) + '</td><td><button data-request="' + r.id + '">Delete</button></td></tr>';
  }).join('');
}

// One click handler for all the buttons in the two tables
document.addEventListener('click', async function (event) {
  const userId = event.target.dataset.user;
  const requestId = event.target.dataset.request;
  if (userId) {
    await api('/api/admin/users/' + userId + '/block', 'POST');
    loadUsers();
  }
  if (requestId && confirm('Delete this request and its chat?')) {
    await api('/api/admin/requests/' + requestId, 'DELETE');
    loadRequests();
    loadReports();
  }
});

// Start: only admins may stay on this page
async function start() {
  const user = await requireUser();
  if (!user) return;
  if (!user.is_admin) return showMessage('This page is for admins only.', 'error');
  loadReports();
  loadUsers();
  loadRequests();
}
start();
