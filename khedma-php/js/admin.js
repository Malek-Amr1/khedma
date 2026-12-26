/* admin.js - admin panel: reports, block or unblock users, delete requests. */

// Three numbers at the top
function loadReports() {
  api('GET', 'admin.php?action=reports', null, function (ok, r) {
    if (!ok) return showMessage(r.error, 'error');
    document.getElementById('reports').innerHTML =
      '<div class="card"><p class="number">' + r.users + '</p><p>Users</p></div>' +
      '<div class="card"><p class="number">' + r.requests + '</p><p>Requests</p></div>' +
      '<div class="card"><p class="number">' + r.completed + '</p><p>Completed sessions</p></div>';
  });
}

// One row of the users table
function userRowHtml(u) {
  let status = 'Active';
  if (!u.is_verified) status = 'Not verified';
  if (u.is_blocked) status = 'Blocked';
  if (u.is_admin) status = 'Admin';
  const button = u.is_admin ? '' :
    '<button type="button" data-user="' + u.id + '">' + (u.is_blocked ? 'Unblock' : 'Block') + '</button>';
  return '<tr><td>' + escapeHtml(u.name) + '</td><td>' + escapeHtml(u.email) + '</td><td>' + status + '</td><td>' + button + '</td></tr>';
}

// One row of the requests table
function requestRowHtml(r) {
  return '<tr><td>' + escapeHtml(r.lecture_title) + '</td><td>' + escapeHtml(r.learner_name) + '</td><td>' + r.status +
    '</td><td><button type="button" data-request="' + r.id + '">Delete</button></td></tr>';
}

// Load one table: what is 'users' or 'requests'
function loadTable(what, tableId, rowHtml) {
  api('GET', 'admin.php?action=' + what, null, function (ok, rows) {
    if (!ok) return showMessage(rows.error, 'error');
    document.getElementById(tableId).innerHTML = rows.map(rowHtml).join('');
  });
}

// Load everything on the page
function loadAll() {
  loadReports();
  loadTable('users', 'user-table', userRowHtml);
  loadTable('requests', 'request-table', requestRowHtml);
}

// Block a user or delete a request, then load the page data again
function doAction(action, id) {
  api('POST', 'admin.php?action=' + action + '&id=' + id, null, function (ok, data) {
    showMessage(ok ? data.message : data.error, ok ? 'success' : 'error');
    loadAll();
  });
}

// One click handler for all the buttons in the two tables
document.getElementById('content').addEventListener('click', function (event) {
  const userId = event.target.dataset.user;
  const requestId = event.target.dataset.request;
  if (userId) doAction('block', userId);
  if (requestId && confirm('Delete this request and its chat?')) doAction('delete', requestId);
});

// Start: only admins may use this page (the server checks this too)
requireUser(function (user) {
  if (user.is_admin) loadAll();
  else showMessage('This page is for admins only.', 'error');
});
