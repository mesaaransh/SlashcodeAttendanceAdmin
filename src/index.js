/**
 * Slashcode Attendance API — Entry Point
 *
 * Bootstraps Express, mounts all device & admin routes,
 * serves the SPA, and starts listening.
 */

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const config = require('./config');

// Import DB initializer
const { initDB } = require('./db/connection');

// ── Device Routes ───────────────────────────────────────────────
const healthRouter = require('./routes/device/health');
const devicesRouter = require('./routes/device/devices');
const attendanceRouter = require('./routes/device/attendance');
const usersRouter = require('./routes/device/users');

// ── Admin Routes ────────────────────────────────────────────────
const adminAuthRouter = require('./routes/admin/auth');
const adminDashboardRouter = require('./routes/admin/dashboard');
const adminCompaniesRouter = require('./routes/admin/companies');
const adminLocationsRouter = require('./routes/admin/locations');
const adminUsersRouter = require('./routes/admin/users');
const adminPairingCodesRouter = require('./routes/admin/pairingCodes');
const adminDevicesRouter = require('./routes/admin/devices');
const adminAttendanceRouter = require('./routes/admin/attendance');

// ── Express App ─────────────────────────────────────────────────
const app = express();

// Global middleware
app.use(cors());
app.use(express.json());

// Serve static frontend assets (SPA)
app.use(express.static(path.join(__dirname, '..', 'public')));

// ── Device API v1 ───────────────────────────────────────────────
app.use('/api/v1/health', healthRouter);
app.use('/api/v1/devices', devicesRouter);
app.use('/api/v1/attendance', attendanceRouter);
app.use('/api/v1/users', usersRouter);

// ── Admin API ───────────────────────────────────────────────────
app.use('/api/admin/auth', adminAuthRouter);
app.use('/api/admin/dashboard', adminDashboardRouter);
app.use('/api/admin/companies', adminCompaniesRouter);
app.use('/api/admin/locations', adminLocationsRouter);
app.use('/api/admin/users', adminUsersRouter);
app.use('/api/admin/pairing-codes', adminPairingCodesRouter);
app.use('/api/admin/devices', adminDevicesRouter);
app.use('/api/admin/attendance', adminAttendanceRouter);

// ── SPA Fallback ────────────────────────────────────────────────
// Any route that doesn't match an API endpoint or static file
// should serve the SPA's index.html (client-side routing).
app.get('*', (req, res) => {
  const indexPath = path.join(__dirname, '..', 'public', 'index.html');
  res.sendFile(indexPath, (err) => {
    if (err) {
      // If public/index.html doesn't exist yet, just send a 404
      res.status(404).json({ error: 'Not found' });
    }
  });
});

// ── Global Error Handler ────────────────────────────────────────
// Express identifies error-handling middleware by its 4-argument signature.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
  });
});

// ── Start Server ────────────────────────────────────────────────
initDB().then(() => {
  app.listen(config.PORT, () => {
    console.log(`
╔══════════════════════════════════════════════╗
║   Slashcode Attendance API                   ║
║   Running on http://localhost:${config.PORT}          ║
╚══════════════════════════════════════════════╝
    `);
  });
}).catch(err => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});

module.exports = app;
