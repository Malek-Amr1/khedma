/* login.js - checks the login form, then sends it to the server. */
document.getElementById('login-form').addEventListener('submit', function (event) {
  event.preventDefault();
  if (!checkForm(['email', 'login-password'])) return;

  const body = { email: getValue('email'), password: getValue('login-password') };
  api('POST', 'auth.php?action=login', body, function (ok, data) {
    // Right password but the email was never verified: go and type the code
    if (data.need_code) return goToVerifyPage(data);
    if (!ok) return showMessage(data.error, 'error');
    window.location.href = 'requests.html';
  });
});
