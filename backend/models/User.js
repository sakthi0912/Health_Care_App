const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  // Core Identity
  name:          { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email:         { type: String, required: true, unique: true, lowercase: true, trim: true },
  password:      { type: String, required: true, minlength: 6, select: false },
  phone:         { type: String, required: true, trim: true },
  role:          { type: String, enum: ['patient','donor','staff','admin'], required: true },

  // Demographics
  age:           { type: Number, min: 0, max: 120 },
  gender:        { type: String, enum: ['male','female','other','prefer_not_to_say'] },
  // AFTER (empty string allowed for staff and admin)
bloodType: { type: String, enum: ['A+','A-','B+','B-','AB+','AB-','O+','O-','unknown',''], default: '' },
  address:       { type: String, default: '' },
  weight:        { type: Number, min: 0 },  // kg

  // Location (GeoJSON 2dsphere)
  location: {
    type:        { type: String, enum: ['Point'], default: 'Point' },
    coordinates: { type: [Number], default: [80.2707, 13.0827] }  // [lng, lat] Chennai default
  },

  // Patient-specific
  medicalHistory:     { type: [String], default: [] },
  allergies:          { type: [String], default: [] },
  emergencyContact:   { name: String, phone: String, relation: String },
  healthInsurance:    { provider: String, policyNumber: String },
  totalAppointments:  { type: Number, default: 0 },
  attendedCount:      { type: Number, default: 0 },
  noShowCount:        { type: Number, default: 0 },

  // Donor-specific
  isAvailable:        { type: Boolean, default: false },
  isLactating:        { type: Boolean, default: false },
  lastDonationDate:   { type: Date, default: null },
  totalDonations:     { type: Number, default: 0 },
  acceptedRequests:   { type: Number, default: 0 },
  declinedRequests:   { type: Number, default: 0 },
  avgResponseMinutes: { type: Number, default: 0 },
  donorScore:         { type: Number, default: 100 },  // Computed reputation score

  // Staff-specific
  department:         { type: String, default: '' },
  specialization:     { type: String, default: '' },
  licenseNumber:      { type: String, default: '' },

  // System
  isVerified:         { type: Boolean, default: false },
  isBanned:           { type: Boolean, default: false },
  lastSeen:           { type: Date, default: Date.now },
  profilePicUrl:      { type: String, default: '' },
  fcmToken:           { type: String, default: '' },
  otp:                { type: String, select: false },
  otpExpiry:          { type: Date, select: false },
}, { timestamps: true });

userSchema.index({ location: '2dsphere' });
userSchema.index({ email: 1 });
userSchema.index({ role: 1, isAvailable: 1 });

// Hash password before save
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.matchPassword = async function(entered) {
  return bcrypt.compare(entered, this.password);
};

// Virtual: attendance rate
userSchema.virtual('attendanceRate').get(function() {
  if (!this.totalAppointments) return 100;
  return Math.round((this.attendedCount / this.totalAppointments) * 100);
});

// Virtual: acceptance rate
userSchema.virtual('acceptanceRate').get(function() {
  const total = this.acceptedRequests + this.declinedRequests;
  if (!total) return 100;
  return Math.round((this.acceptedRequests / total) * 100);
});

module.exports = mongoose.model('User', userSchema);
