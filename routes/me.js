const express = require('express');
const { get, all } = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

router.get('/me', auth, async (req, res) => {
  try {
    const user = await get(
      'SELECT id, username, created_at FROM users WHERE id = ?',
      [req.user.id]
    );
    if (!user) return res.status(404).json({ error: 'user not found' });

    const followersRow = await get(
      'SELECT COUNT(*) AS c FROM follows WHERE followee_id = ?',
      [req.user.id]
    );
    const followingRow = await get(
      'SELECT COUNT(*) AS c FROM follows WHERE follower_id = ?',
      [req.user.id]
    );

    const followersCount = Number(followersRow.c);
    const followingCount = Number(followingRow.c);

    res.json({ ...user, followersCount, followingCount });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});


router.get('/me/posts', auth, async (req, res) => {
  try {
    const posts = await all(
      `SELECT 
         id, 
         user_id AS userid, 
         content, 
         image_url, 
         created_at AS createdat 
       FROM posts 
       WHERE user_id = ? 
       ORDER BY created_at DESC`,
      [req.user.id]
    );
    res.json(posts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});


router.get('/me/stories', auth, async (req, res) => {
  try {
    const stories = await all(
      `SELECT 
         id, 
         user_id AS userid, 
         image_url, 
         caption, 
         created_at AS createdat, 
         expires_at 
       FROM stories 
       WHERE user_id = ? 
         AND expires_at > NOW() 
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    res.json(stories);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});


router.get('/me/followers', auth, async (req, res) => {
  try {
    const followers = await all(
      `SELECT u.id, u.username
         FROM follows f
         JOIN users u ON f.follower_id = u.id
         WHERE f.followee_id = ?`,
      [req.user.id]
    );
    res.json(followers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});


router.get('/me/following', auth, async (req, res) => {
  try {
    const following = await all(
      `SELECT u.id, u.username
         FROM follows f
         JOIN users u ON f.followee_id = u.id
         WHERE f.follower_id = ?`,
      [req.user.id]
    );
    res.json(following);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

router.get('/me/stories-feed', auth, async (req, res) => {
  try {
    const following = await all(
      `SELECT followee_id FROM follows WHERE follower_id = ?`,
      [req.user.id]
    );

    const followingIds = following.map(f => f.followee_id);
    followingIds.push(req.user.id);

    if (followingIds.length === 0) return res.json([]);

    const stories = await all(
      `SELECT 
         s.id, 
         s.user_id AS userid, 
         u.username, 
         s.image_url, 
         s.caption, 
         s.created_at AS createdat, 
         s.expires_at 
       FROM stories s
       JOIN users u ON u.id = s.user_id
       WHERE s.user_id IN (${followingIds.map(() => '?').join(',')})
         AND s.expires_at > NOW()
       ORDER BY s.created_at DESC`,
      followingIds
    );

    res.json(stories);
  } catch (err) {
    console.error('/me/stories-feed error:', err);
    res.status(500).json({ error: 'internal' });
  }
});



module.exports = router;
