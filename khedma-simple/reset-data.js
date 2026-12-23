/* reset-data.js - puts the sample data back (deletes all changes).
   Stop the server first, then run: npm run reset */
const fs = require('fs');
fs.copyFileSync('data/sample-data.json', 'data/data.json');
console.log('Data reset to the sample data.');
