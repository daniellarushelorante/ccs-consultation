const fs = require('fs');
const path = require('path');

module.exports = function () {
  const dbPath = path.resolve(process.env.DB_PATH || './data/test.db');
  for (const suffix of ['', '-wal', '-shm']) {
    if (fs.existsSync(dbPath + suffix)) {
      fs.unlinkSync(dbPath + suffix);
    }
  }
  // Requiring db.js creates the schema, runs seed(), and calls ensureAdmin()
  require('../../db');
};
