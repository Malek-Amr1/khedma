/* database/db.js - opens the SQLite database file.
   It uses the SQLite that is built into Node.js (node:sqlite), so there is
   nothing extra to install or compile.
   Other files do: const db = require('../database/db'); */
const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const db = new DatabaseSync(path.join(__dirname, 'khedma.db'));

// Make SQLite enforce the links between tables (foreign keys)
db.exec('PRAGMA foreign_keys = ON');

module.exports = db;
