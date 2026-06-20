/**
 * Health Check Route
 *
 * GET /api/v1/health
 * Returns a simple heartbeat response.
 */

const { Router } = require('express');

const router = Router();

router.get('/', (req, res) => {
  res.json({ ok: true, version: '1.0.0' });
});

module.exports = router;
