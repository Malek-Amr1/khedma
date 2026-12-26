# Khedma - CNC111 project

A website where E-JUST students explain lectures to each other.
XHTML + CSS + JavaScript + PHP + MySQL.

## How to run (XAMPP)

1. Install XAMPP from https://www.apachefriends.org
2. Copy the folder `khedma-php` into the `htdocs` folder of XAMPP:
   - Windows: `C:\xampp\htdocs\`
   - Linux: `/opt/lampp/htdocs/`
3. Start **Apache** and **MySQL** (Windows: XAMPP Control Panel. Linux: `sudo /opt/lampp/lampp start`).
4. Open http://localhost/phpmyadmin, click **Import**, choose `database/khedma.sql`, and press Import.
5. Open http://localhost/khedma-php/

Do not double-click the HTML files. PHP only works through `http://localhost`.

| Account | Password |
|---|---|
| admin@ejust.edu.eg | admin123 |
| ahmed@ / mariam@ / omar@ / nour@ejust.edu.eg | student123 |

New accounts must type a 6-digit code that is sent to their email.
On XAMPP no email is sent (test mode): the code is shown on the page in a green box.

To reset the data, import `khedma.sql` again.
To show the chat live, log in as Ahmed in one browser and as Mariam in another (or a private window).

## If something does not work

| Problem | Solution |
|---|---|
| "Check that MySQL is running..." | Start MySQL, then import `khedma.sql` |
| It still does not connect | Your MySQL has a password: write it in `api/db.php` |
| Page not found | The folder must be `htdocs/khedma-php` |

## Where is each item of the cover sheet?

| Item | Where to show it |
|---|---|
| HTML | Any `.html` page: XHTML 1.0 Strict, comments, no styling inside |
| CSS | `css/style.css`: element, class, id, child `>`, sibling `+`, attribute selectors, `@media` |
| JavaScript | `js/common.js` (shared functions) and one file for each page |
| Validation | `js/validation.js` (browser) and the rules in `api/helpers.php` (server) |
| AJAX with XML | `api/courses.php` sends XML, `loadCourses()` in `js/common.js` reads it |
| AJAX with JSON | `api()` in `js/common.js`, `sendJson()` and `readBody()` in `api/helpers.php` |
| PHP | The `api` folder |
| Database | `database/khedma.sql` (7 tables), connection in `api/db.php` |

## Questions the TA may ask

- **What happens when I press Log in?** `login.js` checks the form, `api()` sends JSON to `auth.php?action=login`,
  PHP finds the user and checks the hash with `password_verify`, then saves the user id in the session.
- **How does the website know who I am?** The browser keeps a session cookie. PHP keeps `user_id` in `$_SESSION`.
- **Why check the input twice?** JavaScript is for fast, friendly messages. Anyone can skip JavaScript, so PHP must check again.
- **How do you stop SQL injection?** The SQL has `?` marks and the values are sent separately (`runQuery` in `helpers.php`).
- **How do you stop script injection?** `escapeHtml()` changes `<` to `&lt;` before showing text from users.
- **Why are passwords unreadable in the database?** We only save a hash made with `password_hash`.
- **How does the chat update?** Every 3 seconds the page asks for messages newer than the last one it has.
- **What if two tutors accept together?** The SQL says `WHERE status = 'open'`, so only the first one changes the row.
- **How does the email code work?** `auth.php` makes a random 6-digit code, saves only its hash and emails the code
  with `mailer.php`. The code works for 15 minutes and dies after 5 wrong tries.
- **What if a student forgets the password?** `forgot.html` emails a code the same way; the right code plus a new password
  changes the hash (`auth.php?action=forgot` and `action=reset`).
- **How do you stop password guessing?** Wrong passwords are counted in the `attempts` table: 8 wrong tries lock that email for 15 minutes.
- **What is CSRF and how do you stop it?** Another website sending a form in my name. The cookie is `SameSite`, and `helpers.php`
  refuses a POST whose `Origin` is another website.

## Security list

| Risk | Protection | Where |
|---|---|---|
| SQL injection | Prepared statements | `runQuery()` in `api/helpers.php` |
| Script injection (XSS) | `escapeHtml()`, and a Content Security Policy | `js/common.js`, `.htaccess` |
| Stolen passwords | Only hashes are saved (`password_hash`) | `api/auth.php` |
| Fake emails | 6-digit code sent to the email | `api/auth.php`, `api/mailer.php` |
| Password / code guessing | Limits in the `attempts` table | `api/helpers.php` |
| CSRF | `SameSite` cookie + `Origin` check | `api/helpers.php` |
| Session stealing | `HttpOnly` + `Secure` cookie, new session id after login | `api/helpers.php` |
| Clickjacking | `X-Frame-Options: DENY` | `.htaccess` |
| Reading private data | Every API checks who is logged in; emails are hidden from other students | `api/*.php` |
| Spam | 10 requests per hour, 30 chat messages per minute | `api/requests.php`, `api/chat.php` |
| Passwords on GitHub | `api/config.php` is in `.gitignore` | `.gitignore` |
