/* register.js - checks the sign-up form, then sends it to the server.
   The server emails a 6-digit code and we go to the page where the code is typed. */
document.getElementById('register-form').addEventListener('submit', function (event) {
  event.preventDefault();
  if (!checkForm(['name', 'email', 'password'])) return;

  const body = { name: getValue('name'), email: getValue('email'), password: getValue('password') };
  api('POST', 'auth.php?action=register', body, function (ok, data) {
    if (!ok) return showMessage(data.error, 'error');
    goToVerifyPage(data);
  });
});
