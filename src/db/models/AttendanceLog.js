const mongoose = require('mongoose');

const attendanceLogSchema = new mongoose.Schema({
  device_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Device',
    required: true,
  },
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  type: {
    type: String,
    enum: ['IN', 'OUT'],
    required: true,
  },
  confidence: {
    type: Number,
  },
  scanned_at: {
    type: Date,
    required: true,
  },
  latitude: {
    type: Number,
  },
  longitude: {
    type: Number,
  },
  client_event_uuid: {
    type: String,
  },
}, { timestamps: true });

module.exports = mongoose.model('AttendanceLog', attendanceLogSchema);
