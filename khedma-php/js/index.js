/* index.js - home page: shows the newest 5 open requests. */
api('GET', 'requests.php?action=latest', null, function (ok, requests) {
  if (!ok) return showMessage(requests.error, 'error');
  showCards('latest', requests, requestCardHtml, 'No open requests yet. Be the first to ask!');
});
