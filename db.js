require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.NODE_ENV === "production"
    ? { rejectUnauthorized: false }
    : false
});

function convertPlaceholders(sql) {
  let index = 1;
  return sql.replace(/\?/g, () => `$${index++}`);
}

async function get(sql, params = []) {
  const converted = convertPlaceholders(sql);
  const result = await pool.query(converted, params);
  return result.rows[0] || null;
}

async function all(sql, params = []) {
  const converted = convertPlaceholders(sql);
  const result = await pool.query(converted, params);
  return result.rows || [];
}

async function run(sql, params = []) {
  const converted = convertPlaceholders(sql);
  const result = await pool.query(converted, params);

  return {
    changes: result.rowCount,
    lastInsertRowid: result.rows?.[0]?.id || null
  };
}

async function migrate() {
  console.log("⚡ Running PostgreSQL migration...");

  const passwordHash = bcrypt.hashSync("123456", 10);

  await run(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS posts (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      content TEXT NOT NULL,
      image_url TEXT,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS follows (
      follower_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      followee_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      created_at TIMESTAMP DEFAULT NOW(),
      PRIMARY KEY(follower_id, followee_id)
    )
  `);

  await run(`
    CREATE TABLE IF NOT EXISTS stories (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      image_url TEXT NOT NULL,
      caption TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      expires_at TIMESTAMP
    )
  `);

  await run(`
    INSERT INTO users (username, password_hash, created_at) VALUES
      ('sopiah12', $1, NOW()),
      ('muttaqin', $1, NOW()),
      ('siegar', $1, NOW()),
      ('pasaribu', $1, NOW())
    ON CONFLICT (username) DO NOTHING
  `, [passwordHash]);

  console.log("🎉 Migration selesai. Database siap.");
}

module.exports = {
  pool,
  run,
  get,
  all,
  migrate
};
