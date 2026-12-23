const request = require('supertest');
const app = require('../app');

describe('Student registration (POST /register)', () => {
  it('registers a new student and redirects to /login', async () => {
    const res = await request(app)
      .post('/register')
      .type('form')
      .send({
        full_name: 'Maria Clara',
        student_id: '2026-9001',
        year_level: '2',
        program: 'BSIT',
        email: 'mariaclara@student.cspc.example.edu',
        password: 'Password123',
      });

    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('/login');
  });

  it('rejects duplicate student_id and email with 400', async () => {
    const res = await request(app)
      .post('/register')
      .type('form')
      .send({
        full_name: 'Juan Duplicate',
        student_id: '2026-0001',
        year_level: '3',
        program: 'BSIT',
        email: 'juan@student.cspc.example.edu',
        password: 'Password123',
      });

    expect(res.status).toBe(400);
    expect(res.text).toContain('already registered');
  });

  it('rejects a weak password with 400', async () => {
    const res = await request(app)
      .post('/register')
      .type('form')
      .send({
        full_name: 'Weak Pass',
        student_id: '2026-9002',
        year_level: '1',
        program: 'BSCS',
        email: 'weakpass@student.cspc.example.edu',
        password: 'short',
      });

    expect(res.status).toBe(400);
    expect(res.text).toContain('8 to 72 characters');
  });
});
