const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Appointment = require('../models/Appointment');
const EmergencyRequest = require('../models/EmergencyRequest');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');
const { sendNotification, broadcastToRole } = require('../utils/notifier');

// GET /api/admin/stats
router.get('/stats', protect, authorize('admin','staff'), async (req, res) => {
  const [totalUsers, totalDonors, totalPatients, totalStaff, totalAppointments,
    scheduledApts, completedApts, noShowApts, totalEmergencies, fulfilledEmergencies,
    flaggedApts, onlineUsers] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: 'donor' }),
    User.countDocuments({ role: 'patient' }),
    User.countDocuments({ role: 'staff' }),
    Appointment.countDocuments(),
    Appointment.countDocuments({ status: 'scheduled' }),
    Appointment.countDocuments({ status: 'completed' }),
    Appointment.countDocuments({ status: 'no_show' }),
    EmergencyRequest.countDocuments(),
    EmergencyRequest.countDocuments({ status: 'fulfilled' }),
    Appointment.countDocuments({ 'aiPrediction.isFlagged': true }),
    Promise.resolve(req.app.get('onlineUsers')?.size || 0),
  ]);
  const noShowRate = totalAppointments > 0 ? Math.round((noShowApts / totalAppointments) * 100) : 0;
  const fulfillmentRate = totalEmergencies > 0 ? Math.round((fulfilledEmergencies / totalEmergencies) * 100) : 0;
  res.json({ success: true, stats: { totalUsers, totalDonors, totalPatients, totalStaff, totalAppointments, scheduledApts, completedApts, noShowApts, noShowRate, totalEmergencies, fulfilledEmergencies, fulfillmentRate, flaggedApts, onlineUsers } });
});

// GET /api/admin/users
router.get('/users', protect, authorize('admin'), async (req, res) => {
  const { role, verified, banned, search, limit = 30, page = 1 } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (verified !== undefined) filter.isVerified = verified === 'true';
  if (banned !== undefined) filter.isBanned = banned === 'true';
  if (search) filter.$or = [{ name: new RegExp(search, 'i') }, { email: new RegExp(search, 'i') }, { phone: new RegExp(search, 'i') }];
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [users, total] = await Promise.all([
    User.find(filter).sort('-createdAt').skip(skip).limit(parseInt(limit)),
    User.countDocuments(filter)
  ]);
  res.json({ success: true, users, total });
});

// PUT /api/admin/users/:id/verify
router.put('/users/:id/verify', protect, authorize('admin'), async (req, res) => {
  const user = await User.findByIdAndUpdate(req.params.id, { isVerified: true }, { new: true });
  const io = req.app.get('io'); const onlineUsers = req.app.get('onlineUsers');
  await sendNotification(io, onlineUsers, { recipientId: user._id, title: 'Account Verified', body: 'Your account has been verified by admin.', type: 'system', priority: 'normal' });
  res.json({ success: true, user });
});

// PUT /api/admin/users/:id/ban
router.put('/users/:id/ban', protect, authorize('admin'), async (req, res) => {
  const { ban, reason } = req.body;
  const user = await User.findByIdAndUpdate(req.params.id, { isBanned: ban }, { new: true });
  res.json({ success: true, user });
});

// DELETE /api/admin/users/:id
router.delete('/users/:id', protect, authorize('admin'), async (req, res) => {
  await User.findByIdAndDelete(req.params.id);
  res.json({ success: true, message: 'User deleted' });
});

// POST /api/admin/broadcast — Send message to all users of a role
router.post('/broadcast', protect, authorize('admin','staff'), async (req, res) => {
  try {
    const { message, targetRole, title } = req.body;
    const io = req.app.get('io'); const onlineUsers = req.app.get('onlineUsers');
    await broadcastToRole(io, targetRole || 'patient', 'system:announcement', { title, message, from: req.user.name, timestamp: new Date() });
    const targets = await User.find({ role: targetRole || 'patient' }, '_id');
    const notifs = targets.map(t => ({ recipient: t._id, title: title || 'Announcement', body: message, type: 'broadcast', metadata: { from: req.user.name } }));
    await Notification.insertMany(notifs);
    res.json({ success: true, sentTo: targets.length });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/admin/analytics
router.get('/analytics', protect, authorize('admin','staff'), async (req, res) => {
  const last7days = new Date(Date.now() - 7 * 86400000);
  const [dailyApts, riskDistrib, triageDist] = await Promise.all([
    Appointment.aggregate([
      { $match: { createdAt: { $gte: last7days } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 }, noShows: { $sum: { $cond: [{ $eq: ['$status','no_show'] }, 1, 0] } } } },
      { $sort: { _id: 1 } }
    ]),
    Appointment.aggregate([
      { $group: { _id: '$aiPrediction.riskCategory', count: { $sum: 1 } } }
    ]),
    Appointment.aggregate([
      { $group: { _id: '$triage.triageCode', count: { $sum: 1 } } }
    ])
  ]);
  res.json({ success: true, analytics: { dailyApts, riskDistrib, triageDist } });
});

module.exports = router;
