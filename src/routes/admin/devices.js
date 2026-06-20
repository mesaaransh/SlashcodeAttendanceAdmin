/**
 * Admin Devices Routes
 *
 * GET    /api/admin/devices           – List all devices
 * GET    /api/admin/devices/:id       – Get single device
 * PUT    /api/admin/devices/:id       – Update device (activate/deactivate)
 * DELETE /api/admin/devices/:id       – Delete device
 */

const { Router } = require('express');
const mongoose = require('mongoose');
const Device = require('../../db/models/Device');
const adminAuth = require('../../middleware/adminAuth');

const router = Router();

router.use(adminAuth);

const formatDevice = (device) => {
  return {
    id: device._id,
    uuid: device.uuid,
    name: device.name,
    company_id: device.company_id?._id || device.company_id,
    location_id: device.location_id?._id || device.location_id,
    app_version: device.app_version,
    is_active: device.is_active ? 1 : 0,
    paired_at: device.paired_at,
    company_name: device.company_id?.name,
    location_name: device.location_id?.name
  };
};

/** List all devices */
router.get('/', async (req, res) => {
  try {
    const { company_id, is_active } = req.query;
    
    let filter = {};
    if (company_id) {
      filter.company_id = company_id;
    }
    if (is_active !== undefined) {
      filter.is_active = is_active === '1' || is_active === 1 || is_active === 'true';
    }

    const devices = await Device.find(filter)
      .sort({ paired_at: -1 })
      .populate('company_id')
      .populate('location_id')
      .lean();

    return res.json(devices.map(formatDevice));
  } catch (err) {
    console.error('List devices error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/** Get single device */
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Device not found' });
    }

    const device = await Device.findById(req.params.id)
      .populate('company_id')
      .populate('location_id')
      .lean();

    if (!device) {
      return res.status(404).json({ error: 'Device not found' });
    }
    return res.json(formatDevice(device));
  } catch (err) {
    console.error('Get device error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/** Update device (primarily for toggling is_active) */
router.put('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Device not found' });
    }

    const existing = await Device.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Device not found' });
    }

    const { name, is_active } = req.body;
    if (name) existing.name = name.trim();
    if (is_active !== undefined) {
      existing.is_active = is_active === 1 || is_active === '1' || is_active === true || is_active === 'true';
    }

    await existing.save();

    const updated = await Device.findById(req.params.id)
      .populate('company_id')
      .populate('location_id')
      .lean();

    return res.json(formatDevice(updated));
  } catch (err) {
    console.error('Update device error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/** Delete device */
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Device not found' });
    }
    const existing = await Device.findByIdAndDelete(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Device not found' });
    }
    return res.json({ ok: true, message: 'Device deleted' });
  } catch (err) {
    console.error('Delete device error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
