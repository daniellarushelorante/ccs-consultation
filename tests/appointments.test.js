const request = require('supertest');
const app = require('../app');
const db = require('../db');
const dates = require('../utils/dates');
const { loginAs } = require('./helpers/session');

describe('Student appointment booking (/student)', () => {
  const reyes = db.prepare("SELECT id FROM users WHERE user_id = 'FAC-001'").get();

  it('redirects unauthenticated users from /student/appointments to /login', async () => {
    const res = await request(app).get('/student/appointments');
    expect(res.status).toBe(302);
    expect(res.headers.location).toMatch(/\/login/);
  });

  it('returns open slots for a valid faculty member and weekday', async () => {
    const agent = await loginAs('student', 'juan@student.cspc.example.edu', 'student123');
    const res = await agent.get(`/student/api/slots?faculty=${reyes.id}&day=Mon`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('date');
    expect(Array.isArray(res.body.slots)).toBe(true);
    expect(res.body.slots.length).toBeGreaterThan(0);
  });

  it('books an open slot and rejects double-booking the same slot', async () => {
    const agent = await loginAs('student', 'juan@student.cspc.example.edu', 'student123');
    const slotsRes = await agent.get(`/student/api/slots?faculty=${reyes.id}&day=Mon`);
    const { date, slots } = slotsRes.body;
    const slotTime = slots[0].time;

    // First booking succeeds
    const bookRes = await agent
      .post('/student/book')
      .send({ facultyId: reyes.id, date, time: slotTime, topic: 'Capstone check-in' });
    expect(bookRes.status).toBe(200);
    expect(bookRes.body).toEqual({ ok: true });

    // Second booking for the exact same slot is rejected
    const dupRes = await agent
      .post('/student/book')
      .send({ facultyId: reyes.id, date, time: slotTime, topic: 'Duplicate booking' });
    expect(dupRes.status).toBe(409);
  });

  it('rejects booking a past date with 400', async () => {
    const agent = await loginAs('student', 'juan@student.cspc.example.edu', 'student123');
    const pastDate = dates.addDays(dates.today(), -1);

    const res = await agent
      .post('/student/book')
      .send({ facultyId: reyes.id, date: pastDate, time: '13:00', topic: 'Past consultation' });

    expect(res.status).toBe(400);
  });
});
