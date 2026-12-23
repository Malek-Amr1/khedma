/* index.js - home page: shows the latest 5 open requests. */
api('GET', '/api/requests/latest', null, function (ok, requests) {
  if (!ok) return showMessage(requests.error, 'error');
  showRequestCards(document.getElementById('latest'), requests, 'No open requests yet. Be the first to ask!');
});
