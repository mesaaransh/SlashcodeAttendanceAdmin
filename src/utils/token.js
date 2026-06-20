/**
 * JWT Token Utilities
 *
 * Provides helpers for generating and verifying JSON Web Tokens
 * for both device and admin authentication flows.
 */

const jwt = require('jsonwebtoken');
const config = require('../config');

/**
 * Generate a long-lived device token (no expiry).
 * @param {number} deviceId
 * @param {number} companyId
 * @returns {string} Signed JWT
 */
function generateDeviceToken(deviceId, companyId) {
  return jwt.sign(
    { deviceId, companyId, type: 'device' },
    config.JWT_SECRET
  );
}

/**
 * Generate an admin token that expires per ADMIN_TOKEN_EXPIRY config.
 * @param {number} adminId
 * @returns {string} Signed JWT
 */
function generateAdminToken(adminId) {
  return jwt.sign(
    { adminId, type: 'admin' },
    config.JWT_SECRET,
    { expiresIn: config.ADMIN_TOKEN_EXPIRY }
  );
}

/**
 * Verify a JWT and return its decoded payload.
 * @param {string} token
 * @returns {object} Decoded payload
 * @throws {jwt.JsonWebTokenError | jwt.TokenExpiredError}
 */
function verifyToken(token) {
  return jwt.verify(token, config.JWT_SECRET);
}

module.exports = {
  generateDeviceToken,
  generateAdminToken,
  verifyToken,
};
