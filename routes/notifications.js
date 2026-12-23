const express = require('express');
const db = require('../db');
const { homeFor } = require('../middleware/auth');
const { studentNav, facultyNav, adminNav } = require('../utils/nav');

const router = express.Router();
const navs = { student: studentNav, faculty: facultyNav, admin: adminNav };

router.use((req, res, next) => {
  if (req.session.user) return next();
  req.session.flash = { type: 'error', text: 'Please log in to continue.' };
  res.redirect('/login');
});

// Opening the page marks everything as read, but still shows which items were new.
router.get('/', (req, res) => {
  const me = req.session.user;
  const items = db.prepare('SELECT id, text, link, read, created_at FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 50').all(me.id);
  db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ? AND read = 0').run(me.id);
  res.render('notifications', { title: 'Notifications', nav: navs[me.role] || [], active: '', items, home: homeFor(me), scripts: [] });
});

router.post('/clear', (req, res) => {
  db.prepare('DELETE FROM notifications WHERE user_id = ?').run(req.session.user.id);
  res.redirect('/notifications');
});

module.exports = router;
