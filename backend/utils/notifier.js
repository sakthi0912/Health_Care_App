/**
 * Real-time notification utility
 * Sends Socket.io events + persists to DB
 */
const Notification = require('../models/Notification');

exports.sendNotification = async (io, onlineUsers, { recipientId, title, body, type, priority = 'normal', metadata = {} }) => {
  // Persist to DB
  const notif = await Notification.create({ recipient: recipientId, title, body, type, priority, metadata });

  // Push real-time if user is online
  const userData = onlineUsers?.get(recipientId.toString());
  if (userData?.socketId) {
    io.to(userData.socketId).emit('notification:new', {
      _id: notif._id, title, body, type, priority, metadata, createdAt: notif.createdAt
    });
  }
  return notif;
};

exports.broadcastToRole = async (io, role, event, data) => {
  io.to(`role:${role}`).emit(event, data);
};
