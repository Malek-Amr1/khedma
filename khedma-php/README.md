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
| Database | `database/khedma.sql` (6 tables), connection in `api/db.php` |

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
