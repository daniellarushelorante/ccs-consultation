const request = require('supertest');
const app = require('../app');
const { loginAs } = require('./helpers/session');

describe('Authentication and route protection', () => {
  it('redirects unauthenticated users from protected routes to /login', async () => {
    for (const path of ['/student/home', '/faculty/dashboard', '/admin/dashboard']) {
      const res = await request(app).get(path);
      expect(res.status).toBe(302);
      expect(res.headers.location).toMatch(/\/login/);
    }
  });

  it('rejects invalid login credentials', async () => {
    const res = await request(app)
      .post('/login')
      .type('form')
      .send({ role: 'student', identifier: 'juan@student.cspc.example.edu', password: 'wrongpassword' });

    expect(res.status).toBe(401);
  });

  it('allows a student to log in and access /student/home', async () => {
    const agent = await loginAs('student', 'juan@student.cspc.example.edu', 'student123');
    const res = await agent.get('/student/home');
    expect(res.status).toBe(200);
  });

  it('allows a faculty member to log in and access /faculty/dashboard', async () => {
    const agent = await loginAs('faculty', 'reyes@cspc.example.edu', 'faculty123');
    const res = await agent.get('/faculty/dashboard');
    expect(res.status).toBe(200);
  });

  it('allows an admin to log in and access /admin/dashboard', async () => {
    const agent = await loginAs('admin', 'admin@cspc.example.edu', 'admin123');
    const res = await agent.get('/admin/dashboard');
    expect(res.status).toBe(200);
  });

  it('blocks a logged-in student from accessing /admin/dashboard', async () => {
    const agent = await loginAs('student', 'juan@student.cspc.example.edu', 'student123');
    const res = await agent.get('/admin/dashboard');
    expect(res.status).toBe(403);
  });
});
