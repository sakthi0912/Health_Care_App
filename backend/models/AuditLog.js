const mongoose = require('mongoose');

const auditSchema = new mongoose.Schema({
  actor:      { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  actorRole:  { type: String },
  action:     { type: String, required: true },
  entity:     { type: String },
  entityId:   { type: mongoose.Schema.Types.ObjectId },
  details:    { type: mongoose.Schema.Types.Mixed },
  ip:         { type: String },
}, { timestamps: true });

module.exports = mongoose.model('AuditLog', auditSchema);
