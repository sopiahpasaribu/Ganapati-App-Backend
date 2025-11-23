-- USERS
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- POSTS
CREATE TABLE IF NOT EXISTS posts (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    image_url TEXT,
    created_at TIMESTAMP DEFAULT NOW()
);

-- FOLLOWS
CREATE TABLE IF NOT EXISTS follows (
    follower_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    followee_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    created_at TIMESTAMP DEFAULT NOW(),
    PRIMARY KEY (follower_id, followee_id)
);

-- STORIES
CREATE TABLE IF NOT EXISTS stories (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    image_url TEXT NOT NULL,
    caption TEXT,
    created_at TIMESTAMP DEFAULT NOW(),
    expires_at TIMESTAMP
);

-- Insert default users
INSERT INTO users (username, password_hash)
VALUES 
  ('sopiah12', '$2a$10$CY9HvgQdTxWFwbANc7C3.eE1sUiNKiU6JqsmfDnJQ/tpLaV.bqMPS'),
  ('muttaqin', '$2a$10$CY9HvgQdTxWFwbANc7C3.eE1sUiNKiU6JqsmfDnJQ/tpLaV.bqMPS'),
  ('siegar', '$2a$10$CY9HvgQdTxWFwbANc7C3.eE1sUiNKiU6JqsmfDnJQ/tpLaV.bqMPS'),
  ('pasaribu', '$2a$10$CY9HvgQdTxWFwbANc7C3.eE1sUiNKiU6JqsmfDnJQ/tpLaV.bqMPS');

-- Insert default posts
INSERT INTO posts (user_id, content, image_url)
VALUES
  (1, 'Halo, ini post pertama Sopiah', 'https://images.pexels.com/photos/3355788/pexels-photo-3355788.jpeg'),
  (2, 'Halo, ini post pertama Muttaqin', 'https://images.pexels.com/photos/931018/pexels-photo-931018.jpeg'),
  (3, 'Halo, ini post pertama Siegar', 'https://images.pexels.com/photos/2303781/pexels-photo-2303781.jpeg'),
  (4, 'Halo, ini post pertama Pasaribu', 'https://images.pexels.com/photos/177809/pexels-photo-177809.jpeg');



SELECT * FROM users;

