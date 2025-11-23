require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');

const db = require('./db');

const authRoutes = require('./routes/auth');
const postRoutes = require('./routes/posts');
const followRoutes = require('./routes/follows');
const userRoutes = require('./routes/users');
const meRoutes = require('./routes/me');
const storyRoutes = require('./routes/stories');

const PORT = process.env.PORT || 4000;

const app = express();
app.use(cors());
app.use(bodyParser.json());

app.use('/api', authRoutes);
app.use('/api', postRoutes);
app.use('/api', followRoutes);
app.use('/api', userRoutes);
app.use('/api', meRoutes);
app.use('/api', storyRoutes);

app.get('/', (req, res) => {
  res.send({ ok: true });
});

db.ensureMigrations = async () => {
  await db.migrate();
};

async function startServer() {
  try {
    console.log('Ensuring migrations...');
    await db.ensureMigrations();
    console.log('Migrations completed successfully');

    app.listen(PORT, () => {
      console.log('Server listening on', PORT);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
