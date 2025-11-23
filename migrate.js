require('dotenv').config();
const db = require('./db');
const bcrypt = require('bcryptjs');

async function migrate() {
  console.log("⚡ Running PostgreSQL migration...");

  await db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);

  await db.run(`
    CREATE TABLE IF NOT EXISTS posts (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      image_url TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);

  await db.run(`
    CREATE TABLE IF NOT EXISTS follows (
      follower_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      followee_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMP DEFAULT NOW(),
      PRIMARY KEY(follower_id, followee_id)
    )
  `);

  await db.run(`
    CREATE TABLE IF NOT EXISTS stories (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      image_url TEXT NOT NULL,
      caption TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      expires_at TIMESTAMP
    )
  `);

  console.log("📌 Inserting default users if not exists...");
  const passwordHash = bcrypt.hashSync("123456", 10);

  const defaultUsers = ['sopiah12', 'muttaqin', 'siegar', 'pasaribu'];
  for (let username of defaultUsers) {
    await db.run(`
      INSERT INTO users (username, password_hash)
      VALUES ($1, $2)
      ON CONFLICT (username) DO NOTHING
    `, [username, passwordHash]);
  }
  console.log("👤 Default users inserted if missing");

  console.log("📝 Inserting default posts if not exists...");
  const defaultPosts = [
    { user: 'sopiah12', content: 'Halo, ini post pertama Sopiah', image: 'https://images.pexels.com/photos/3355788/pexels-photo-3355788.jpeg' },
    { user: 'muttaqin', content: 'Halo, ini post pertama Muttaqin', image: 'https://images.pexels.com/photos/931018/pexels-photo-931018.jpeg' },
    { user: 'siegar', content: 'Halo, ini post pertama Siegar', image: 'https://images.pexels.com/photos/2303781/pexels-photo-2303781.jpeg' },
    { user: 'pasaribu', content: 'Halo, ini post pertama Pasaribu', image: 'https://images.pexels.com/photos/177809/pexels-photo-177809.jpeg' }
  ];

  for (let post of defaultPosts) {
    const userRow = await db.get(`SELECT id FROM users WHERE username = $1`, [post.user]);
    if (!userRow) continue;

    const existingPost = await db.get(
      `SELECT id FROM posts WHERE user_id = $1 AND content = $2`,
      [userRow.id, post.content]
    );
    if (!existingPost) {
      await db.run(
        `INSERT INTO posts (user_id, content, image_url) VALUES ($1, $2, $3)`,
        [userRow.id, post.content, post.image]
      );
    }
  }
  console.log("📝 Default posts inserted if missing");

  console.log("🎉 Migration complete!");
  await db.pool.end();
}

migrate().catch(err => {
  console.error("❌ Migration error:", err);
  db.pool.end();
});
