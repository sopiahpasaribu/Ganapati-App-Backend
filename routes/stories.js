const express = require('express');
const { run, all } = require('../db');
const auth = require('../middleware/auth');

const router = express.Router();

router.post('/stories', auth, (req, res) => {
  try {
    const { image_url, caption } = req.body;
    if (!image_url) return res.status(400).json({ error: 'image_url required' });

    run(
      `INSERT INTO stories (user_id, image_url, caption, created_at, expires_at)
       VALUES ($1, $2, $3, NOW(), NOW() + INTERVAL '24 HOURS')`,
      [req.user.id, image_url, caption || null]
    );

    res.status(201).json({ message: 'Story created successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

router.get('/stories', auth, (req, res) => {
  try {
    const stories = all(
      `SELECT s.id, s.image_url, s.caption, s.created_at, u.username
       FROM stories s
       JOIN users u ON s.user_id = u.id
       WHERE s.expires_at > NOW()
       ORDER BY s.created_at DESC`
    );

    res.json(stories);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

router.put('/stories/:id', auth, (req, res) => {
  try {
    const { id } = req.params;
    const { caption } = req.body;

    const story = all(`SELECT user_id FROM stories WHERE id = $1`, [id]);

    if (!story || story.length === 0) {
      return res.status(404).json({ error: 'Story not found' });
    }

    if (story[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    run(`UPDATE stories SET caption = $1 WHERE id = $2`, [caption || null, id]);

    res.json({ message: 'Story updated successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

router.delete('/stories/:id', auth, (req, res) => {
  try {
    const { id } = req.params;

    const story = all(`SELECT user_id FROM stories WHERE id = $1`, [id]);

    if (!story || story.length === 0) {
      return res.status(404).json({ error: 'Story not found' });
    }

    if (story[0].user_id !== req.user.id) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    run(`DELETE FROM stories WHERE id = $1`, [id]);

    res.json({ message: 'Story deleted successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal' });
  }
});

router.post('/stories/users', auth, async (req, res) => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.json([]); 
    }

    const stories = await all(
      `
      SELECT 
        s.id,
        s.user_id AS userid,
        u.username,
        s.image_url,
        s.caption,
        s.created_at,
        s.expires_at
      FROM stories s
      JOIN users u ON u.id = s.user_id
      WHERE s.user_id = ANY($1)
        AND s.expires_at > NOW()
      ORDER BY s.created_at DESC
      `,
      [ids]
    );

    res.json(stories);
  } catch (err) {
    console.error('/stories/users error:', err);
    res.status(500).json({ error: 'internal' });
  }
});

router.put('/stories/users', auth, async (req, res) => {
  try {
    const { updates } = req.body; 

    if (!Array.isArray(updates) || updates.length === 0) {
      return res.status(400).json({ error: 'No updates provided' });
    }

    const results = [];

    for (const u of updates) {
      const story = await all(`SELECT user_id FROM stories WHERE id = $1`, [u.id]);

      if (!story || story.length === 0) {
        results.push({ id: u.id, status: 'not found' });
        continue;
      }

      if (story[0].user_id !== req.user.id) {
        results.push({ id: u.id, status: 'unauthorized' });
        continue;
      }

      await run(`UPDATE stories SET caption = $1 WHERE id = $2`, [u.caption || null, u.id]);
      results.push({ id: u.id, status: 'updated' });
    }

    res.json({ results });
  } catch (err) {
    console.error('/stories/users PUT error:', err);
    res.status(500).json({ error: 'internal' });
  }
});

router.delete('/stories/users', auth, async (req, res) => {
  try {
    const { ids } = req.body; 

    if (!Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ error: 'No IDs provided' });
    }

    const results = [];

    for (const id of ids) {
      const story = await all(`SELECT user_id FROM stories WHERE id = $1`, [id]);

      if (!story || story.length === 0) {
        results.push({ id, status: 'not found' });
        continue;
      }

      if (story[0].user_id !== req.user.id) {
        results.push({ id, status: 'unauthorized' });
        continue;
      }

      await run(`DELETE FROM stories WHERE id = $1`, [id]);
      results.push({ id, status: 'deleted' });
    }

    res.json({ results });
  } catch (err) {
    console.error('/stories/users DELETE error:', err);
    res.status(500).json({ error: 'internal' });
  }
});

module.exports = router;
