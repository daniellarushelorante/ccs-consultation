const request = require('supertest');
const app = require('../../app');

async function loginAs(email, password) {
  const agent = request.agent(app);
  await agent
    .post('/login')
    .type('form')
    .send({ email, password });
  return agent;
}

module.exports = { loginAs };
