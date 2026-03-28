const express = require('express');
const cors = require('cors');
const todosRouter = require('./routes/todos');

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

app.use('/api/todos', todosRouter);

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

/* istanbul ignore next */
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Backend server running on http://localhost:${PORT}`);
    console.log(`API available at http://localhost:${PORT}/api/todos`);
  });
}

module.exports = app;
