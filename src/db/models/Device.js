const mongoose = require('mongoose');

const deviceSchema = new mongoose.Schema({
  uuid: {
    type: String,
    required: true,
    unique: true,
  },
  name: {
    type: String,
  },
  token_hash: {
    type: String,
    required: true,
  },
  company_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: true,
  },
  location_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Location',
    required: true,
  },
  app_version: {
    type: String,
  },
  is_active: {
    type: Boolean,
    default: true,
  },
  paired_at: {
    type: Date,
  },
}, { timestamps: true });

module.exports = mongoose.model('Device', deviceSchema);
