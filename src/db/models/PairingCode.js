const mongoose = require('mongoose');

const pairingCodeSchema = new mongoose.Schema({
  code: {
    type: String,
    required: true,
    unique: true,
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
  status: {
    type: String,
    enum: ['active', 'used', 'revoked'],
    default: 'active',
  },
  expires_at: {
    type: Date,
    required: true,
  },
  used_by_device_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Device',
  },
}, { timestamps: true });

module.exports = mongoose.model('PairingCode', pairingCodeSchema);
