/**
 * Admin Users Routes
 *
 * GET    /api/admin/users           – List all users (filterable by company)
 * GET    /api/admin/users/:id       – Get single user
 * POST   /api/admin/users           – Create user
 * PUT    /api/admin/users/:id       – Update user
 * DELETE /api/admin/users/:id       – Delete user
 */

const { Router } = require('express');
const mongoose = require('mongoose');
const User = require('../../db/models/User');
const Company = require('../../db/models/Company');
const adminAuth = require('../../middleware/adminAuth');

const router = Router();

router.use(adminAuth);

const formatUser = (user) => {
  return {
    id: user._id,
    name: user.name,
    employee_id: user.employee_id,
    email: user.email,
    status: user.status,
    company_id: user.company_id?._id || user.company_id,
    company_name: user.company_id?.name,
    created_at: user.createdAt,
    updated_at: user.updatedAt
  };
};

/** List users – optional ?company_id and ?status filters */
router.get('/', async (req, res) => {
  try {
    const { company_id, status } = req.query;
    let filter = {};

    if (company_id) filter.company_id = company_id;
    if (status) filter.status = status;

    const users = await User.find(filter)
      .populate('company_id')
      .sort({ name: 1 })
      .lean();

    return res.json(users.map(formatUser));
  } catch (err) {
    console.error('List users error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/** Get single user */
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = await User.findById(req.params.id)
      .populate('company_id')
      .lean();

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json(formatUser(user));
  } catch (err) {
    console.error('Get user error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/** Create user */
router.post('/', async (req, res) => {
  console.log(`[POST /api/admin/users] Request received from admin: ${req.admin ? req.admin.username : 'Unknown'}`);

  res.on('finish', () => {
    console.log(`[POST /api/admin/users] Response sent with status: ${res.statusCode}`);
  });

  try {
    const { name, employee_id, email, status, company_id } = req.body;
    if (!name || !name.trim() || !company_id) {
      const msg = 'name and company_id are required';
      console.warn(`[POST /api/admin/users] 400 Bad Request: ${msg}`);
      return res.status(400).json({ error: msg });
    }

    if (!mongoose.Types.ObjectId.isValid(company_id)) {
      const msg = 'Invalid company_id format. Must be a 24-character hex string.';
      console.warn(`[POST /api/admin/users] 400 Bad Request: ${msg}`);
      return res.status(400).json({ error: msg });
    }

    const company = await Company.findById(company_id);
    if (!company) {
      const msg = 'Company not found with the provided company_id';
      console.warn(`[POST /api/admin/users] 400 Bad Request: ${msg}`);
      return res.status(400).json({ error: msg });
    }

    const userStatus = status || 'active';
    if (!['active', 'inactive'].includes(userStatus)) {
      const msg = "status must be 'active' or 'inactive'";
      console.warn(`[POST /api/admin/users] 400 Bad Request: ${msg}`);
      return res.status(400).json({ error: msg });
    }

    const user = await User.create({
      name: name.trim(),
      employee_id: employee_id || null,
      email: email || null,
      status: userStatus,
      company_id: company_id
    });

    const populatedUser = await User.findById(user._id)
      .populate('company_id')
      .lean();

    return res.status(201).json(formatUser(populatedUser));
  } catch (err) {
    console.error('Create user error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/** Update user */
router.put('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'User not found' });
    }

    const existing = await User.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { name, employee_id, email, status, company_id } = req.body;

    if (name) existing.name = name.trim();
    if (employee_id !== undefined) existing.employee_id = employee_id;
    if (email !== undefined) existing.email = email;
    
    if (status) {
      if (!['active', 'inactive'].includes(status)) {
        return res.status(400).json({ error: "status must be 'active' or 'inactive'" });
      }
      existing.status = status;
    }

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

    const user = await User.findById(req.params.id)
      .populate('company_id')
      .lean();

    return res.json(formatUser(user));
  } catch (err) {
    console.error('Update user error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/** Delete user */
router.delete('/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ error: 'User not found' });
    }

    const existing = await User.findByIdAndDelete(req.params.id);
    if (!existing) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({ ok: true, message: 'User deleted' });
  } catch (err) {
    console.error('Delete user error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
