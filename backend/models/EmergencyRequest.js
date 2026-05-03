const mongoose = require('mongoose');

const timelineSchema = new mongoose.Schema({
  event:     { type: String, required: true },
  timestamp: { type: Date, default: Date.now },
  actor:     { type: String, default: 'system' },
}, { _id: false });

const emergencySchema = new mongoose.Schema({
  requestCode:  { type: String, unique: true },  // auto-generated e.g. EMG-2025-00042
  seeker:       { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  type:         { type: String, enum: ['blood','breast_milk'], required: true },
  bloodType:    { type: String, default: '' },
  urgencyLevel: { type: String, enum: ['critical','high','standard'], default: 'high' },

  // Hospital
  hospitalName:    { type: String, required: true },
  hospitalAddress: { type: String, default: '' },
  patientName:     { type: String, default: '' },  // Who needs the blood
  wardNumber:      { type: String, default: '' },
  contactPerson:   { name: String, phone: String },

  // Geospatial
  location: {
    type:        { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], required: true }
  },

  // Status
  status: { type: String, enum: ['pending','searching','matched','donor_en_route','fulfilled','cancelled','expired'], default: 'pending' },

  // Matching
  matchedDonors:      [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  notifiedCount:      { type: Number, default: 0 },
  acceptedDonor:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  matchedAtMinutes:   { type: Number, default: null },  // Time to first match

  // Details
  description:    { type: String, default: '' },
  unitsRequired:  { type: Number, default: 1 },
  unitsFulfilled: { type: Number, default: 0 },
  infantAge:      { type: Number, default: null },  // weeks, for breast milk
  isVerified:     { type: Boolean, default: false },

  // Scoring (composite donor score)
  donorScores: [{
    donorId:   { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    score:     Number,
    distanceKm: Number,
  }],

  // Timeline audit log
  timeline: [timelineSchema],

  // Expiry
  expiresAt: { type: Date },
  fulfilledAt: { type: Date, default: null },
}, { timestamps: true });

emergencySchema.index({ location: '2dsphere' });
emergencySchema.index({ status: 1, createdAt: -1 });
emergencySchema.index({ seeker: 1 });

// Auto-generate request code
emergencySchema.pre('save', async function(next) {
  if (!this.requestCode) {
    const year = new Date().getFullYear();
    const count = await mongoose.model('EmergencyRequest').countDocuments();
    this.requestCode = `EMG-${year}-${String(count + 1).padStart(5, '0')}`;
  }
  next();
});

module.exports = mongoose.model('EmergencyRequest', emergencySchema);
