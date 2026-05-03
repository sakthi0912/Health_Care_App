const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');

router.get('/', protect, async (req, res) => {
  const { limit = 30, page = 1 } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ recipient: req.user._id }).sort('-createdAt').skip(skip).limit(parseInt(limit)),
    Notification.countDocuments({ recipient: req.user._id, isRead: false })
  ]);
  res.json({ success: true, notifications, unreadCount });
});

router.put('/read-all', protect, async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, isRead: false }, { isRead: true, readAt: new Date() });
  res.json({ success: true });
});

router.put('/:id/read', protect, async (req, res) => {
  await Notification.findOneAndUpdate({ _id: req.params.id, recipient: req.user._id }, { isRead: true, readAt: new Date() });
  res.json({ success: true });
});

router.get('/unread-count', protect, async (req, res) => {
  const count = await Notification.countDocuments({ recipient: req.user._id, isRead: false });
  res.json({ success: true, count });
});

module.exports = router;
