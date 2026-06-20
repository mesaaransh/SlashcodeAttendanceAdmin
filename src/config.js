/**
 * Application Configuration
 *
 * Loads environment variables via dotenv and exports a unified config object
 * with sensible defaults for local development.
 */

const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const config = {
  /** Server port */
  PORT: parseInt(process.env.PORT, 10) || 3000,

  /** Secret used to sign and verify JSON Web Tokens */
  JWT_SECRET: process.env.JWT_SECRET || 'slashcode-dev-secret-change-me',

  /** MongoDB connection URI */
  MONGO_URI: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/slashcode',

  /** Admin JWT token expiry (e.g. '24h', '7d') */
  ADMIN_TOKEN_EXPIRY: process.env.ADMIN_TOKEN_EXPIRY || '24h',
};

module.exports = config;
