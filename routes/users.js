const express = require("express");
const { all, get } = require("../db");
const auth = require("../middleware/auth");

const router = express.Router();

router.get("/users", auth, async (req, res) => {
  try {
    const users = await all(
      "SELECT id, username, created_at FROM users WHERE id != $1 ORDER BY username",
      [req.user.id]
    );

    const followRows = await all(
      "SELECT followee_id FROM follows WHERE follower_id = $1",
      [req.user.id]
    );

    const following = new Set(followRows.map((r) => r.followee_id));

    const result = users.map((u) => ({
      ...u,
      isFollowing: following.has(u.id),
    }));

    res.json(result);
  } catch (err) {
    console.error("/users error:", err);
    res.status(500).json({ error: "internal" });
  }
});


router.get("/users/search", auth, async (req, res) => {
  try {
    let { username } = req.query;
    if (!username)
      return res.status(400).json({ error: "username query required" });

    username = username.trim();

    const users = await all(
      `
      SELECT 
        u.id,
        u.username,
        u.created_at,
        (SELECT COUNT(*) FROM follows f WHERE f.followee_id = u.id) AS followers_count,
        (SELECT COUNT(*) FROM follows f WHERE f.follower_id = u.id) AS following_count
      FROM users u
      WHERE u.username ILIKE $1
      ORDER BY u.username
      `,
      [`%${username}%`]
    );

    const followRows = await all(
      "SELECT followee_id FROM follows WHERE follower_id = $1",
      [req.user.id]
    );

    const following = new Set(followRows.map((r) => r.followee_id));

    const result = await Promise.all(
      users.map(async (u) => {
        const posts = await all(
          "SELECT id, content, image_url, created_at FROM posts WHERE user_id = $1 ORDER BY created_at DESC",
          [u.id]
        );
        return {
          ...u,
          isFollowing: following.has(u.id),
          posts,
        };
      })
    );

    res.json(result);
  } catch (err) {
    console.error("/users/search error:", err);
    res.status(500).json({ error: "internal" });
  }
});

router.get("/users/:id", auth, async (req, res) => {
  try {
    const id = parseInt(req.params.id);

    const user = await get(
      "SELECT id, username, created_at FROM users WHERE id = $1",
      [id]
    );

    if (!user) return res.status(404).json({ error: "User not found" });

    const followersRow = await get(
      "SELECT COUNT(*) AS c FROM follows WHERE followee_id = $1",
      [id]
    );

    const followingRow = await get(
      "SELECT COUNT(*) AS c FROM follows WHERE follower_id = $1",
      [id]
    );

    const posts = await all(
      "SELECT id, content, image_url, created_at FROM posts WHERE user_id = $1 ORDER BY created_at DESC",
      [id]
    );

    const stories = await all(
      `SELECT 
         id,
         user_id AS userid,
         image_url,
         caption,
         created_at,
         expires_at
       FROM stories
       WHERE user_id = $1
         AND expires_at > NOW()
       ORDER BY created_at DESC`,
      [id]
    );

    const followRows = await all(
      "SELECT followee_id FROM follows WHERE follower_id = $1",
      [req.user.id]
    );

    const isFollowing = followRows.some((f) => f.followee_id === id);

    res.json({
      ...user,
      followersCount: Number(followersRow.c),
      followingCount: Number(followingRow.c),
      isFollowing,
      posts,
      stories,
    });

  } catch (err) {
    console.error("/users/:id error:", err);
    res.status(500).json({ error: "internal" });
  }
});

module.exports = router;
