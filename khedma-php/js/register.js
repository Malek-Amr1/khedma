/* register.js - checks the sign-up form, then sends it to the server. */
document.getElementById('register-form').addEventListener('submit', function (event) {
  event.preventDefault();
  if (!checkForm(['name', 'email', 'password'])) return;

  const body = { name: getValue('name'), email: getValue('email'), password: getValue('password') };
  api('POST', 'auth.php?action=register', body, function (ok, data) {
    if (!ok) return showMessage(data.error, 'error');
    window.location.href = 'requests.html';
  });
});
