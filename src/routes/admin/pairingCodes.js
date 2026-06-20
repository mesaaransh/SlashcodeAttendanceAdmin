/**
 * Admin Pairing Codes Routes
 *
 * GET    /api/admin/pairing-codes           – List all codes
 * POST   /api/admin/pairing-codes           – Generate new code
 * DELETE /api/admin/pairing-codes/:id       – Revoke a code
 */

const { Router } = require('express');
const mongoose = require('mongoose');
const PairingCode = require('../../db/models/PairingCode');
const Company = require('../../db/models/Company');
const Location = require('../../db/models/Location');
const adminAuth = require('../../middleware/adminAuth');
const { generatePairingCode } = require('../../utils/crypto');

const router = Router();

router.use(adminAuth);

const formatPairingCode = (pc) => {
  return {
    id: pc._id,
    code: pc.code,
    company_id: pc.company_id?._id || pc.company_id,
    location_id: pc.location_id?._id || pc.location_id,
    status: pc.status,
    expires_at: pc.expires_at,
    created_at: pc.createdAt,
    used_at: pc.usedAt,
    company_name: pc.company_id?.name,
    location_name: pc.location_id?.name
  };
};

/** List all pairing codes */
router.get('/', async (req, res) => {
  try {
    const { company_id, status } = req.query;
    let filter = {};

    if (company_id) filter.company_id = company_id;
    if (status) filter.status = status;

    const codes = await PairingCode.find(filter)
      .populate('company_id')
      .populate('location_id')
      .sort({ createdAt: -1 })
      .lean();

    return res.json(codes.map(formatPairingCode));
  } catch (err) {
    console.error('List pairing codes error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/** Generate a new pairing code */
router.post('/', async (req, res) => {
  console.log(`[POST /api/admin/pairing-codes] Request received from admin: ${req.admin ? req.admin.username : 'Unknown'}`);

  res.on('finish', () => {
    console.log(`[POST /api/admin/pairing-codes] Response sent with status: ${res.statusCode}`);
  });

  try {
    const { company_id, location_id, expires_at } = req.body;

    if (!company_id || !location_id) {
      const msg = 'company_id and location_id are required';
      console.warn(`[POST /api/admin/pairing-codes] 400 Bad Request: ${msg}`);
      return res.status(400).json({ error: msg });
    }

    if (!mongoose.Types.ObjectId.isValid(company_id)) {
      const msg = `Invalid company_id format: '${company_id}'. Must be a 24-character hex string.`;
      console.warn(`[POST /api/admin/pairing-codes] 400 Bad Request: ${msg}`);
      return res.status(400).json({ error: msg });
    }

    if (!mongoose.Types.ObjectId.isValid(location_id)) {
      const msg = `Invalid location_id format: '${location_id}'. Must be a 24-character hex string.`;
      console.warn(`[POST /api/admin/pairing-codes] 400 Bad Request: ${msg}`);
      return res.status(400).json({ error: msg });
    }

    const company = await Company.findById(company_id);
    if (!company) {
      const msg = `Company not found with the provided company_id: '${company_id}'`;
      console.warn(`[POST /api/admin/pairing-codes] 400 Bad Request: ${msg}`);
      return res.status(400).json({ error: msg });
    }

    const location = await Location.findById(location_id);
    if (!location) {
      const msg = `Location not found with the provided location_id: '${location_id}'`;
      console.warn(`[POST /api/admin/pairing-codes] 400 Bad Request: ${msg}`);
      return res.status(400).json({ error: msg });
    }
    
    if (location.company_id.toString() !== company_id.toString()) {
      const msg = `Location (company_id: ${location.company_id}) does not belong to the specified company (${company_id})`;
      console.warn(`[POST /api/admin/pairing-codes] 400 Bad Request: ${msg}`);
      return res.status(400).json({ error: msg });
    }

    let code;
    let attempts = 0;
    do {
      code = generatePairingCode();
      attempts++;
      const existing = await PairingCode.findOne({ code });
      if (!existing) break;
    } while (attempts < 10);

    if (attempts >= 10) {
      return res.status(500).json({ error: 'Failed to generate a unique pairing code' });
    }

    const pc = await PairingCode.create({
      code,
      company_id: company_id,
      location_id: location_id,
      expires_at: expires_at || new Date('2099-12-31T23:59:59Z'),
      status: 'active'
    });

    const populatedPc = await PairingCode.findById(pc._id)
      .populate('company_id')
      .populate('location_id')
      .lean();

    return res.status(201).json(formatPairingCode(populatedPc));
  } catch (err) {
    console.error('Create pairing code error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/** Revoke a pairing code */
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Pairing code not found' });
    }

    const existing = await PairingCode.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Pairing code not found' });
    }

    existing.status = 'revoked';
    await existing.save();

    return res.json({ ok: true, message: 'Pairing code revoked' });
  } catch (err) {
    console.error('Revoke pairing code error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
