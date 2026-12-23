/* server.js - starts the Khedma web server.
   It serves the HTML files in /public and the REST API under /api. */
const express = require('express');
const session = require('express-session');
const path = require('path');
const { ensureDatabase } = require('./database/init');

// Create the database and sample data on the very first start
ensureDatabase();

const app = express();

// Read JSON sent from the front-end (fetch)
app.use(express.json());

// Remember who is logged in using a session cookie
app.use(session({
  secret: process.env.SESSION_SECRET || 'khedma-secret-key',
  resave: false,
  saveUninitialized: false
}));

// Serve the front-end files (html, css, js, images)
app.use(express.static(path.join(__dirname, 'public')));

// Connect each API topic to its route file
app.use('/api/auth', require('./routes/auth').router);
app.use('/api/requests', require('./routes/requests'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api/ratings', require('./routes/ratings'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/admin', require('./routes/admin'));

// Unknown API address -> JSON error
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// Any unexpected crash inside a route -> JSON error (the pages can show it)
app.use((err, req, res, next) => {
  if (err.status === 400) return res.status(400).json({ error: 'Invalid data was sent.' });
  console.error(err);
  res.status(500).json({ error: 'Server error. Look at the terminal for details.' });
});

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => console.log('Khedma is running at http://localhost:' + PORT));

// Friendly message if the port is already used (for example the server is already running)
server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') {
    console.error('Port ' + PORT + ' is already in use. Close the other server, or run: PORT=3001 npm start');
  } else {
    console.error(error);
  }
  process.exit(1);
});
