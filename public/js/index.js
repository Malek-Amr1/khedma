/* index.js - landing page: shows the latest 5 open requests. */
async function showLatest() {
  const result = await api('/api/requests/latest');
  if (!result.ok) return showMessage(result.data.error, 'error');
  showRequestCards(document.getElementById('latest'), result.data, 'No open requests yet. Be the first to ask!');
}
showLatest();
