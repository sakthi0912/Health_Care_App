const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { getCompatibleDonorTypes, checkDonorEligibility } = require('../utils/aiEngine');

// PUT /api/donors/go-live — Toggle availability with real-time GPS
router.put('/go-live', protect, async (req, res) => {
  try {
    const { isAvailable, latitude, longitude, isLactating } = req.body;
    const io = req.app.get('io');
    const updates = { isAvailable };
    if (latitude != null && longitude != null) {
      updates.location = { type: 'Point', coordinates: [parseFloat(longitude), parseFloat(latitude)] };
    }
    if (isLactating !== undefined) updates.isLactating = isLactating;
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true });

    // Broadcast donor availability change to staff dashboard
    io.to('role:staff').emit('donor:availability_changed', {
      donorId: req.user._id, name: req.user.name, bloodType: user.bloodType,
      isAvailable, location: updates.location
    });

    // Eligibility check
    const eligibility = checkDonorEligibility(user);
    res.json({ success: true, user, eligibility });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// PUT /api/donors/location — Continuous GPS update (called periodically when available)
router.put('/location', protect, async (req, res) => {
  try {
    const { latitude, longitude } = req.body;
    const io = req.app.get('io');
    await User.findByIdAndUpdate(req.user._id, {
      location: { type: 'Point', coordinates: [parseFloat(longitude), parseFloat(latitude)] }
    });
    io.to('role:staff').emit('donor:location_changed', { donorId: req.user._id, latitude, longitude });
    res.json({ success: true });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// POST /api/donors/nearby — Geo search for compatible donors
router.post('/nearby', protect, async (req, res) => {
  try {
    const { latitude, longitude, bloodType, maxDistanceKm = 50, type = 'blood' } = req.body;
    const query = {
      role: 'donor', isAvailable: true,
      location: { $near: {
        $geometry: { type: 'Point', coordinates: [parseFloat(longitude), parseFloat(latitude)] },
        $maxDistance: maxDistanceKm * 1000
      }}
    };
    if (type === 'blood' && bloodType) {
      query.bloodType = { $in: getCompatibleDonorTypes(bloodType) };
    }
    if (type === 'breast_milk') query.isLactating = true;
    const donors = await User.find(query).select('name phone bloodType age isLactating totalDonations location donorScore').limit(20);
    res.json({ success: true, donors, count: donors.length });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/donors/eligibility — Check own eligibility
router.get('/eligibility', protect, async (req, res) => {
  const user = await User.findById(req.user._id);
  const result = checkDonorEligibility(user);
  res.json({ success: true, ...result });
});

// GET /api/donors/my-stats
router.get('/my-stats', protect, async (req, res) => {
  const user = await User.findById(req.user._id);
  const total = user.acceptedRequests + user.declinedRequests;
  res.json({
    success: true,
    stats: {
      totalDonations: user.totalDonations,
      acceptedRequests: user.acceptedRequests,
      declinedRequests: user.declinedRequests,
      acceptanceRate: total > 0 ? Math.round((user.acceptedRequests / total) * 100) : 100,
      avgResponseMinutes: user.avgResponseMinutes,
      donorScore: user.donorScore,
      lastDonationDate: user.lastDonationDate,
    }
  });
});

module.exports = router;
