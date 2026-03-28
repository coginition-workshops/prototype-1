const request = require('supertest');
const app = require('../../../backend/server');
const { resetStore } = require('../../../backend/routes/todos');

/**
 * Tests for the resetStore utility function used to reset in-memory state.
 */
describe('resetStore', () => {
  it('should be a function', () => {
    expect(typeof resetStore).toBe('function');
  });

  it('should restore the default two seed todos', async () => {
    // Mutate state first
    await request(app)
      .post('/api/todos')
      .send({ text: 'Extra todo' });
    await request(app).delete('/api/todos/1');

    // Reset
    resetStore();

    const response = await request(app).get('/api/todos');
    expect(response.body).toHaveLength(2);
    expect(response.body[0].id).toBe(1);
    expect(response.body[1].id).toBe(2);
  });

  it('should reset the nextId counter', async () => {
    // Add a couple items to advance the counter
    await request(app)
      .post('/api/todos')
      .send({ text: 'Advance counter 1' });
    await request(app)
      .post('/api/todos')
      .send({ text: 'Advance counter 2' });

    resetStore();

    // After reset, the next id should be 3 again
    const response = await request(app)
      .post('/api/todos')
      .send({ text: 'After reset' });

    expect(response.body.id).toBe(3);
  });

  it('should restore seed data properties exactly', () => {
    resetStore();

    // We can verify by making a GET request
    return request(app)
      .get('/api/todos')
      .then((response) => {
        expect(response.body[0]).toEqual({
          id: 1,
          text: 'Sample todo item',
          completed: false
        });
        expect(response.body[1]).toEqual({
          id: 2,
          text: 'Another task',
          completed: true
        });
      });
  });
});
