const request = require('supertest');
const app = require('../../app');

async function loginAs(role, identifier, password) {
  const agent = request.agent(app);
  await agent
    .post('/login')
    .type('form')
    .send({ role, identifier, password });
  return agent;
}

module.exports = { loginAs };
