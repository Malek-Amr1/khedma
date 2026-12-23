/* login.js - sends the email and password to the server. */
document.getElementById('login-form').addEventListener('submit', async function (event) {
  event.preventDefault();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  if (!email || !password) return showMessage('Please enter your email and password.', 'error');

  const result = await api('/api/auth/login', 'POST', { email: email, password: password });
  if (!result.ok) return showMessage(result.data.error, 'error');
  window.location.href = 'requests.html';
});
