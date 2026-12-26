#!/usr/bin/env python3
"""upload-to-live.py - uploads the khedma-php folder to the live site (InfinityFree) with FTP.

Run it from the project folder:   python3 upload-to-live.py
It asks for:
  1. the hosting account password (the one shown in the InfinityFree dashboard)
  2. the Gmail address that sends the verification codes, and its "app password"
     (press Enter at these two questions to keep what is already on the server)
The passwords are only used for this upload and to write api/config.php on the server.
They are never saved on this computer and never go to GitHub.
"""
import ftplib, getpass, io, os, re, sys

FTP_HOST = 'ftpupload.net'
ACCOUNT = 'if0_43781463'                 # FTP username and MySQL username
DB_HOST = 'sql105.infinityfree.com'
DB_NAME = 'if0_43781463_khedma'
LOCAL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'khedma-php')
REMOTE = '/khedma.free.nf/htdocs'        # the folder of https://khedma.free.nf
OLD_REMOTE = '/htdocs'                  # the folder of the first address (malek-amr2.free.nf)
SKIP = {'README.md', os.path.join('database', 'khedma.sql'), os.path.join('database', 'update-verification.sql')}   # not needed on the live site

# All the questions come first, so the connection does not wait for you later
# When you paste into a terminal, it can add invisible "paste markers" around the text.
# This removes them, so a pasted password is exactly what you copied.
def clean(text):
    text = re.sub(r'\x1b\[[0-9;]*[~A-Za-z]', '', text)       # paste markers and arrow keys
    return ''.join(c for c in text if c.isprintable()).strip()

password = clean(getpass.getpass('1) Hosting account password (hidden while you type): '))
new_mail_user = input('2) Gmail address that sends the codes (Enter = keep the one on the server): ').strip()
found = re.search(r'[A-Za-z0-9._+-]+@[A-Za-z0-9.-]+', new_mail_user)   # ignore stray keys typed by mistake
new_mail_user = found.group(0) if found else ''
new_mail_password = clean(getpass.getpass('3) Gmail app password (hidden; Enter = keep the one on the server): ')).replace(' ', '')

# A Gmail app password is always 16 letters (Google shows them as 4 groups of 4).
# Spaces, dashes or dots between the groups do not matter: we keep only the letters.
if new_mail_password:
    letters = re.sub(r'[^A-Za-z]', '', new_mail_password)
    # A safe picture of what was typed: every letter becomes "a", every number "9", anything else "?".
    # It shows the shape without showing the password itself.
    shape = re.sub(r'[^a9 ]', '?', re.sub(r'[0-9]', '9', re.sub(r'[A-Za-z]', 'a', new_mail_password)))
    print('   Shape of what you typed: ' + shape + '   (an app password looks like: aaaaaaaaaaaaaaaa)')
    has_digit = re.search(r'[0-9]', new_mail_password) is not None
    if len(letters) == 16 and not has_digit:
        new_mail_password = letters.lower()
        print('   App password received: 16 letters. Good.')
    elif has_digit:
        sys.exit('STOPPED: this has numbers in it, and an app password never has numbers.\n'
                 'So this is a normal password (maybe the hosting password is still in the clipboard).\n'
                 'TYPE the 16 letters by hand: the ones Google shows after you click Create.')
    else:
        sys.exit('STOPPED: an app password has 16 letters (4 groups of 4), but you gave %d letters.\n'
                 'Count the groups in the Google window again: every group has exactly 4 letters.'
                 % len(letters))
else:
    print('   No new app password typed: keeping the one on the server.')

# Try an encrypted connection first (FTP with TLS). Plain FTP only if the host cannot do TLS.
def connect(encrypted):
    if encrypted:
        connection = ftplib.FTP_TLS(FTP_HOST, timeout=60)
        connection.auth()                   # switch to TLS before the password is sent
    else:
        connection = ftplib.FTP(FTP_HOST, timeout=60)
    try:
        connection.login(ACCOUNT, password)
    except ftplib.error_perm as error:
        sys.exit('Could not log in (wrong password?): ' + str(error))
    if encrypted:
        connection.prot_p()                 # the files travel encrypted too
    connection.nlst('/')                    # a small test that file transfers work
    return connection

