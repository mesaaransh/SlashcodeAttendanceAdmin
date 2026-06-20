/**
 * Admin Locations Routes
 *
 * GET    /api/admin/locations           – List all locations (with company info)
 * GET    /api/admin/locations/:id       – Get single location
 * POST   /api/admin/locations           – Create location
 * PUT    /api/admin/locations/:id       – Update location
 * DELETE /api/admin/locations/:id       – Delete location
 */

const { Router } = require('express');
const mongoose = require('mongoose');
const Location = require('../../db/models/Location');
const Company = require('../../db/models/Company');
const adminAuth = require('../../middleware/adminAuth');

const router = Router();

router.use(adminAuth);

const formatLocation = (location) => {
  return {
    id: location._id,
    name: location.name,
    address: location.address,
    company_id: location.company_id?._id || location.company_id,
    company_name: location.company_id?.name,
    createdAt: location.createdAt,
    updatedAt: location.updatedAt
  };
};

/** List all locations */
router.get('/', async (req, res) => {
  try {
    const { company_id } = req.query;
    let filter = {};

    if (company_id) {
      filter.company_id = company_id;
    }

    const locations = await Location.find(filter)
      .populate('company_id')
      .sort({ name: 1 })
      .lean();

    return res.json(locations.map(formatLocation));
  } catch (err) {
    console.error('List locations error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/** Get single location */
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Location not found' });
    }

    const location = await Location.findById(req.params.id)
      .populate('company_id')
      .lean();

    if (!location) {
      return res.status(404).json({ error: 'Location not found' });
    }
    return res.json(formatLocation(location));
  } catch (err) {
    console.error('Get location error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/** Create location */
router.post('/', async (req, res) => {
  try {
    const { name, address, company_id } = req.body;
    if (!name || !name.trim() || !company_id) {
      return res.status(400).json({ error: 'name and company_id are required' });
    }

    if (!mongoose.Types.ObjectId.isValid(company_id)) {
      return res.status(400).json({ error: 'Company not found' });
    }

    const company = await Company.findById(company_id);
    if (!company) {
      return res.status(400).json({ error: 'Company not found' });
    }

    const location = await Location.create({
      name: name.trim(),
      address: address || null,
      company_id: company_id
    });

    const populatedLocation = await Location.findById(location._id)
      .populate('company_id')
      .lean();

    return res.status(201).json(formatLocation(populatedLocation));
  } catch (err) {
    console.error('Create location error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/** Update location */
router.put('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Location not found' });
    }

    const { name, address, company_id } = req.body;
    const existing = await Location.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Location not found' });
    }

    if (name) existing.name = name.trim();
    if (address !== undefined) existing.address = address;
    
    if (company_id) {
      if (!mongoose.Types.ObjectId.isValid(company_id)) {
        return res.status(400).json({ error: 'Company not found' });
      }
      const company = await Company.findById(company_id);
      if (!company) {
        return res.status(400).json({ error: 'Company not found' });
      }
      existing.company_id = company_id;
    }

    await existing.save();

    const location = await Location.findById(req.params.id)
      .populate('company_id')
      .lean();

    return res.json(formatLocation(location));
  } catch (err) {
    console.error('Update location error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/** Delete location */
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Location not found' });
    }

    const existing = await Location.findByIdAndDelete(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'Location not found' });
    }
    
    return res.json({ ok: true, message: 'Location deleted' });
  } catch (err) {
    console.error('Delete location error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
