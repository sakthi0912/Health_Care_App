const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');

router.get('/', async (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  const onlineUsers = req.app.get('onlineUsers')?.size || 0;
  res.json({
    status: 'ok', database: dbStatus, onlineUsers,
    uptime: process.uptime(), timestamp: new Date().toISOString()
  });
});

module.exports = router;
