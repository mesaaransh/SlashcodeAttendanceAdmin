const mongoose = require('mongoose');
const config = require('../config');

async function initDB() {
  try {
    await mongoose.connect(config.MONGO_URI);
    console.log(`Connected to MongoDB at ${config.MONGO_URI}`);
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
}

module.exports = { initDB };
