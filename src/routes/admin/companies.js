/**
 * Admin Companies Routes
 *
 * GET    /api/admin/companies      – List all companies
 * GET    /api/admin/companies/:id  – Get single company
 * POST   /api/admin/companies      – Create company
 * PUT    /api/admin/companies/:id  – Update company
 * DELETE /api/admin/companies/:id  – Delete company
 */

const { Router } = require('express');
const mongoose = require('mongoose');
const Company = require('../../db/models/Company');
const Location = require('../../db/models/Location');
const User = require('../../db/models/User');
const Device = require('../../db/models/Device');
const adminAuth = require('../../middleware/adminAuth');

const router = Router();

// All routes require admin authentication
router.use(adminAuth);

/** List all companies */
router.get('/', async (req, res) => {
  try {
    const companies = await Company.find().sort({ name: 1 }).lean();
    
    const formattedCompanies = await Promise.all(companies.map(async (c) => {
      const [location_count, user_count, device_count] = await Promise.all([
        Location.countDocuments({ company_id: c._id }),
        User.countDocuments({ company_id: c._id }),
        Device.countDocuments({ company_id: c._id, is_active: true })
      ]);
      return {
        id: c._id,
        name: c.name,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
        location_count,
        user_count,
        device_count
      };
    }));

    return res.json(formattedCompanies);
  } catch (err) {
    console.error('List companies error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/** Get single company */
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Company not found' });
    }
    const company = await Company.findById(req.params.id).lean();
    if (!company) {
      return res.status(404).json({ error: 'Company not found' });
    }
    company.id = company._id;
    return res.json(company);
  } catch (err) {
    console.error('Get company error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/** Create company */
router.post('/', async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Company name is required' });
    }
    const company = await Company.create({ name: name.trim() });
    const result = company.toObject();
    result.id = result._id;
    return res.status(201).json(result);
  } catch (err) {
    console.error('Create company error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/** Update company */
router.put('/:id', async (req, res) => {
  try {
    const { name } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Company name is required' });
    }
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Company not found' });
    }
    const company = await Company.findByIdAndUpdate(
      req.params.id,
      { name: name.trim() },
      { new: true }
    ).lean();
    if (!company) {
      return res.status(404).json({ error: 'Company not found' });
    }
    company.id = company._id;
    return res.json(company);
  } catch (err) {
    console.error('Update company error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/** Delete company */
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'Company not found' });
    }
    const company = await Company.findByIdAndDelete(req.params.id);
    if (!company) {
      return res.status(404).json({ error: 'Company not found' });
    }
    return res.json({ ok: true, message: 'Company deleted' });
  } catch (err) {
    console.error('Delete company error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
