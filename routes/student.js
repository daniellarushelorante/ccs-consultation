const express = require('express');
const db = require('../db');
const d = require('../utils/dates');
const fac = require('../utils/faculty');
const { requireRole } = require('../middleware/auth');
const { studentNav } = require('../utils/nav');
const { PURPOSES } = require('../utils/purposes');
const { notify } = require('../utils/notify');

const router = express.Router();
router.use(requireRole('student'));

router.get('/', (req, res) => res.redirect('/student/home'));

router.get('/home', (req, res) => {
  const me = req.session.user.id;
  const upcoming = db.prepare(`
    SELECT a.appt_date, a.slot_time, u.full_name, p.room FROM appointments a
    JOIN users u ON u.id = a.faculty_id JOIN faculty_profiles p ON p.user_id = a.faculty_id
    WHERE a.student_id = ? AND a.status = 'approved' AND a.appt_date >= ? ORDER BY a.appt_date, a.slot_time LIMIT 1
  `).get(me, d.today());
  const waiting = db.prepare("SELECT COUNT(*) AS c FROM appointments WHERE student_id = ? AND status = 'pending' AND appt_date >= ?").get(me, d.today()).c;
  res.render('student/home', {
    upcoming, waiting,
    title: 'Home', nav: studentNav, active: 'home',
    facultyList: fac.listFaculty(''), search: '', notices: fac.collectNotices(req.session.user.id),
    scripts: ['/js/booking.js'],
  });
});

router.get('/find', (req, res) => {
  const search = String(req.query.q || '').trim().slice(0, 50);
  res.render('student/find', {
    title: 'Find Faculty', nav: studentNav, active: 'find',
    facultyList: fac.listFaculty(search), search, notices: [],
    scripts: ['/js/booking.js'],
  });
});

// Open slots for a faculty member on a weekday (JSON)
router.get('/api/slots', (req, res) => {
  const facultyId = Number(req.query.faculty);
  const day = String(req.query.day || '');
  if (!Number.isInteger(facultyId) || !d.WEEKDAYS.includes(day)) return res.status(400).json({ error: 'Invalid request.' });
  if (!fac.isFaculty(facultyId)) return res.status(404).json({ error: 'Faculty not found.' });

  const r = fac.openSlots(facultyId, day);
  res.json({
    date: r.date,
    dateLabel: d.fmtWithDay(r.date),
    slots: r.slots.map((t) => ({ time: t, label: d.fmtTime(t) })),
  });
});

// Live office status of every professor (polled by the student pages)
router.get('/api/status', (req, res) => {
  res.json(fac.listFaculty('').map((f) => ({ id: f.id, status: f.status, rating: f.rating })));
});

// Create a booking request (JSON)
router.post('/book', (req, res) => {
  const facultyId = Number(req.body.facultyId);
  const date = String(req.body.date || '');
  const time = String(req.body.time || '');
  let topic = String(req.body.topic || '').trim().replace(/\s+/g, ' ');

  if (!Number.isInteger(facultyId) || !fac.isFaculty(facultyId)) return res.status(400).json({ error: 'Choose a valid faculty member.' });
  if (!d.isValidYmd(date)) return res.status(400).json({ error: 'Choose a day.' });
  if (!/^\d{2}:\d{2}$/.test(time)) return res.status(400).json({ error: 'Choose a time.' });
  if (topic.length > 120) return res.status(400).json({ error: 'Topic must be 120 characters or fewer.' });
  if (!topic) topic = 'Consultation';
  const purpose = PURPOSES.includes(req.body.purpose) ? req.body.purpose : 'Other';

  const maxDate = d.addDays(d.today(), 28);
  if (date < d.today() || date > maxDate) return res.status(400).json({ error: 'That date cannot be booked.' });
  if (!fac.slotsForDate(facultyId, date).includes(time)) {
    return res.status(409).json({ error: 'That time slot is no longer available. Please pick another.' });
  }

  const studentId = req.session.user.id;
  const clash = db.prepare("SELECT 1 FROM appointments WHERE student_id = ? AND appt_date = ? AND slot_time = ? AND status IN ('pending','approved')")
    .get(studentId, date, time);
  if (clash) return res.status(409).json({ error: 'You already have a consultation at that time.' });

  try {
    db.prepare("INSERT INTO appointments (student_id, faculty_id, appt_date, slot_time, topic, purpose, status) VALUES (?, ?, ?, ?, ?, ?, 'pending')")
      .run(studentId, facultyId, date, time, topic, purpose);
    notify(facultyId, `${req.session.user.name} asked for ${d.fmtWithDay(date)}, ${d.fmtTime(time)} (${purpose}).`, '/faculty/requests');
  } catch (e) {
    return res.status(409).json({ error: 'That time slot was just taken. Please pick another.' });
  }
  res.json({ ok: true });
});

router.post('/notify/:id', (req, res) => {
  const facultyId = Number(req.params.id);
  if (!Number.isInteger(facultyId) || !fac.isFaculty(facultyId)) return res.status(404).json({ error: 'Faculty not found.' });
  db.prepare('INSERT OR IGNORE INTO notify_requests (student_id, faculty_id) VALUES (?, ?)').run(req.session.user.id, facultyId);
  res.json({ ok: true });
});

