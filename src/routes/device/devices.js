/**
 * Device Pairing Route
 *
 * POST /api/v1/devices/pair
 *
 * Accepts a pairing code, registers (or re-authenticates) a device,
 * and returns a long-lived JWT plus device metadata.
 */

const { Router } = require('express');
const PairingCode = require('../../db/models/PairingCode');
const Device = require('../../db/models/Device');
const { generateDeviceToken } = require('../../utils/token');
const { hashToken } = require('../../utils/crypto');
const mongoose = require('mongoose');

const router = Router();

router.post('/pair', async (req, res) => {
  try {
    const { pairing_code, device_uuid, device_name, app_version } = req.body;

    // ── Validate required fields ────────────────────────────────
    if (!pairing_code || !device_uuid || !device_name || !app_version) {
      return res.status(400).json({
        error: 'Missing required fields: pairing_code, device_uuid, device_name, app_version',
      });
    }

    // ── Look up pairing code ────────────────────────────────────
    const code = await PairingCode.findOne({ code: pairing_code, status: 'active' });

    if (!code) {
      return res.status(400).json({ error: 'Invalid or expired pairing code' });
    }

    // Check expiry
    if (code.expires_at && new Date(code.expires_at) < new Date()) {
      return res.status(400).json({ error: 'Invalid or expired pairing code' });
    }

    // ── Check if device already exists ──────────────────────────
    const existingDevice = await Device.findOne({ uuid: device_uuid }).populate('company_id location_id');

    if (existingDevice) {
      const isActive = existingDevice.is_active === true || existingDevice.is_active === 1;
      if (!isActive) {
        return res.status(403).json({ error: 'Device has been deactivated' });
      }

      // Re-authenticate: generate a fresh token
      const companyIdStr = existingDevice.company_id ? (existingDevice.company_id._id || existingDevice.company_id).toString() : null;
      const token = generateDeviceToken(existingDevice._id.toString(), companyIdStr);
      
      existingDevice.token_hash = hashToken(token);
      await existingDevice.save();

      return res.json({
        token,
        device: {
          id: existingDevice._id,
          name: existingDevice.name,
          company_id: existingDevice.company_id ? (existingDevice.company_id._id || existingDevice.company_id) : null,
          company_name: existingDevice.company_id ? existingDevice.company_id.name : null,
          location_id: existingDevice.location_id ? (existingDevice.location_id._id || existingDevice.location_id) : null,
          location_name: existingDevice.location_id ? existingDevice.location_id.name : null,
        },
      });
    }

    // Generate ObjectId and Token beforehand to satisfy schema requirements
    const deviceId = new mongoose.Types.ObjectId();
    const token = generateDeviceToken(deviceId.toString(), code.company_id.toString());

    // ── Register new device ─────────────────────────────────────
    const newDevice = await Device.create({
      _id: deviceId,
      uuid: device_uuid,
      name: device_name,
      company_id: code.company_id,
      location_id: code.location_id,
      app_version: app_version,
      is_active: true,
      token_hash: hashToken(token)
    });

    // Mark pairing code as used
    code.status = 'used';
    code.used_by_device_id = newDevice._id;
    await code.save();

    // Fetch company & location names via populate
    const populatedDevice = await Device.findById(newDevice._id).populate('company_id location_id');

    return res.status(201).json({
      token,
      device: {
        id: populatedDevice._id,
        name: populatedDevice.name,
        company_id: populatedDevice.company_id ? (populatedDevice.company_id._id || populatedDevice.company_id) : null,
        company_name: populatedDevice.company_id ? populatedDevice.company_id.name : null,
        location_id: populatedDevice.location_id ? (populatedDevice.location_id._id || populatedDevice.location_id) : null,
        location_name: populatedDevice.location_id ? populatedDevice.location_id.name : null,
      },
    });
  } catch (err) {
    console.error('Device pairing error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

const { verifyToken } = require('../../utils/token');

router.get('/status', async (req, res) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or invalid token' });
    }

    const token = authHeader.split(' ')[1];
    if (!token || token === 'undefined' || token === 'null') {
      return res.status(401).json({ error: 'Missing token' });
    }
    const payload = verifyToken(token);

    if (payload.type !== 'device') {
      return res.status(401).json({ error: 'Invalid token type' });
    }

    const device = await Device.findById(payload.deviceId);
    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }

    return res.json({
      id: device._id,
      uuid: device.uuid,
      name: device.name,
      is_active: !!device.is_active
    });
  } catch (err) {
    console.error('Device status error:', err);
    return res.status(401).json({ error: 'Unauthorized or expired token' });
  }
});

module.exports = router;
