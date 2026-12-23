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

router.get('/', (req, res) => {
  const me = req.session.user;
  res.render('help', { title: 'How it works', nav: navs[me.role] || [], active: '', role: me.role, scripts: [] });
});

router.post('/dismiss', (req, res) => {
  db.prepare('UPDATE users SET tour_done = 1 WHERE id = ?').run(req.session.user.id);
  const back = req.get('referer');
  res.redirect(back && back.startsWith(`${req.protocol}://${req.get('host')}/`) ? back : homeFor(req.session.user));
});

module.exports = router;
