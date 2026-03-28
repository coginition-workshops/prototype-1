/**
 * @fileoverview Integration tests for the Todo API.
 * Tests full todo lifecycle, error scenarios, and health check
 * against a real running Express server using Supertest.
 */

const request = require('supertest');
const app = require('../../backend/server');
const { TEST_USER_ID, withAuth, withAuthAndCsrf } = require('../unit/helpers/auth');

let server;

beforeAll((done) => {
  server = app.listen(0, done);
});

afterAll((done) => {
  server.close(done);
});

describe('Health Check', () => {
  it('should return status ok', async () => {
    const response = await request(server).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });
});

describe('Todo API - Full Lifecycle', () => {
  let createdTodoId;

  it('should create a new todo', async () => {
    const response = await withAuthAndCsrf(request(server)
      .post('/api/todos'))
      .send({ text: 'Integration test todo' })
      .set('Content-Type', 'application/json');

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('id');
    expect(response.body.text).toBe('Integration test todo');
    expect(response.body.completed).toBe(false);

    createdTodoId = response.body.id;
  });

  it('should read all todos including the created one', async () => {
    const response = await withAuth(request(server).get('/api/todos'));

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);

    const found = response.body.find((todo) => todo.id === createdTodoId);
    expect(found).toBeDefined();
    expect(found.text).toBe('Integration test todo');
    expect(found.completed).toBe(false);
  });

  it('should toggle todo completion via PUT', async () => {
    const response = await withAuthAndCsrf(request(server).put(`/api/todos/${createdTodoId}`));

    expect(response.status).toBe(200);
    expect(response.body.id).toBe(createdTodoId);
    expect(response.body.completed).toBe(true);
  });

  it('should toggle todo back to incomplete', async () => {
    const response = await withAuthAndCsrf(request(server).put(`/api/todos/${createdTodoId}`));

    expect(response.status).toBe(200);
    expect(response.body.completed).toBe(false);
  });

  it('should delete the todo', async () => {
    const response = await withAuthAndCsrf(request(server).delete(
      `/api/todos/${createdTodoId}`
    ));

    expect(response.status).toBe(204);
  });

  it('should no longer find the deleted todo', async () => {
    const response = await withAuth(request(server).get('/api/todos'));

    const found = response.body.find((todo) => todo.id === createdTodoId);
    expect(found).toBeUndefined();
  });
});

describe('Todo API - Error Scenarios', () => {
  it('should reject a todo with missing text field (validation enforced)', async () => {
    const response = await withAuthAndCsrf(request(server)
      .post('/api/todos'))
      .send({})
      .set('Content-Type', 'application/json');

    // Validation middleware now requires text field
    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error');
  });

  it('should return 404 when updating a non-existent todo', async () => {
    const response = await withAuthAndCsrf(request(server).put('/api/todos/999999'));

    expect(response.status).toBe(404);
    expect(response.body).toHaveProperty('error');
  });

  it('should return 404 when deleting a non-existent todo', async () => {
    const response = await withAuthAndCsrf(request(server).delete('/api/todos/999999'));

    expect(response.status).toBe(404);
    expect(response.body).toHaveProperty('error');
  });

  it('should handle invalid (non-numeric) ID on PUT gracefully', async () => {
    const response = await withAuthAndCsrf(request(server).put('/api/todos/not-a-number'));

    // parseInt('not-a-number') returns NaN, no todo will match
    expect(response.status).toBe(404);
  });

  it('should handle invalid (non-numeric) ID on DELETE gracefully', async () => {
    const response = await withAuthAndCsrf(request(server).delete('/api/todos/not-a-number'));

    expect(response.status).toBe(404);
  });
});

describe('Todo API - Multiple Operations', () => {
  const createdIds = [];

  it('should create multiple todos', async () => {
    const todoTexts = ['First task', 'Second task', 'Third task'];

    for (const text of todoTexts) {
      const response = await withAuthAndCsrf(request(server)
        .post('/api/todos'))
        .send({ text })
        .set('Content-Type', 'application/json');

      expect(response.status).toBe(201);
      createdIds.push(response.body.id);
    }

    expect(createdIds).toHaveLength(3);
  });

  it('should list all created todos', async () => {
    const response = await withAuth(request(server).get('/api/todos'));

    expect(response.status).toBe(200);

    for (const todoId of createdIds) {
      const found = response.body.find((todo) => todo.id === todoId);
      expect(found).toBeDefined();
    }
  });

  it('should delete all created todos', async () => {
    for (const todoId of createdIds) {
      const response = await withAuthAndCsrf(request(server).delete(`/api/todos/${todoId}`));
      expect(response.status).toBe(204);
    }
  });
});
