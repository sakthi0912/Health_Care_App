const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

const signToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRE || '7d' });

const sendAuthResponse = (res, statusCode, user, token) => {
  const { password, otp, otpExpiry, ...safe } = user.toObject ? user.toObject() : user;
  res.status(statusCode).json({ success: true, token, user: safe });
};

// ── Register ──────────────────────────────
router.post('/register', [
  body('name').trim().isLength({ min: 2 }).withMessage('Name min 2 chars'),
  body('email').isEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 6 }).withMessage('Password min 6 chars'),
  body('phone').notEmpty().withMessage('Phone required'),
  body('role').isIn(['patient','donor','staff','admin']).withMessage('Invalid role'),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ message: errors.array()[0].msg });
  try {
    const { name, email, password, phone, role, age, gender, bloodType, weight, address, department } = req.body;
    if (await User.findOne({ email })) return res.status(400).json({ message: 'Email already registered' });
    const user = await User.create({ name, email, password, phone, role, age, gender, bloodType, weight, address, department });
    sendAuthResponse(res, 201, user, signToken(user._id));
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Login ─────────────────────────────────
router.post('/login', [
  body('email').isEmail(),
  body('password').notEmpty(),
], async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ message: 'Email and password required' });
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.matchPassword(password))) return res.status(401).json({ message: 'Invalid email or password' });
    if (user.isBanned) return res.status(403).json({ message: 'Account suspended. Contact admin.' });
    user.lastSeen = new Date();
    await user.save({ validateBeforeSave: false });
    sendAuthResponse(res, 200, user, signToken(user._id));
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Get Profile ───────────────────────────
router.get('/profile', protect, async (req, res) => {
  const user = await User.findById(req.user._id);
  res.json({ success: true, user });
});

// ── Update Profile ────────────────────────
router.put('/profile', protect, async (req, res) => {
  try {
    const forbidden = ['password', 'email', 'role', 'isBanned', 'isVerified', 'otp', 'otpExpiry'];
    forbidden.forEach(f => delete req.body[f]);
    const user = await User.findByIdAndUpdate(req.user._id, req.body, { new: true, runValidators: true });
    res.json({ success: true, user });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Change Password ───────────────────────
router.put('/change-password', protect, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');
    if (!(await user.matchPassword(currentPassword))) return res.status(401).json({ message: 'Current password incorrect' });
    if (newPassword.length < 6) return res.status(400).json({ message: 'New password min 6 chars' });
    user.password = newPassword;
    await user.save();
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// ── Update FCM Token ──────────────────────
router.put('/fcm-token', protect, async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { fcmToken: req.body.token });
  res.json({ success: true });
});

module.exports = router;
