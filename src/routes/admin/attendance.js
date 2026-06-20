/**
 * Admin Attendance Routes
 *
 * GET /api/admin/attendance          – List attendance logs with filters
 * GET /api/admin/attendance/summary  – Attendance summary by date
 */

const { Router } = require('express');
const AttendanceLog = require('../../db/models/AttendanceLog');
const Device = require('../../db/models/Device');
const adminAuth = require('../../middleware/adminAuth');

const router = Router();

router.use(adminAuth);

/** List attendance logs with optional filters */
router.get('/', async (req, res) => {
  try {
    const { company_id, user_id, device_id, date, type, limit, offset } = req.query;

    let filter = {};

    if (user_id) filter.user_id = user_id;
    if (device_id) filter.device_id = device_id;
    if (type) filter.type = type;

    if (date) {
      const startDate = new Date(date);
      startDate.setUTCHours(0, 0, 0, 0);
      const endDate = new Date(date);
      endDate.setUTCHours(23, 59, 59, 999);
      filter.scanned_at = { $gte: startDate, $lte: endDate };
    }

    if (company_id) {
      const devices = await Device.find({ company_id: company_id }).select('_id');
      const deviceIds = devices.map(d => d._id);
      if (filter.device_id) {
        if (!deviceIds.some(id => id.toString() === filter.device_id.toString())) {
          return res.json({ data: [], pagination: { total: 0, limit: parseInt(limit, 10) || 100, offset: parseInt(offset, 10) || 0 } });
        }
      } else {
        filter.device_id = { $in: deviceIds };
      }
    }

    const queryLimit = Math.min(parseInt(limit, 10) || 100, 1000);
    const queryOffset = parseInt(offset, 10) || 0;

    const [logs, total] = await Promise.all([
      AttendanceLog.find(filter)
        .sort({ scanned_at: -1 })
        .skip(queryOffset)
        .limit(queryLimit)
        .populate('user_id')
        .populate({
          path: 'device_id',
          populate: [
            { path: 'company_id' },
            { path: 'location_id' }
          ]
        })
        .lean(),
      AttendanceLog.countDocuments(filter)
    ]);

    const formattedLogs = logs.map(log => ({
      id: log._id,
      user_id: log.user_id?._id || log.user_id,
      device_id: log.device_id?._id || log.device_id,
      scanned_at: log.scanned_at,
      type: log.type,
      photo_url: log.photoUrl,
      user_name: log.user_id?.name,
      employee_id: log.user_id?.employee_id,
      device_name: log.device_id?.name,
      device_uuid: log.device_id?.uuid,
      company_name: log.device_id?.company_id?.name,
      location_name: log.device_id?.location_id?.name
    }));

    return res.json({
      data: formattedLogs,
      pagination: {
        total,
        limit: queryLimit,
        offset: queryOffset,
      },
    });
  } catch (err) {
    console.error('List attendance error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

/** Attendance summary grouped by date */
router.get('/summary', async (req, res) => {
  try {
    const { company_id, days } = req.query;
    const numDays = parseInt(days, 10) || 7;

    const startDate = new Date();
    startDate.setUTCHours(0, 0, 0, 0);
    startDate.setDate(startDate.getDate() - numDays);

    let matchStage = { scanned_at: { $gte: startDate } };

    if (company_id) {
      const devices = await Device.find({ company_id: company_id }).select('_id');
      matchStage.device_id = { $in: devices.map(d => d._id) };
    }

    const summary = await AttendanceLog.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$scanned_at" }
          },
          total_scans: { $sum: 1 },
          check_ins: {
            $sum: { $cond: [{ $eq: ["$type", "IN"] }, 1, 0] }
          },
          check_outs: {
            $sum: { $cond: [{ $eq: ["$type", "OUT"] }, 1, 0] }
          },
          users: { $addToSet: "$user_id" }
        }
      },
      {
        $project: {
          _id: 0,
          date: "$_id",
          total_scans: 1,
          check_ins: 1,
          check_outs: 1,
          unique_users: { $size: "$users" }
        }
      },
      { $sort: { date: -1 } }
    ]);

    return res.json(summary);
  } catch (err) {
    console.error('Attendance summary error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
