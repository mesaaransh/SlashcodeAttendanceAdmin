/**
 * Admin Authentication Routes
 *
 * POST /api/admin/auth/login   – Authenticate and receive a JWT
 * GET  /api/admin/auth/me      – Get current admin info
 */

const { Router } = require('express');
const Admin = require('../../db/models/Admin');
const { generateAdminToken } = require('../../utils/token');
const { comparePassword } = require('../../utils/crypto');
const adminAuth = require('../../middleware/adminAuth');

const router = Router();

/**
 * POST /login
 * Body: { username, password }
 */
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password are required' });
    }

    const admin = await Admin.findOne({ username });

    if (!admin) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const valid = await comparePassword(password, admin.passwordHash || admin.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = generateAdminToken(admin._id);

    return res.json({
      token,
      admin: { id: admin._id, username: admin.username },
    });
  } catch (err) {
    console.error('Admin login error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/**
 * GET /me  (requires admin auth)
 */
router.get('/me', adminAuth, (req, res) => {
  return res.json({ admin: req.admin });
});

module.exports = router;
