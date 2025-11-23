const express = require('express');
const { run, get, all } = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

router.post('/posts', auth, async (req, res) => {
  try {
    const userId = req.user.id;
    const { content, image_url } = req.body;

    if (!content && !image_url)
      return res.status(400).json({ error: 'content or image required' });

    if (content && content.length > 200)
      return res.status(422).json({ error: 'content too long (max 200 characters)' });

    const row = await get(
      `INSERT INTO posts (user_id, content, image_url, created_at)
       VALUES ($1, $2, $3, NOW())
       RETURNING id`,
      [userId, content || '', image_url || null]
    );

    const post = await get(
      `SELECT p.id,
              p.user_id AS userid,
              u.username,
              p.content,
              p.image_url,
              p.created_at AS createdat
       FROM posts p
       JOIN users u ON u.id = p.user_id
       WHERE p.id = $1`,
      [row.id]
    );

    res.status(201).json(post);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

router.get('/feed', auth, async (req, res) => {
  try {
    const page = parseInt(req.query.page || '1');
    const limit = parseInt(req.query.limit || '10');
    const offset = (page - 1) * limit;

    const posts = await all(
      `SELECT p.id,
              p.user_id AS userid,
              u.username,
              p.content,
              p.image_url,
              p.created_at AS createdat
       FROM posts p
       JOIN users u ON u.id = p.user_id
       WHERE p.user_id = $1
         OR p.user_id IN (SELECT followee_id FROM follows WHERE follower_id = $1)
       ORDER BY p.created_at DESC
       LIMIT $2 OFFSET $3`,
      [req.user.id, limit, offset]
    );

    res.json({ page, posts });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

router.put('/posts/:id', auth, async (req, res) => {
  try {
    const postId = parseInt(req.params.id);
    const { content, image_url } = req.body;

    const post = await get('SELECT * FROM posts WHERE id = $1', [postId]);
    if (!post) return res.status(404).json({ error: 'post not found' });
    if (post.user_id !== req.user.id)
      return res.status(403).json({ error: 'forbidden' });

    if (content && content.length > 200)
      return res.status(422).json({ error: 'content too long (max 200 characters)' });

    await run(
      `UPDATE posts
       SET content = $1,
           image_url = $2
       WHERE id = $3`,
      [content || '', image_url || null, postId]
    );

    const updated = await get(
      `SELECT id, user_id AS userid, content, image_url, created_at AS createdat
       FROM posts
       WHERE id = $1`,
      [postId]
    );

    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

router.delete('/posts/:id', auth, async (req, res) => {
  try {
    const postId = parseInt(req.params.id);

    const post = await get('SELECT * FROM posts WHERE id = $1', [postId]);
    if (!post) return res.status(404).json({ error: 'post not found' });
    if (post.user_id !== req.user.id)
      return res.status(403).json({ error: 'forbidden' });

    await run('DELETE FROM posts WHERE id = $1', [postId]);

    res.json({ success: true, message: 'post deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

module.exports = router;
