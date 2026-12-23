#!/bin/sh
# Mac / Linux: installs the packages (first time) and starts Khedma.
cd "$(dirname "$0")"
command -v npm >/dev/null 2>&1 || { echo "Node.js was not found. Install the LTS version from https://nodejs.org and try again."; exit 1; }
[ -f node_modules/express/package.json ] || npm install
echo "Open http://localhost:3000 in your browser. Press Ctrl+C to stop."
npm start
