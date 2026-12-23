#!/bin/bash
# setup-xampp.sh - installs XAMPP (if needed) and puts Khedma in it.
# Run it with: sudo bash setup-xampp.sh
# Warning: it resets the Khedma database to the sample data.
set -e   # stop at the first error

PROJECT="$(cd "$(dirname "$0")" && pwd)/khedma-php"
INSTALLER="$(getent passwd "${SUDO_USER:-$USER}" | cut -d: -f6)/Downloads/xampp-linux-x64-8.2.12-0-installer.run"

if [ "$(id -u)" -ne 0 ]; then echo "Please run: sudo bash setup-xampp.sh"; exit 1; fi

# 1. Install XAMPP into /opt/lampp
if [ ! -x /opt/lampp/lampp ]; then
  echo "Installing XAMPP, this takes a few minutes..."
  bash -c "chmod +x '$INSTALLER' && '$INSTALLER' --mode unattended"
fi

# 2. Start Apache and MySQL only (the FTP server is not needed)
/opt/lampp/lampp startapache
/opt/lampp/lampp startmysql

# 3. Copy the website into htdocs
mkdir -p /opt/lampp/htdocs/khedma-php
cp -r "$PROJECT/." /opt/lampp/htdocs/khedma-php/
chmod -R a+rX /opt/lampp/htdocs/khedma-php
chown -R "${SUDO_USER:-root}" /opt/lampp/htdocs/khedma-php   # so you can edit the files without sudo

# 4. Wait for MySQL, then import the database
for i in $(seq 30); do
  /opt/lampp/bin/mysqladmin -u root ping >/dev/null 2>&1 && break
  sleep 1
done
/opt/lampp/bin/mysql -u root < "$PROJECT/database/khedma.sql"

echo
echo "DONE. Open http://localhost/khedma-php/"
