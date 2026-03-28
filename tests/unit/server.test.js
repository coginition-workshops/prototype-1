const request = require('supertest');
const app = require('../../backend/server');
const { withAuth, withAuthAndCsrf } = require('./helpers/auth');

/**
 * Unit tests for server-level configuration: health endpoint, CORS, JSON parsing,
 * and 404 handling for unknown routes.
 */
describe('Health endpoint', () => {
  it('should return 200 with status ok', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  it('should return JSON content type', async () => {
    const response = await request(app).get('/health');

    expect(response.headers['content-type']).toMatch(/application\/json/);
  });
});

describe('CORS configuration', () => {
  it('should respond to OPTIONS preflight request', async () => {
    const response = await request(app)
      .options('/api/todos')
      .set('Origin', 'http://localhost:8080')
      .set('Access-Control-Request-Method', 'POST');

    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-origin']).toBeDefined();
    expect(response.headers['access-control-allow-methods']).toBeDefined();
  });

  it('should allow common HTTP methods in preflight', async () => {
    const response = await request(app)
      .options('/api/todos')
      .set('Origin', 'http://localhost:8080')
      .set('Access-Control-Request-Method', 'DELETE');

    expect(response.headers['access-control-allow-methods']).toMatch(/GET/);
    expect(response.headers['access-control-allow-methods']).toMatch(/POST/);
    expect(response.headers['access-control-allow-methods']).toMatch(/PUT/);
    expect(response.headers['access-control-allow-methods']).toMatch(/DELETE/);
  });
});

describe('JSON body parsing', () => {
  it('should parse JSON request bodies', async () => {
    const response = await withAuthAndCsrf(
      request(app)
        .post('/api/todos')
        .set('Content-Type', 'application/json')
    ).send(JSON.stringify({ text: 'JSON parsed todo' }));

    expect(response.status).toBe(201);
    expect(response.body.text).toBe('JSON parsed todo');
  });

  it('should reject malformed JSON with error response', async () => {
    const response = await request(app)
      .post('/api/todos')
      .set('Content-Type', 'application/json')
      .send('{ invalid json }');

    // Malformed JSON is caught by centralized error handler
    expect(response.status).toBeGreaterThanOrEqual(400);
    expect(response.body).toHaveProperty('error');
  });
});

describe('Unknown routes', () => {
  it('should return 404 for unregistered GET routes', async () => {
    const response = await request(app).get('/api/nonexistent');

    expect(response.status).toBe(404);
  });

  it('should return 404 for root path', async () => {
    const response = await request(app).get('/');

    expect(response.status).toBe(404);
  });
});

describe('Server module export', () => {
  it('should export an express app', () => {
    expect(app).toBeDefined();
    expect(typeof app).toBe('function');
  });

  it('should have the todos router mounted (returns 401 without auth)', async () => {
    const response = await request(app).get('/api/todos');

    expect(response.status).toBe(401);
  });

  it('should return todos when authenticated', async () => {
    const response = await withAuth(request(app).get('/api/todos'));

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
  });
});
