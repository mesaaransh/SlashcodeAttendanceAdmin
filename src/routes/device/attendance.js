/**
 * Attendance Events Route (Device)
 *
 * POST /api/v1/attendance/events
 *
 * Accepts a batch of attendance scan events from a paired device.
 * Gracefully handles MongoDB duplicate key errors (11000) for idempotency.
 */

const { Router } = require('express');
const AttendanceLog = require('../../db/models/AttendanceLog');
const deviceAuth = require('../../middleware/deviceAuth');
const mongoose = require('mongoose');

const router = Router();

router.post('/events', deviceAuth, async (req, res) => {
  console.log(`[POST /api/v1/attendance/events] Request received from device: ${req.device ? req.device.name : 'Unknown'}`);

  res.on('finish', () => {
    console.log(`[POST /api/v1/attendance/events] Response sent with status: ${res.statusCode}`);
  });

  try {
    const { events } = req.body;

    if (!events || !Array.isArray(events) || events.length === 0) {
      const msg = 'events array is required and must be non-empty';
      console.warn(`[POST /api/v1/attendance/events] 400 Bad Request: ${msg}`);
      return res.status(400).json({ error: msg });
    }

    // Validate each event
    const validTypes = ['IN', 'OUT'];
    for (let i = 0; i < events.length; i++) {
      const e = events[i];
      if (!e.client_event_uuid || e.user_id == null || !e.type || e.confidence == null || !e.scanned_at) {
        const msg = `Event at index ${i} is missing required fields: client_event_uuid, user_id, type, confidence, scanned_at`;
        console.warn(`[POST /api/v1/attendance/events] 400 Bad Request: ${msg}`);
        return res.status(400).json({ error: msg });
      }
      if (!validTypes.includes(e.type)) {
        const msg = `Event at index ${i} has invalid type '${e.type}'. Must be 'IN' or 'OUT'.`;
        console.warn(`[POST /api/v1/attendance/events] 400 Bad Request: ${msg}`);
        return res.status(400).json({ error: msg });
      }
      if (!mongoose.Types.ObjectId.isValid(e.user_id)) {
        const msg = `Event at index ${i} has an invalid user_id format. It must be a 24-character MongoDB ObjectId hex string.`;
        console.warn(`[POST /api/v1/attendance/events] 400 Bad Request: ${msg}`);
        return res.status(400).json({ error: msg });
      }
    }

    let accepted = 0;
    let rejected = 0;

    for (const e of events) {
      try {
        await AttendanceLog.create({
          device_id: req.device.id || req.device._id,
          user_id: e.user_id,
          type: e.type,
          confidence: e.confidence,
          scanned_at: e.scanned_at,
          latitude: e.latitude || null,
          longitude: e.longitude || null,
          client_event_uuid: e.client_event_uuid
        });
        accepted++;
      } catch (err) {
        if (err.code === 11000) {
          // Duplicate client_event_uuid — silently skip, count as accepted per spec
          accepted++;
        } else {
          rejected++;
          console.error('Failed to insert event:', err);
        }
      }
    }

    if (rejected > 0 && accepted === 0) {
      const msg = 'All events were rejected due to database validation failures';
      console.warn(`[POST /api/v1/attendance/events] 400 Bad Request: ${msg} (Accepted: 0, Rejected: ${rejected})`);
      return res.status(400).json({ error: msg, accepted, rejected });
    } else if (rejected > 0) {
      return res.status(207).json({ ok: true, accepted, rejected, message: 'Some events were rejected' });
    }

    return res.json({ ok: true, accepted, rejected });
  } catch (err) {
    console.error('Attendance events error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
