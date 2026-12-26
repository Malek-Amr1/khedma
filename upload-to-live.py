#!/usr/bin/env python3
"""upload-to-live.py - uploads the khedma-php folder to the live site (InfinityFree) with FTP.

Run it from the project folder:   python3 upload-to-live.py
It asks for the hosting account password (the one shown in the InfinityFree dashboard).
The password is only used for this upload and to write api/config.php on the server.
It is never saved on this computer and never goes to GitHub.
"""
import ftplib, getpass, io, os, sys

FTP_HOST = 'ftpupload.net'
ACCOUNT = 'if0_43781463'                 # FTP username and MySQL username
DB_HOST = 'sql105.infinityfree.com'
DB_NAME = 'if0_43781463_khedma'
LOCAL = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'khedma-php')
REMOTE = '/htdocs'
SKIP = {'README.md', os.path.join('database', 'khedma.sql')}   # not needed on the live site

password = getpass.getpass('Hosting account password (hidden while you type): ')

try:
    ftp = ftplib.FTP(FTP_HOST, timeout=60)
    ftp.login(ACCOUNT, password)
except ftplib.all_errors as error:
    sys.exit('Could not log in: ' + str(error))
print('Logged in. Uploading...')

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
safe = password.replace('\\', '\\\\').replace("'", "\\'")
config = ("<?php\n/* config.php - database settings of the live site. Not on GitHub. */\n"
          "$dbHost = '%s';\n$dbName = '%s';\n$dbUser = '%s';\n$dbPassword = '%s';\n"
          % (DB_HOST, DB_NAME, ACCOUNT, safe))
ftp.storbinary('STOR ' + REMOTE + '/api/config.php', io.BytesIO(config.encode('utf-8')))
ftp.quit()
print('Done: %d files uploaded and api/config.php written.' % count)
