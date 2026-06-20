/**
 * Cryptography Utilities
 *
 * Pairing-code generation, password hashing (bcrypt), and
 * lightweight SHA-256 token hashing for device token storage.
 */

const crypto = require('crypto');
const bcrypt = require('bcryptjs');

const BCRYPT_ROUNDS = 10;

/**
 * Generate a random pairing code in the format 'XXX-NNN'
 * (3 uppercase letters, hyphen, 3 digits).
 * @returns {string} e.g. 'KRP-847'
 */
function generatePairingCode() {
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const letterPart = Array.from({ length: 3 }, () =>
    letters.charAt(Math.floor(Math.random() * letters.length))
  ).join('');

  const digitPart = String(Math.floor(Math.random() * 1000)).padStart(3, '0');

  return `${letterPart}-${digitPart}`;
}

/**
 * Hash a plaintext password with bcrypt.
 * @param {string} password
 * @returns {Promise<string>} bcrypt hash
 */
async function hashPassword(password) {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/**
 * Compare a plaintext password against a bcrypt hash.
 * @param {string} password
 * @param {string} hash
 * @returns {Promise<boolean>}
 */
async function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}

/**
 * Create a SHA-256 hex digest of the given token.
 * Used for storing device tokens at rest — we never store the raw JWT.
 * @param {string} token
 * @returns {string} hex-encoded SHA-256 hash
 */
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

module.exports = {
  generatePairingCode,
  hashPassword,
  comparePassword,
  hashToken,
};
