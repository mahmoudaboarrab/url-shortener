const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

const app = require('../src/app');
const Link = require('../src/models/Link');

let mongod;

// The first run downloads a MongoDB binary, so allow plenty of time
jest.setTimeout(120000);

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  await Link.init(); // make sure the unique index exists
});

afterEach(async () => {
  await Link.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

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

describe('POST /api/links', () => {
  it('creates a link', async () => {
    const res = await request(app)
      .post('/api/links')
      .send({ url: 'https://example.com/some/long/path?x=1' });

    expect(res.status).toBe(201);
    expect(res.body.code).toMatch(/^[A-Za-z0-9_-]{6}$/);
    expect(res.body.url).toBe('https://example.com/some/long/path?x=1');
    expect(res.body.shortUrl).toContain(res.body.code);
    expect(res.body.clicks).toBe(0);
  });

  it('rejects a missing url', async () => {
    const res = await request(app).post('/api/links').send({});
    expect(res.status).toBe(400);
  });

  it('rejects a non-string url', async () => {
    const res = await request(app).post('/api/links').send({ url: 123 });
    expect(res.status).toBe(400);
  });

  it('rejects an invalid url', async () => {
    const res = await request(app).post('/api/links').send({ url: 'not a url' });
    expect(res.status).toBe(400);
  });

  it('rejects dangerous protocols', async () => {
    const res = await request(app)
      .post('/api/links')
      .send({ url: 'javascript:alert(1)' });
    expect(res.status).toBe(400);
  });

  it('rejects malformed JSON', async () => {
    const res = await request(app)
      .post('/api/links')
      .set('Content-Type', 'application/json')
      .send('{"url": ');
    expect(res.status).toBe(400);
  });

  it('accepts a custom alias', async () => {
    const res = await request(app)
      .post('/api/links')
      .send({ url: 'https://example.com', alias: 'my-cv' });

    expect(res.status).toBe(201);
    expect(res.body.code).toBe('my-cv');
  });

  it('returns 409 when the alias is already taken', async () => {
    await request(app).post('/api/links').send({ url: 'https://a.com', alias: 'taken' });
    const res = await request(app)
      .post('/api/links')
      .send({ url: 'https://b.com', alias: 'taken' });

    expect(res.status).toBe(409);
  });

  it('rejects reserved and invalid aliases', async () => {
    const reserved = await request(app)
      .post('/api/links')
      .send({ url: 'https://example.com', alias: 'api' });
    expect(reserved.status).toBe(400);

    const invalid = await request(app)
      .post('/api/links')
      .send({ url: 'https://example.com', alias: 'a b!' });
    expect(invalid.status).toBe(400);
  });
});

describe('GET /:code', () => {
  it('redirects with 302 and counts the visit', async () => {
    const created = await request(app)
      .post('/api/links')
      .send({ url: 'https://example.com/target' });
    const { code } = created.body;

    const res = await request(app).get(`/${code}`);
    expect(res.status).toBe(302);
    expect(res.headers.location).toBe('https://example.com/target');

    await request(app).get(`/${code}`);

    const stats = await request(app).get(`/api/links/${code}/stats`);
    expect(stats.body.clicks).toBe(2);
    expect(stats.body.lastVisitedAt).not.toBeNull();
  });

  it('returns 404 for an unknown code', async () => {
    const res = await request(app).get('/doesnotexist');
    expect(res.status).toBe(404);
  });

  it('returns 404 for things like /favicon.ico', async () => {
    const res = await request(app).get('/favicon.ico');
    expect(res.status).toBe(404);
  });
});

describe('GET /api/links/:code/stats', () => {
  it('returns 404 for an unknown code', async () => {
    const res = await request(app).get('/api/links/nope123/stats');
    expect(res.status).toBe(404);
  });
});

describe('GET /api/links', () => {
  it('lists links with pagination info', async () => {
    for (let i = 0; i < 3; i++) {
      await request(app).post('/api/links').send({ url: `https://example.com/${i}` });
    }

    const res = await request(app).get('/api/links?limit=2&page=1');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
    expect(res.body.limit).toBe(2);
    expect(res.body.data).toHaveLength(2);
  });
});

describe('DELETE /api/links/:code', () => {
  it('deletes a link, then returns 404 for it', async () => {
    const created = await request(app)
      .post('/api/links')
      .send({ url: 'https://example.com' });
    const { code } = created.body;

    const del = await request(app).delete(`/api/links/${code}`);
    expect(del.status).toBe(204);

    const again = await request(app).delete(`/api/links/${code}`);
    expect(again.status).toBe(404);

    const redirect = await request(app).get(`/${code}`);
    expect(redirect.status).toBe(404);
  });
});
