/* server.js - starts the Khedma web server.
   It serves the HTML files in /public and the API under /api. */
const express = require('express');
const path = require('path');
require('./data');   // loads the data file (and creates it on the first start)

const app = express();

// Read JSON sent by the pages (fetch)
app.use(express.json());

// Serve the front-end files (html, css, js, images)
app.use(express.static(path.join(__dirname, 'public')));

// Connect each API topic to its route file
app.use('/api/auth', require('./routes/auth'));
app.use('/api/requests', require('./routes/requests'));
app.use('/api/chat', require('./routes/chat'));
app.use('/api/ratings', require('./routes/ratings'));
app.use('/api/profile', require('./routes/profile'));
app.use('/api/admin', require('./routes/admin'));

// Unknown API address -> JSON error
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));

// Any unexpected crash -> JSON error (the pages can show it)
app.use((err, req, res, next) => {
  if (err.status === 400) return res.status(400).json({ error: 'Invalid data was sent.' });
  console.error(err);
  res.status(500).json({ error: 'Server error. Look at the terminal for details.' });
});

const PORT = process.env.PORT || 3000;
const server = app.listen(PORT, () => console.log('Khedma is running at http://localhost:' + PORT));

// Friendly message if the port is already used (for example the server is already running)
server.on('error', (error) => {
  if (error.code === 'EADDRINUSE') console.error('Port ' + PORT + ' is already in use. Close the other server first.');
  else console.error(error);
  process.exit(1);
});
