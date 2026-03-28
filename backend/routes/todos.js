const express = require('express');
const router = express.Router();

let todos = [
  { id: 1, text: 'Sample todo item', completed: false },
  { id: 2, text: 'Another task', completed: true }
];

let nextId = 3;

router.get('/', (req, res) => {
  res.json(todos);
});

router.post('/', (req, res) => {
  const newTodo = {
    id: nextId++,
    text: req.body.text,
    completed: false
  };
  todos.push(newTodo);
  res.status(201).json(newTodo);
});

router.put('/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const todo = todos.find(t => t.id === id);
  
  if (todo) {
    todo.completed = !todo.completed;
    res.json(todo);
  } else {
    res.status(404).json({ error: 'Todo not found' });
  }
});

router.delete('/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const index = todos.findIndex(t => t.id === id);
  
  if (index !== -1) {
    todos.splice(index, 1);
    res.status(204).send();
  } else {
    res.status(404).json({ error: 'Todo not found' });
  }
});

/**
 * Reset in-memory store to default state (for testing).
 */
function resetStore() {
  todos.length = 0;
  todos.push(
    { id: 1, text: 'Sample todo item', completed: false },
    { id: 2, text: 'Another task', completed: true }
  );
  nextId = 3;
}

module.exports = router;
module.exports.resetStore = resetStore;
