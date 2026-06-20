/**
 * Admin Authentication Middleware
 *
 * Verifies the Bearer token is a valid admin JWT,
 * looks up the admin in the database.
 * On success, populates req.admin with the admin record.
 */

const { verifyToken } = require('../utils/token');
const Admin = require('../db/models/Admin');

async function adminAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const token = authHeader.split(' ')[1];
    if (!token || token === 'undefined' || token === 'null') {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const payload = verifyToken(token);

    if (payload.type !== 'admin') {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const admin = await Admin.findById(payload.adminId);

    if (!admin) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    req.admin = {
      id: admin._id,
      username: admin.username,
    };

    next();
  } catch (err) {
    console.error('Admin Auth Error:', err);
    return res.status(401).json({ error: 'Unauthorized' });
  }
}

module.exports = adminAuth;
