const request = require('supertest');
const app = require('../app');
const db = require('../db');
const { loginAs } = require('./helpers/session');

describe('Faculty request management (/faculty)', () => {
  const reyes = db.prepare("SELECT id FROM users WHERE user_id = 'FAC-001'").get();
  const student = db.prepare("SELECT id FROM users WHERE email = 'juan@student.cspc.example.edu'").get();

  async function createPendingBooking(dayOffset, slotTime, topic) {
    const studentAgent = await loginAs('student', 'juan@student.cspc.example.edu', 'student123');
    const slotsRes = await studentAgent.get(`/student/api/slots?faculty=${reyes.id}&day=${dayOffset}`);
    const { date, slots } = slotsRes.body;
    const chosenTime = slotTime || slots[0].time;

    await studentAgent
      .post('/student/book')
      .send({ facultyId: reyes.id, date, time: chosenTime, topic });

    return db.prepare(
      "SELECT id FROM appointments WHERE student_id = ? AND faculty_id = ? AND appt_date = ? AND slot_time = ? AND status = 'pending'"
    ).get(student.id, reyes.id, date, chosenTime);
  }

  it('blocks unauthenticated users and students from /faculty/requests', async () => {
    const anonRes = await request(app).get('/faculty/requests');
    expect(anonRes.status).toBe(302);
    expect(anonRes.headers.location).toMatch(/\/login/);

    const studentAgent = await loginAs('student', 'juan@student.cspc.example.edu', 'student123');
    const studentRes = await studentAgent.get('/faculty/requests');
    expect(studentRes.status).toBe(403);
  });

  it('approves a pending consultation request', async () => {
    const appt = await createPendingBooking('Tue', null, 'Thesis defense prep');
    const facultyAgent = await loginAs('faculty', 'reyes@cspc.example.edu', 'faculty123');

    const res = await facultyAgent
      .post(`/faculty/requests/${appt.id}/approve`)
      .set('Referer', '/faculty/requests');

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/faculty/requests');

    const updated = db.prepare('SELECT status FROM appointments WHERE id = ?').get(appt.id);
    expect(updated.status).toBe('approved');
  });

  it('declines a pending consultation request', async () => {
    const appt = await createPendingBooking('Wed', null, 'Project topic check');
    const facultyAgent = await loginAs('faculty', 'reyes@cspc.example.edu', 'faculty123');

    const res = await facultyAgent
      .post(`/faculty/requests/${appt.id}/decline`);

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/faculty/dashboard');

    const updated = db.prepare('SELECT status FROM appointments WHERE id = ?').get(appt.id);
    expect(updated.status).toBe('declined');
  });

  it('does not change an already-declined request when approved later', async () => {
    const appt = await createPendingBooking('Mon', null, 'Double action test');
    const facultyAgent = await loginAs('faculty', 'reyes@cspc.example.edu', 'faculty123');

    await facultyAgent.post(`/faculty/requests/${appt.id}/decline`);
    await facultyAgent.post(`/faculty/requests/${appt.id}/approve`);

    const updated = db.prepare('SELECT status FROM appointments WHERE id = ?').get(appt.id);
    expect(updated.status).toBe('declined');
  });
});
