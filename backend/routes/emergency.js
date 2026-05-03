const express = require('express');
const router = express.Router();
const EmergencyRequest = require('../models/EmergencyRequest');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { getCompatibleDonorTypes, computeDonorScore, checkDonorEligibility } = require('../utils/aiEngine');
const { sendNotification } = require('../utils/notifier');

const RADIUS_MAP = { critical: 50000, high: 25000, standard: 10000 };

// POST /api/emergency — Create + instant matching
router.post('/', protect, async (req, res) => {
  try {
    const { type, bloodType, urgencyLevel, hospitalName, hospitalAddress, patientName, wardNumber, contactPerson, latitude, longitude, description, unitsRequired, infantAge } = req.body;
    if (!latitude || !longitude) return res.status(400).json({ message: 'Location coordinates required' });

    const io = req.app.get('io');
    const onlineUsers = req.app.get('onlineUsers');
    const lng = parseFloat(longitude), lat = parseFloat(latitude);

    // Create request
    const request = await EmergencyRequest.create({
      seeker: req.user._id, type, bloodType, urgencyLevel, hospitalName, hospitalAddress,
      patientName, wardNumber, contactPerson,
      location: { type: 'Point', coordinates: [lng, lat] },
      description, unitsRequired, infantAge,
      status: 'searching',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      timeline: [{ event: 'Request created', actor: req.user.name }]
    });

    // Find compatible donors using geo + blood compatibility
    const radius = RADIUS_MAP[urgencyLevel] || 25000;
    const donorQuery = {
      role: 'donor', isAvailable: true,
      location: { $near: { $geometry: { type: 'Point', coordinates: [lng, lat] }, $maxDistance: radius } }
    };
    if (type === 'blood' && bloodType) donorQuery.bloodType = { $in: getCompatibleDonorTypes(bloodType) };
    if (type === 'breast_milk') donorQuery.isLactating = true;

    const rawDonors = await User.find(donorQuery).limit(15);

    // Filter eligible donors + compute composite scores
    const scoredDonors = rawDonors
      .filter(d => checkDonorEligibility(d).eligible)
      .map(d => {
        const dLng = d.location.coordinates[0], dLat = d.location.coordinates[1];
        const distKm = Math.sqrt(Math.pow((dLat - lat) * 111, 2) + Math.pow((dLng - lng) * 111 * Math.cos(lat * Math.PI / 180), 2));
        return { donor: d, score: computeDonorScore(d, distKm), distanceKm: parseFloat(distKm.toFixed(2)) };
      })
      .sort((a, b) => b.score - a.score);

    const matchedIds = scoredDonors.map(s => s.donor._id);
    const donorScores = scoredDonors.map(s => ({ donorId: s.donor._id, score: s.score, distanceKm: s.distanceKm }));

    await EmergencyRequest.findByIdAndUpdate(request._id, {
      matchedDonors: matchedIds, notifiedCount: matchedIds.length, donorScores,
      status: matchedIds.length > 0 ? 'searching' : 'pending',
      $push: { timeline: { event: `${matchedIds.length} donors matched and notified`, actor: 'AI Engine' } }
    });

    // Real-time notify each matched donor
    for (const { donor, distanceKm, score } of scoredDonors) {
      const socketId = onlineUsers.get(donor._id.toString())?.socketId;
      const payload = {
        requestId: request._id, requestCode: request.requestCode,
        type, bloodType, urgencyLevel, hospitalName, hospitalAddress,
        seekerName: req.user.name, seekerPhone: req.user.phone,
        distanceKm, compositeScore: score, unitsRequired
      };
      if (socketId) io.to(socketId).emit('emergency:new_request', payload);

      await sendNotification(io, onlineUsers, {
        recipientId: donor._id,
        title: `🚨 Emergency ${type === 'blood' ? 'Blood' : 'Breast Milk'} Request`,
        body: `${urgencyLevel?.toUpperCase()} | ${hospitalName} | ${bloodType || 'Any'} | ${distanceKm.toFixed(1)}km away`,
        type: 'emergency_alert', priority: urgencyLevel === 'critical' ? 'critical' : 'high',
        metadata: { requestId: request._id, type, bloodType, urgencyLevel }
      });
    }

    // Alert staff dashboard
    io.to('role:staff').emit('emergency:created', {
      requestId: request._id, requestCode: request.requestCode,
      type, bloodType, urgencyLevel, hospitalName, seekerName: req.user.name,
      matchedCount: matchedIds.length
    });

    res.status(201).json({ success: true, request: { ...request.toObject(), requestCode: request.requestCode }, matchedCount: matchedIds.length });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// PUT /api/emergency/:id/respond — Donor accept / decline
router.put('/:id/respond', protect, async (req, res) => {
  try {
    const { action } = req.body; // 'accept' | 'decline'
    const io = req.app.get('io');
    const onlineUsers = req.app.get('onlineUsers');
    const request = await EmergencyRequest.findById(req.params.id).populate('seeker', 'name phone _id');
    if (!request) return res.status(404).json({ message: 'Request not found' });
    if (request.status === 'fulfilled' || request.status === 'cancelled') return res.status(400).json({ message: 'Request already closed' });

    const responseMinutes = Math.round((Date.now() - new Date(request.createdAt)) / 60000);

    if (action === 'accept') {
      await EmergencyRequest.findByIdAndUpdate(req.params.id, {
        status: 'matched', acceptedDonor: req.user._id,
        matchedAtMinutes: responseMinutes,
        $push: { timeline: { event: `Donor ${req.user.name} accepted`, actor: req.user.name } }
      });

      // Update donor stats
      await User.findByIdAndUpdate(req.user._id, {
        $inc: { acceptedRequests: 1 },
        $set: { avgResponseMinutes: responseMinutes }
      });

      // Notify seeker in real-time
      const seekerSocketId = onlineUsers.get(request.seeker._id.toString())?.socketId;
      if (seekerSocketId) {
        io.to(seekerSocketId).emit('emergency:donor_accepted', {
          requestId: request._id, donorName: req.user.name, donorPhone: req.user.phone,
          donorBloodType: req.user.bloodType, responseMinutes
        });
      }
      // Broadcast to request watchers
      io.to(`emergency:${request._id}`).emit('emergency:status_update', { status: 'matched', donorName: req.user.name });

      await sendNotification(io, onlineUsers, {
        recipientId: request.seeker._id,
        title: '✅ Donor Found!',
        body: `${req.user.name} (${req.user.bloodType}) accepted. Call: ${req.user.phone}`,
        type: 'donor_accepted', priority: 'critical',
        metadata: { donorName: req.user.name, donorPhone: req.user.phone, requestId: request._id }
      });

      // Notify staff
      io.to('role:staff').emit('emergency:matched', {
        requestId: request._id, donorName: req.user.name, responseMinutes
      });

    } else {
      await User.findByIdAndUpdate(req.user._id, { $inc: { declinedRequests: 1 } });
      await EmergencyRequest.findByIdAndUpdate(req.params.id, {
        $push: { timeline: { event: `Donor ${req.user.name} declined`, actor: req.user.name } }
      });
    }

    res.json({ success: true, message: `Request ${action}ed` });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// PUT /api/emergency/:id/fulfill
router.put('/:id/fulfill', protect, async (req, res) => {
  try {
    const io = req.app.get('io');
    const request = await EmergencyRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Not found' });
    await EmergencyRequest.findByIdAndUpdate(req.params.id, {
      status: 'fulfilled', fulfilledAt: new Date(),
      $push: { timeline: { event: 'Donation fulfilled', actor: req.user.name } }
    });
    if (request.acceptedDonor) {
      await User.findByIdAndUpdate(request.acceptedDonor, { $inc: { totalDonations: 1 }, $set: { lastDonationDate: new Date() } });
    }
    io.to(`emergency:${request._id}`).emit('emergency:fulfilled', { requestId: request._id });
    io.to('role:staff').emit('emergency:fulfilled', { requestId: request._id });
    res.json({ success: true, message: 'Marked as fulfilled' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/emergency/mine — Seeker's requests
router.get('/mine', protect, async (req, res) => {
  const reqs = await EmergencyRequest.find({ seeker: req.user._id })
    .populate('acceptedDonor', 'name phone bloodType').sort('-createdAt').limit(20);
  res.json({ success: true, requests: reqs });
});

// GET /api/emergency/matched-to-me — Donor's assigned requests
router.get('/matched-to-me', protect, async (req, res) => {
  const reqs = await EmergencyRequest.find({ matchedDonors: req.user._id, status: { $in: ['searching','matched'] } })
    .populate('seeker', 'name phone').sort('-createdAt');
  res.json({ success: true, requests: reqs });
});

// GET /api/emergency/all — Staff/Admin
router.get('/all', protect, async (req, res) => {
  const { status, type, limit = 30 } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (type) filter.type = type;
  const reqs = await EmergencyRequest.find(filter)
    .populate('seeker','name phone').populate('acceptedDonor','name phone bloodType')
    .sort('-createdAt').limit(parseInt(limit));
  res.json({ success: true, requests: reqs });
});

// GET /api/emergency/:id
router.get('/:id', protect, async (req, res) => {
  const req2 = await EmergencyRequest.findById(req.params.id)
    .populate('seeker','name phone').populate('acceptedDonor','name phone bloodType')
    .populate('matchedDonors','name phone bloodType isAvailable');
  if (!req2) return res.status(404).json({ message: 'Not found' });
  res.json({ success: true, request: req2 });
});

module.exports = router;