try:
    ftp = connect(True)
    print('Logged in (encrypted connection).')
except ftplib.all_errors + (OSError,):
    try:
        ftp = connect(False)
        print('Logged in (the host could not do encryption, so this is plain FTP).')
    except ftplib.all_errors + (OSError,) as error:
        sys.exit('Could not connect: ' + str(error))

# Read the email settings that are on the server now (if any), so Enter can keep them
old = io.BytesIO()
for folder in (REMOTE, OLD_REMOTE):         # look in the new folder first, then in the old one
    try:
        ftp.retrbinary('RETR ' + folder + '/api/config.php', old.write)
        break
    except ftplib.all_errors:
        old = io.BytesIO()
old = old.getvalue().decode('utf-8', 'replace')

def old_setting(name):
    found = re.search(r"\$" + name + r" = '((?:[^'\\]|\\.)*)';", old)
    return found.group(1) if found else ''

def php_text(text):                         # make a text safe inside '...' in PHP
    return text.replace('\\', '\\\\').replace("'", "\\'")

mail_user = old_setting('mailUser')
mail_password = old_setting('mailPassword')   # already written in the PHP way

if new_mail_user:
    # A typing mistake in the address makes Gmail refuse the login, so check it with the user
    if mail_user and new_mail_user.lower() != mail_user.lower():
        print('   The server has the address: ' + mail_user)
        print('   You typed the address:      ' + new_mail_user)
        if input('   Change it to what you typed? Type yes or no: ').strip().lower() not in ('yes', 'y'):
            new_mail_user = mail_user
            print('   Kept: ' + mail_user)
    mail_user = php_text(new_mail_user)
if new_mail_password:
    mail_password = php_text(new_mail_password)
if not mail_user or not mail_password:
    print('WARNING: no Gmail settings. New students cannot register until you run this again and enter them.')

print('The codes will be sent from: ' + (mail_user or '(nothing set)'))
print('Uploading...')

def make_folder(path):
    try:
        ftp.mkd(path)
    except ftplib.error_perm:
        pass                                # the folder is already there

count = 0
for folder, _, files in os.walk(LOCAL):
    relative = os.path.relpath(folder, LOCAL)
    remote_folder = REMOTE if relative == '.' else REMOTE + '/' + relative.replace(os.sep, '/')
    make_folder(remote_folder)
    for name in sorted(files):
        key = name if relative == '.' else os.path.join(relative, name)
        if key in SKIP or name == 'config.php':
            continue
        with open(os.path.join(folder, name), 'rb') as file:
            ftp.storbinary('STOR ' + remote_folder + '/' + name, file)
        count += 1
        print('  uploaded', key)

# The database settings of the live site (written on the server only)
config = ("<?php\n/* config.php - settings of the live site. Not on GitHub. */\n"
          "$dbHost = '%s';\n$dbName = '%s';\n$dbUser = '%s';\n$dbPassword = '%s';\n"
          "$mailUser = '%s';\n$mailPassword = '%s';\n"
          % (DB_HOST, DB_NAME, ACCOUNT, php_text(password), mail_user, mail_password))
ftp.storbinary('STOR ' + REMOTE + '/api/config.php', io.BytesIO(config.encode('utf-8')))

# The first address (malek-amr2.free.nf) forwards every visitor to the new address
forward = ("# This old address forwards to the new one\n"
           "RewriteEngine On\n"
           "RewriteRule ^ https://khedma.free.nf%{REQUEST_URI} [L,R=301]\n")
ftp.storbinary('STOR ' + OLD_REMOTE + '/.htaccess', io.BytesIO(forward.encode('utf-8')))
print('The old address now forwards to https://khedma.free.nf')
ftp.quit()
print('Done: %d files uploaded and api/config.php written.' % count)
