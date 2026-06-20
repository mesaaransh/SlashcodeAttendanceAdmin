/**
 * Admin Dashboard Route
 *
 * GET /api/admin/dashboard  – Aggregated statistics
 */

const { Router } = require('express');
const Company = require('../../db/models/Company');
const Location = require('../../db/models/Location');
const Device = require('../../db/models/Device');
const User = require('../../db/models/User');
const AttendanceLog = require('../../db/models/AttendanceLog');
const PairingCode = require('../../db/models/PairingCode');
const adminAuth = require('../../middleware/adminAuth');

const router = Router();

router.get('/', adminAuth, async (req, res) => {
  try {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    const [
      totalCompanies,
      totalLocations,
      totalDevices,
      totalUsers,
      totalAttendanceLogs,
      activePairingCodes,
      todayLogs
    ] = await Promise.all([
      Company.countDocuments(),
      Location.countDocuments(),
      Device.countDocuments({ is_active: true }),
      User.countDocuments({ status: 'active' }),
      AttendanceLog.countDocuments(),
      PairingCode.countDocuments({ status: 'active' }),
      AttendanceLog.countDocuments({ scanned_at: { $gte: today } })
    ]);

    return res.json({
      companies: totalCompanies,
      locations: totalLocations,
      devices: totalDevices,
      users: totalUsers,
      attendance_logs: totalAttendanceLogs,
      active_pairing_codes: activePairingCodes,
      today_attendance: todayLogs,
    });
  } catch (err) {
    console.error('Dashboard error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
