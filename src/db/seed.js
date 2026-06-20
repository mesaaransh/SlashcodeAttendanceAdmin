/**
 * Database Seed Script
 *
 * Usage:  npm run seed   (or  node src/db/seed.js)
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { initDB } = require('./connection');

// Models
const Admin = require('./models/Admin');
const Company = require('./models/Company');
const Location = require('./models/Location');
const User = require('./models/User');
const PairingCode = require('./models/PairingCode');
const Device = require('./models/Device');
const AttendanceLog = require('./models/AttendanceLog');

const BCRYPT_ROUNDS = 10;

async function seed() {
  console.log('🌱 Seeding database...');

  await initDB();

  // ── Clear tables ──────────────────────────
  await AttendanceLog.deleteMany({});
  await PairingCode.deleteMany({});
  await Device.deleteMany({});
  await User.deleteMany({});
  await Location.deleteMany({});
  await Company.deleteMany({});
  await Admin.deleteMany({});

  // ── Admin ─────────────────────────────────────────────────────
  const adminHash = bcrypt.hashSync('slashcode2024', BCRYPT_ROUNDS);
  await Admin.create({ username: 'admin', password_hash: adminHash });
  console.log('  ✔ Admin created  (admin / slashcode2024)');

  // ── Companies ─────────────────────────────────────────────────
  const company1 = await Company.create({ name: 'Slashcode Inc' });
  const company2 = await Company.create({ name: 'Acme Corp' });
  console.log('  ✔ 2 companies created');

  // ── Locations ─────────────────────────────────────────────────
  const loc1 = await Location.create({
    name: 'Main Office',
    address: '123 Tech Street, San Francisco, CA',
    company_id: company1._id,
  });
  const loc2 = await Location.create({
    name: 'R&D Lab',
    address: '456 Innovation Ave, San Francisco, CA',
    company_id: company1._id,
  });
  const loc3 = await Location.create({
    name: 'Acme HQ',
    address: '789 Business Blvd, New York, NY',
    company_id: company2._id,
  });
  console.log('  ✔ 3 locations created');

  // ── Users ─────────────────────────────────────────────────────
  await User.create([
    { name: 'Alice Johnson', employee_id: 'EMP001', email: 'alice@slashcode.com', status: 'active', company_id: company1._id },
    { name: 'Bob Smith', employee_id: 'EMP002', email: 'bob@slashcode.com', status: 'active', company_id: company1._id },
    { name: 'Charlie Brown', employee_id: 'EMP003', email: 'charlie@slashcode.com', status: 'active', company_id: company1._id },
    { name: 'Diana Prince', employee_id: 'EMP004', email: 'diana@acme.com', status: 'active', company_id: company2._id },
    { name: 'Eve Wilson', employee_id: 'EMP005', email: 'eve@acme.com', status: 'active', company_id: company2._id },
  ]);
  console.log('  ✔ 5 users created');

  // ── Pairing Codes ─────────────────────────────────────────────
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7); // Active for 7 days

  await PairingCode.create([
    { code: 'XYZ-123', company_id: company1._id, location_id: loc1._id, status: 'active', expires_at: expiresAt },
    { code: 'ABC-456', company_id: company1._id, location_id: loc2._id, status: 'active', expires_at: expiresAt },
    { code: 'DEF-789', company_id: company2._id, location_id: loc3._id, status: 'active', expires_at: expiresAt },
  ]);
  console.log('  ✔ 3 pairing codes created');

  console.log('✅ Seed complete!');
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seeding error:', err);
  process.exit(1);
});
