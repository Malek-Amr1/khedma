/* verify.js - the student types the 6-digit code from the email. */

// Test mode (XAMPP only): no email is sent, so the server gives us the code and we show it
function showTestCode(data) {
  if (data.test_code) showMessage('Test mode (XAMPP, no email): your code is ' + data.test_code, 'success');
}

// The code was saved by register.js / login.js before coming to this page
showTestCode({ test_code: sessionStorage.getItem('testCode') });
sessionStorage.removeItem('testCode');

// Check the code
document.getElementById('verify-form').addEventListener('submit', function (event) {
  event.preventDefault();
  if (!checkForm(['code'])) return;

  api('POST', 'auth.php?action=verify', { code: getValue('code') }, function (ok, data) {
    if (!ok) return showMessage(data.error, 'error');
    window.location.href = 'requests.html';
  });
});

// Ask for a new code
document.getElementById('resend-button').addEventListener('click', function () {
  api('POST', 'auth.php?action=resend', null, function (ok, data) {
    if (!ok) return showMessage(data.error, 'error');
    showMessage(data.message, 'success');
    showTestCode(data);
  });
});
