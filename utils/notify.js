const db = require('../db');

function notify(userId, text, link) {
  db.prepare('INSERT INTO notifications (user_id, text, link) VALUES (?, ?, ?)').run(userId, text, link || null);
}

module.exports = { notify };
