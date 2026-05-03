const mongoose = require('mongoose');

const appointmentSchema = new mongoose.Schema({
  patient:         { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  doctorName:      { type: String, required: true, trim: true },
  doctorId:        { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  department:      { type: String, required: true },
  hospital:        { type: String, default: '' },
  appointmentDate: { type: Date, required: true },
  timeSlot:        { type: String, required: true },
  appointmentType: { type: String, enum: ['Routine','Urgent','Specialist','Teleconsult'], default: 'Routine' },
  urgency:         { type: String, enum: ['Routine','Urgent','Emergency'], default: 'Routine' },
  status:          { type: String, enum: ['scheduled','confirmed','in_progress','completed','cancelled','no_show'], default: 'scheduled' },

  // Patient inputs
  chiefComplaint:  { type: String, default: '' },
  symptoms:        { type: String, default: '' },
  notes:           { type: String, default: '' },
  bookedViaVoice:  { type: Boolean, default: false },
  voiceLanguage:   { type: String, default: 'en' },

  // AI No-Show Prediction (Random Forest + SHAP)
  aiPrediction: {
    reliabilityScore:  { type: Number, default: null },
    noShowRisk:        { type: Number, default: null },
    riskCategory:      { type: String, enum: ['low','medium','high','critical'], default: null },
    isFlagged:         { type: Boolean, default: false },
    recommendation:    { type: String, default: '' },
    shapValues: {
      past_attendance:   { type: Number, default: 0 },
      age_factor:        { type: Number, default: 0 },
      appointment_type:  { type: Number, default: 0 },
      urgency_level:     { type: Number, default: 0 },
      day_of_week:       { type: Number, default: 0 },
      lead_time_days:    { type: Number, default: 0 },
    },
    confidence:    { type: Number, default: 0 },
    modelVersion:  { type: String, default: 'RF-v2.1' },
    predictedAt:   { type: Date, default: null },
  },

  // NLP Triage
  triage: {
    severity:       { type: Number, default: null },
    label:          { type: String, default: '' },
    keywords:       { type: [String], default: [] },
    queuePriority:  { type: Number, default: 999 },
    triageCode:     { type: String, enum: ['RED','ORANGE','YELLOW','GREEN','BLUE',''], default: '' },
  },

  // Cancellation
  cancelledBy:     { type: String, enum: ['patient','staff','system',''], default: '' },
  cancelReason:    { type: String, default: '' },
  cancelledAt:     { type: Date, default: null },

  // Completion
  completedAt:     { type: Date, default: null },
  staffNotes:      { type: String, default: '' },
  followUpDate:    { type: Date, default: null },
  prescription:    { type: String, default: '' },
}, { timestamps: true });

appointmentSchema.index({ patient: 1, appointmentDate: -1 });
appointmentSchema.index({ status: 1, appointmentDate: 1 });
appointmentSchema.index({ 'aiPrediction.isFlagged': 1 });

module.exports = mongoose.model('Appointment', appointmentSchema);
