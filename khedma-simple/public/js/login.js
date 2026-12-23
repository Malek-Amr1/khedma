/* login.js - sends the email and password to the server. */
document.getElementById('login-form').addEventListener('submit', function (event) {
  event.preventDefault();
  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;

  if (!email || !password) return showMessage('Please enter your email and password.', 'error');

  api('POST', '/api/auth/login', { email: email, password: password }, function (ok, data) {
    if (!ok) return showMessage(data.error, 'error');
    saveUser(data.user);                      // remember who is logged in
    window.location.href = 'requests.html';
  });
});