router.get('/appointments', (req, res) => {
  const appointments = db.prepare(`
    SELECT a.id, a.faculty_id, a.appt_date, a.slot_time, a.topic, a.purpose, a.status, a.decline_reason, a.rating, a.feedback, u.full_name AS faculty_name, p.subject, p.room
    FROM appointments a
    JOIN users u ON u.id = a.faculty_id
    JOIN faculty_profiles p ON p.user_id = a.faculty_id
    WHERE a.student_id = ?
    ORDER BY a.appt_date DESC, a.slot_time DESC
  `).all(req.session.user.id);

  // One plain-language sentence per booking: what is happening and what to do next.
  appointments.forEach((a) => {
    const prof = d.facultyDisplay(a.faculty_name);
    const reply = fac.replyText(a.faculty_id);
    a.next = {
      pending: `Waiting for ${prof} to reply.${reply ? ` ${reply}.` : ''} You'll get a notification.`,
      approved: `Approved. Be at ${a.room} ${d.relDay(a.appt_date)} at ${d.fmtTime(a.slot_time)}. Add it to your calendar so you don't miss it.`,
      declined: 'Not approved. Go to Home and pick another time.',
      completed: a.rating ? 'Done. Thanks for rating it.' : 'Done. Rate it below to help other students.',
      cancelled: 'You or the administrator cancelled this. Nothing more to do.',
      expired: 'The date passed before the professor replied. Book a new time on Home.',
    }[a.status];
  });

  res.render('student/appointments', {
    title: 'My appointments', nav: studentNav, active: 'appointments', appointments, scripts: [],
  });
});

router.post('/appointments/:id/cancel', (req, res) => {
  const appt = db.prepare("SELECT faculty_id, appt_date, slot_time FROM appointments WHERE id = ? AND student_id = ? AND status IN ('pending','approved')")
    .get(Number(req.params.id), req.session.user.id);
  const result = db.prepare("UPDATE appointments SET status = 'cancelled' WHERE id = ? AND student_id = ? AND status IN ('pending','approved')")
    .run(Number(req.params.id), req.session.user.id);
  if (result.changes && appt) notify(appt.faculty_id, `${req.session.user.name} cancelled ${d.fmtWithDay(appt.appt_date)}, ${d.fmtTime(appt.slot_time)}.`, '/faculty/requests');
  req.session.flash = result.changes
    ? { type: 'success', text: 'Appointment cancelled.' }
    : { type: 'error', text: 'That appointment cannot be cancelled.' };
  res.redirect('/student/appointments');
});

// Rate a finished consultation (1 to 5 stars, optional comment)
router.post('/appointments/:id/rate', (req, res) => {
  const rating = Number(req.body.rating);
  const feedback = String(req.body.feedback || '').trim().replace(/\s+/g, ' ').slice(0, 200);
  const ok = Number.isInteger(rating) && rating >= 1 && rating <= 5;
  const result = ok && db.prepare("UPDATE appointments SET rating = ?, feedback = ? WHERE id = ? AND student_id = ? AND status = 'completed' AND rating IS NULL")
    .run(rating, feedback || null, Number(req.params.id), req.session.user.id);
  req.session.flash = result && result.changes
    ? { type: 'success', text: 'Thanks for the feedback.' }
    : { type: 'error', text: 'Choose 1 to 5 stars for a completed consultation you have not rated yet.' };
  res.redirect('/student/appointments');
});

// Add an approved consultation to Google/Apple/Outlook calendar (.ics)
router.get('/appointments/:id/calendar.ics', (req, res) => {
  const a = db.prepare(`
    SELECT a.id, a.appt_date, a.slot_time, a.topic, u.full_name, p.room
    FROM appointments a JOIN users u ON u.id = a.faculty_id JOIN faculty_profiles p ON p.user_id = a.faculty_id
    WHERE a.id = ? AND a.student_id = ? AND a.status = 'approved'
  `).get(Number(req.params.id), req.session.user.id);
  if (!a) return res.status(404).send('Only approved consultations can be added to a calendar.');

  const stamp = (date, hm) => `${date.replace(/-/g, '')}T${hm.replace(':', '')}00`;
  const esc = (s) => String(s).replace(/([,;\\])/g, '\\$1').replace(/\n/g, '\\n');
  const ics = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//CCS Consultation//EN', 'BEGIN:VEVENT',
    `UID:consultation-${a.id}@ccs-consultation`,
    `DTSTAMP:${stamp(d.today(), d.nowHM())}`,
    `DTSTART;TZID=Asia/Manila:${stamp(a.appt_date, a.slot_time)}`,
    `DTEND;TZID=Asia/Manila:${stamp(a.appt_date, d.addMinutes(a.slot_time, 30))}`,
    `SUMMARY:${esc(`Consultation with ${d.facultyDisplay(a.full_name)}`)}`,
    `LOCATION:${esc(a.room)}`, `DESCRIPTION:${esc(a.topic)}`,
    'BEGIN:VALARM', 'TRIGGER:-PT30M', 'ACTION:DISPLAY', 'DESCRIPTION:Consultation in 30 minutes', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR',
  ].join('\r\n');
  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="consultation-${a.id}.ics"`);
  res.send(ics);
});

module.exports = router;
