/* requests.js - Requests Board: open requests with course and price filters. */
const courseFilter = document.getElementById('course-filter');
const priceFilter = document.getElementById('price-filter');

// Load the requests that match the chosen filters
function loadRequests() {
  const url = 'requests.php?action=list&course=' + courseFilter.value + '&price=' + priceFilter.value;
  api('GET', url, null, function (ok, requests) {
    if (!ok) return showMessage(requests.error, 'error');
    showCards('request-list', requests, requestCardHtml, 'No open requests match your filters.');
  });
}

document.getElementById('filter-form').addEventListener('submit', function (event) {
  event.preventDefault();
  loadRequests();
});

fillCourses(courseFilter);
loadRequests();
