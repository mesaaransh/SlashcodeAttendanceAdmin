/**
 * Users Route (Device)
 *
 * GET /api/v1/users
 *
 * Returns active users belonging to the device's company.
 * Supports ?since=<ISO datetime> for delta syncing.
 */

const { Router } = require('express');
const mongoose = require('mongoose');
const User = require('../../db/models/User');
const deviceAuth = require('../../middleware/deviceAuth');

const router = Router();

router.get('/', deviceAuth, async (req, res) => {
  try {
    const companyId = req.device.company_id;
    const { since } = req.query;

    let query = {
      company_id: companyId,
      status: 'active'
    };

    if (since) {
      query.updated_at = { $gt: new Date(since) };
    }

    const users = await User.find(query)
      .select('name employee_id email status _id')
      .sort({ name: 1 })
      .lean();

    const formattedUsers = users.map(u => ({
      id: u._id,
      name: u.name,
      employee_id: u.employee_id,
      email: u.email,
      status: u.status
    }));

    return res.json(formattedUsers);
  } catch (err) {
    console.error('Users list error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/register', deviceAuth, async (req, res) => {
  console.log(`[POST /api/v1/users/register] Request received from device: ${req.device ? req.device.name : 'Unknown'}`);

  res.on('finish', () => {
    console.log(`[POST /api/v1/users/register] Response sent with status: ${res.statusCode}`);
  });

  try {
    const { name, employee_id, email, company_id } = req.body;
    
    // We can use the company_id provided by the device payload, or fallback to the device's assigned company
    const targetCompanyId = company_id || req.device.company_id;

    if (!name || !name.trim() || !targetCompanyId) {
      const msg = 'name and company_id are required';
      console.warn(`[POST /api/v1/users/register] 400 Bad Request: ${msg}`);
      return res.status(400).json({ error: msg });
    }

    const user = await User.create({
      name: name.trim(),
      employee_id: employee_id || null,
      email: email || null,
      status: 'active',
      company_id: targetCompanyId
    });

    const populatedUser = await User.findById(user._id)
      .populate('company_id')
      .lean();

    const formatUser = {
      id: populatedUser._id,
      name: populatedUser.name,
      employee_id: populatedUser.employee_id,
      email: populatedUser.email,
      status: populatedUser.status,
      company_id: populatedUser.company_id?._id || populatedUser.company_id,
      company_name: populatedUser.company_id?.name,
      created_at: populatedUser.createdAt,
      updated_at: populatedUser.updatedAt
    };

    return res.status(201).json(formatUser);
  } catch (err) {
    console.error('Device Create user error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', deviceAuth, async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.device.company_id;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Ensure the device only deletes users from its own company
    const existing = await User.findOne({ _id: id, company_id: companyId });
    if (!existing) {
      return res.status(404).json({ error: 'User not found or unauthorized' });
    }

    await User.findByIdAndDelete(id);
    return res.json({ ok: true, message: 'User deleted' });
  } catch (err) {
    console.error('Device Delete user error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
