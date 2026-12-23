/* requests.js - Requests Board: lists open requests with course and price filters. */
const courseFilter = document.getElementById('course-filter');
const priceFilter = document.getElementById('price-filter');

// Load requests using the chosen filters
async function loadRequests() {
  const url = '/api/requests?course=' + courseFilter.value + '&price=' + priceFilter.value;
  const result = await api(url);
  if (!result.ok) return showMessage(result.data.error, 'error');
  showRequestCards(document.getElementById('request-list'), result.data, 'No open requests match your filters.');
}

document.getElementById('filter-form').addEventListener('submit', function (event) {
  event.preventDefault();
  loadRequests();
});

// Start: fill the course list, then show all requests
fillCourses(courseFilter, true).then(loadRequests);
