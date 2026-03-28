const request = require('supertest');
const app = require('../../../backend/server');
const { resetStore } = require('../../../backend/routes/todos');
const { TEST_USER_ID, withAuth, withAuthAndCsrf } = require('../helpers/auth');

/**
 * Tests for the resetStore utility function used to reset in-memory state.
 */
describe('resetStore', () => {
  it('should be a function', () => {
    expect(typeof resetStore).toBe('function');
  });

  it('should restore the default two seed todos', async () => {
    // Mutate state first
    await withAuthAndCsrf(
      request(app).post('/api/todos')
    ).send({ text: 'Extra todo' });
    await withAuthAndCsrf(request(app).delete('/api/todos/1'));

    // Reset
    resetStore(TEST_USER_ID);

    const response = await withAuth(request(app).get('/api/todos'));
    expect(response.body).toHaveLength(2);
    expect(response.body[0].id).toBe(1);
    expect(response.body[1].id).toBe(2);
  });

  it('should reset the nextId counter', async () => {
    resetStore(TEST_USER_ID);

    // Add a couple items to advance the counter
    await withAuthAndCsrf(
      request(app).post('/api/todos')
    ).send({ text: 'Advance counter 1' });
    await withAuthAndCsrf(
      request(app).post('/api/todos')
    ).send({ text: 'Advance counter 2' });

    resetStore(TEST_USER_ID);

    // After reset, the next id should be 3 again
    const response = await withAuthAndCsrf(
      request(app).post('/api/todos')
    ).send({ text: 'After reset' });

    expect(response.body.id).toBe(3);
  });

  it('should restore seed data properties exactly', async () => {
    resetStore(TEST_USER_ID);

    const response = await withAuth(request(app).get('/api/todos'));

    expect(response.body[0].id).toBe(1);
    expect(response.body[0].text).toBe('Sample todo item');
    expect(response.body[0].completed).toBe(false);
    expect(response.body[1].id).toBe(2);
    expect(response.body[1].text).toBe('Another task');
    expect(response.body[1].completed).toBe(true);
  });
});
