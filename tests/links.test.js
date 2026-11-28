const request = require('supertest');
const app = require('../src/app');

describe('Basic app', () => {
  it('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('unknown API route returns 404 JSON', async () => {
    const res = await request(app).get('/api/nothing/here');
    expect(res.status).toBe(404);
    expect(res.body).toHaveProperty('error');
  });
});

// TODO: add tests
// - POST /api/links creates a link (201)
// - POST /api/links with invalid url returns 400
// - GET /:code redirects (302) to the original url
// - GET /:code with unknown code returns 404
// - GET /api/links/:code/stats returns clicks
