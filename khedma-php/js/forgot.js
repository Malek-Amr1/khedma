/* forgot.js - "Forgot your password?" in two steps on one page:
   step 1: the email -> the server emails a 6-digit code
   step 2: the code + a new password -> the password is changed */

// Step 1: ask for a code
document.getElementById('forgot-form').addEventListener('submit', function (event) {
  event.preventDefault();
  if (!checkForm(['email'])) return;

  api('POST', 'auth.php?action=forgot', { email: getValue('email') }, function (ok, data) {
    if (!ok) return showMessage(data.error, 'error');

    // Test mode (XAMPP only): no email is sent, so the server gives us the code and we show it
    let text = data.message;
    if (data.test_code) text = 'Test mode (XAMPP, no email): your code is ' + data.test_code;
    showMessage(text, 'success');

    // Hide step 1 and show step 2
    document.getElementById('forgot-form').classList.add('hidden');
    document.getElementById('reset-form').classList.remove('hidden');
    document.getElementById('code').focus();
  });
});

// Step 2: send the code and the new password
document.getElementById('reset-form').addEventListener('submit', function (event) {
  event.preventDefault();
  if (!checkForm(['code', 'new-password'])) return;

  const body = { code: getValue('code'), password: getValue('new-password') };
  api('POST', 'auth.php?action=reset', body, function (ok, data) {
    if (!ok) return showMessage(data.error, 'error');
    window.location.href = 'requests.html';   // the server logged us in
  });
});
