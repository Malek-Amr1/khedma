/* register.js - checks the sign-up form, then sends it to the server. */
document.getElementById('register-form').addEventListener('submit', function (event) {
  event.preventDefault();
  const name = document.getElementById('name').value.trim();
  const email = document.getElementById('email').value.trim().toLowerCase();
  const password = document.getElementById('password').value;

  // Front-end checks (the server checks again)
  if (!name || !email || !password) return showMessage('Please fill in all fields.', 'error');
  if (!email.endsWith('@ejust.edu.eg')) return showMessage('Use your @ejust.edu.eg email.', 'error');
  if (password.length < 6) return showMessage('Password must be at least 6 characters.', 'error');

  api('POST', '/api/auth/register', { name: name, email: email, password: password }, function (ok, data) {
    if (!ok) return showMessage(data.error, 'error');
    saveUser(data.user);
    window.location.href = 'requests.html';
  });
});
