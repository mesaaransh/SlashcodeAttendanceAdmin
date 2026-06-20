/**
 * Device Authentication Middleware
 *
 * Verifies the Bearer token is a valid device JWT,
 * looks up the device in the database, and checks it is active.
 * On success, populates req.device with the device record.
 */

const { verifyToken } = require('../utils/token');
const Device = require('../db/models/Device');

async function deviceAuth(req, res, next) {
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

    if (payload.type !== 'device') {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const device = await Device.findById(payload.deviceId);

    if (!device) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!device.is_active) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    req.device = {
      id: device._id,
      uuid: device.uuid,
      name: device.name,
      company_id: device.company_id,
      location_id: device.location_id,
    };

    next();
  } catch (err) {
    console.error('Device Auth Error:', err);
    return res.status(401).json({ error: 'Unauthorized' });
  }
}

module.exports = deviceAuth;
