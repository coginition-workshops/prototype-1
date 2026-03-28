const request = require('supertest');
const app = require('../../../backend/server');
const { resetStore } = require('../../../backend/routes/todos');

/**
 * Unit tests for the /api/todos CRUD routes.
 * Uses supertest for HTTP-level testing with mocked in-memory storage.
 */
describe('GET /api/todos', () => {
  beforeEach(() => {
    resetStore();
  });

  it('should return all todos with status 200', async () => {
    const response = await request(app).get('/api/todos');

    expect(response.status).toBe(200);
    expect(Array.isArray(response.body)).toBe(true);
    expect(response.body).toHaveLength(2);
  });

  it('should return todos with correct shape', async () => {
    const response = await request(app).get('/api/todos');
    const todo = response.body[0];

    expect(todo).toHaveProperty('id');
    expect(todo).toHaveProperty('text');
    expect(todo).toHaveProperty('completed');
    expect(typeof todo.id).toBe('number');
    expect(typeof todo.text).toBe('string');
    expect(typeof todo.completed).toBe('boolean');
  });

  it('should return the default seed data', async () => {
    const response = await request(app).get('/api/todos');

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

describe('POST /api/todos', () => {
  beforeEach(() => {
    resetStore();
  });

  it('should create a new todo and return 201', async () => {
    const response = await request(app)
      .post('/api/todos')
      .send({ text: 'New test todo' });

    expect(response.status).toBe(201);
    expect(response.body).toHaveProperty('id', 3);
    expect(response.body).toHaveProperty('text', 'New test todo');
    expect(response.body).toHaveProperty('completed', false);
  });

  it('should persist the created todo in the list', async () => {
    await request(app)
      .post('/api/todos')
      .send({ text: 'Persistent todo' });

    const listResponse = await request(app).get('/api/todos');

    expect(listResponse.body).toHaveLength(3);
    expect(listResponse.body[2].text).toBe('Persistent todo');
  });

  it('should auto-increment the id for each new todo', async () => {
    const first = await request(app)
      .post('/api/todos')
      .send({ text: 'First' });

    const second = await request(app)
      .post('/api/todos')
      .send({ text: 'Second' });

    expect(second.body.id).toBe(first.body.id + 1);
  });

  it('should set completed to false by default', async () => {
    const response = await request(app)
      .post('/api/todos')
      .send({ text: 'Not completed' });

    expect(response.body.completed).toBe(false);
  });

  it('should handle missing text field gracefully', async () => {
    const response = await request(app)
      .post('/api/todos')
      .send({});

    // The prototype does not validate — it accepts undefined text
    expect(response.status).toBe(201);
    expect(response.body.text).toBeUndefined();
  });

  it('should handle empty body gracefully', async () => {
    const response = await request(app)
      .post('/api/todos')
      .send();

    expect(response.status).toBe(201);
  });
});

describe('PUT /api/todos/:id', () => {
  beforeEach(() => {
    resetStore();
  });

  it('should toggle completed status of an existing todo', async () => {
    // Todo 1 starts as completed: false
    const response = await request(app).put('/api/todos/1');

    expect(response.status).toBe(200);
    expect(response.body.id).toBe(1);
    expect(response.body.completed).toBe(true);
  });

  it('should toggle completed back to false on second call', async () => {
    await request(app).put('/api/todos/1');
    const response = await request(app).put('/api/todos/1');

    expect(response.status).toBe(200);
    expect(response.body.completed).toBe(false);
  });

  it('should return 404 for non-existent todo', async () => {
    const response = await request(app).put('/api/todos/999');

    expect(response.status).toBe(404);
    expect(response.body).toHaveProperty('error', 'Todo not found');
  });

  it('should handle non-numeric id parameter', async () => {
    const response = await request(app).put('/api/todos/abc');

    // parseInt('abc') returns NaN, which won't match any id
    expect(response.status).toBe(404);
    expect(response.body).toHaveProperty('error', 'Todo not found');
  });

  it('should return the updated todo object', async () => {
    const response = await request(app).put('/api/todos/2');

    // Todo 2 starts as completed: true, should toggle to false
    expect(response.body).toEqual({
      id: 2,
      text: 'Another task',
      completed: false
    });
  });
});

describe('DELETE /api/todos/:id', () => {
  beforeEach(() => {
    resetStore();
  });

  it('should delete an existing todo and return 204', async () => {
    const response = await request(app).delete('/api/todos/1');

    expect(response.status).toBe(204);
    expect(response.text).toBe('');
  });

  it('should remove the todo from the list', async () => {
    await request(app).delete('/api/todos/1');
    const listResponse = await request(app).get('/api/todos');

    expect(listResponse.body).toHaveLength(1);
    expect(listResponse.body[0].id).toBe(2);
  });

  it('should return 404 for non-existent todo', async () => {
    const response = await request(app).delete('/api/todos/999');

    expect(response.status).toBe(404);
    expect(response.body).toHaveProperty('error', 'Todo not found');
  });

  it('should handle non-numeric id parameter', async () => {
    const response = await request(app).delete('/api/todos/abc');

    expect(response.status).toBe(404);
    expect(response.body).toHaveProperty('error', 'Todo not found');
  });

  it('should not affect other todos when deleting one', async () => {
    await request(app).delete('/api/todos/1');
    const listResponse = await request(app).get('/api/todos');

    expect(listResponse.body).toHaveLength(1);
    expect(listResponse.body[0]).toEqual({
      id: 2,
      text: 'Another task',
      completed: true
    });
  });

  it('should return 404 when deleting the same todo twice', async () => {
    await request(app).delete('/api/todos/1');
    const response = await request(app).delete('/api/todos/1');

    expect(response.status).toBe(404);
  });
});
