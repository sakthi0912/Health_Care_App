const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title:      { type: String, required: true },
  body:       { type: String, required: true },
  type:       { type: String, enum: ['emergency_alert','appointment_reminder','donor_accepted','donor_declined','system','ai_flag','triage_update','broadcast'], default: 'system' },
  priority:   { type: String, enum: ['low','normal','high','critical'], default: 'normal' },
  isRead:     { type: Boolean, default: false },
  readAt:     { type: Date, default: null },
  actionUrl:  { type: String, default: '' },
  metadata:   { type: mongoose.Schema.Types.Mixed, default: {} },
  expiresAt:  { type: Date, default: null },
}, { timestamps: true });

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
module.exports = mongoose.model('Notification', notificationSchema);
