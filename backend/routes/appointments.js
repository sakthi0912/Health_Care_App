const express = require('express');
const router = express.Router();
const Appointment = require('../models/Appointment');
const User = require('../models/User');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');
const { predictNoShow, triageSymptoms } = require('../utils/aiEngine');
const { sendNotification } = require('../utils/notifier');

// POST /api/appointments — Book (with instant AI analysis)
router.post('/', protect, async (req, res) => {
  try {
    const { doctorName, department, hospital, appointmentDate, timeSlot, appointmentType, urgency, chiefComplaint, symptoms, notes, bookedViaVoice, voiceLanguage } = req.body;
    const user = req.user;

    // Run AI prediction + triage in parallel
    const [prediction, triage] = await Promise.all([
      Promise.resolve(predictNoShow({
        attendedCount: user.attendedCount, totalAppointments: user.totalAppointments,
        age: user.age, appointmentType, urgency, appointmentDate
      })),
      symptoms ? Promise.resolve(triageSymptoms(symptoms)) : Promise.resolve(null)
    ]);

    const apt = await Appointment.create({
      patient: user._id, doctorName, department, hospital, appointmentDate, timeSlot,
      appointmentType, urgency, chiefComplaint, symptoms, notes, bookedViaVoice, voiceLanguage,
      aiPrediction: prediction,
      triage: triage || {}
    });

    // Notify staff if flagged or critical triage
    const io = req.app.get('io');
    const onlineUsers = req.app.get('onlineUsers');
    if (prediction.isFlagged) {
      io.to('role:staff').emit('appointment:ai_flagged', {
        appointmentId: apt._id, patientName: user.name, reliabilityScore: prediction.reliabilityScore,
        recommendation: prediction.recommendation, riskCategory: prediction.riskCategory
      });
    }
    if (triage?.triageCode === 'RED' || triage?.triageCode === 'ORANGE') {
      io.to('role:staff').emit('appointment:critical_triage', {
        appointmentId: apt._id, patientName: user.name, triageCode: triage.triageCode, label: triage.label
      });
    }

    // Update patient stats
    await User.findByIdAndUpdate(user._id, { $inc: { totalAppointments: 1 } });

    // Confirmation notification to patient
    await sendNotification(io, onlineUsers, {
      recipientId: user._id,
      title: 'Appointment Confirmed',
      body: `Booked with Dr. ${doctorName} on ${new Date(appointmentDate).toDateString()} at ${timeSlot}`,
      type: 'appointment_reminder',
      metadata: { appointmentId: apt._id }
    });

    res.status(201).json({ success: true, appointment: apt });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// GET /api/appointments/mine
router.get('/mine', protect, async (req, res) => {
  const { status, limit = 20, page = 1 } = req.query;
  const filter = { patient: req.user._id };
  if (status) filter.status = status;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [appointments, total] = await Promise.all([
    Appointment.find(filter).sort('-createdAt').skip(skip).limit(parseInt(limit)),
    Appointment.countDocuments(filter)
  ]);
  res.json({ success: true, appointments, total, page: parseInt(page) });
});

// GET /api/appointments/queue — Staff: today's queue sorted by triage priority
router.get('/queue', protect, authorize('staff','admin'), async (req, res) => {
  const today = new Date(); today.setHours(0,0,0,0);
  const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
  const appointments = await Appointment.find({
    appointmentDate: { $gte: today, $lt: tomorrow },
    status: { $in: ['scheduled','confirmed'] }
  }).populate('patient','name phone age bloodType emergencyContact')
    .sort('triage.queuePriority aiPrediction.isFlagged -createdAt');
  res.json({ success: true, appointments });
});

// GET /api/appointments/flagged — Staff: all AI-flagged
router.get('/flagged', protect, authorize('staff','admin'), async (req, res) => {
  const appointments = await Appointment.find({ 'aiPrediction.isFlagged': true, status: { $in: ['scheduled','confirmed'] } })
    .populate('patient','name phone age').sort('-createdAt').limit(50);
  res.json({ success: true, appointments });
});

// GET /api/appointments/all — Staff/Admin: all with filters
router.get('/all', protect, authorize('staff','admin'), async (req, res) => {
  const { status, date, department, flagged, limit = 30, page = 1 } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (department) filter.department = department;
  if (flagged === 'true') filter['aiPrediction.isFlagged'] = true;
  if (date) {
    const d = new Date(date); d.setHours(0,0,0,0);
    const dn = new Date(d); dn.setDate(dn.getDate() + 1);
    filter.appointmentDate = { $gte: d, $lt: dn };
  }
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [appointments, total] = await Promise.all([
    Appointment.find(filter).populate('patient','name phone age').sort('-createdAt').skip(skip).limit(parseInt(limit)),
    Appointment.countDocuments(filter)
  ]);
  res.json({ success: true, appointments, total });
});

// GET /api/appointments/:id
router.get('/:id', protect, async (req, res) => {
  const apt = await Appointment.findById(req.params.id).populate('patient','name phone age bloodType address');
  if (!apt) return res.status(404).json({ message: 'Appointment not found' });
  res.json({ success: true, appointment: apt });
});

// PUT /api/appointments/:id/status — Staff: update status
router.put('/:id/status', protect, authorize('staff','admin'), async (req, res) => {
  try {
    const { status, staffNotes, prescription, followUpDate } = req.body;
    const io = req.app.get('io');
    const onlineUsers = req.app.get('onlineUsers');
    const apt = await Appointment.findById(req.params.id);
    if (!apt) return res.status(404).json({ message: 'Not found' });

    const updates = { status };
    if (status === 'completed') { updates.completedAt = new Date(); updates.staffNotes = staffNotes; updates.prescription = prescription; updates.followUpDate = followUpDate; }
    if (status === 'no_show') {
      await User.findByIdAndUpdate(apt.patient, { $inc: { noShowCount: 1 } });
    }
    if (status === 'completed') {
      await User.findByIdAndUpdate(apt.patient, { $inc: { attendedCount: 1 } });
    }

    const updated = await Appointment.findByIdAndUpdate(req.params.id, updates, { new: true });

    // Notify patient
    const statusMessages = { completed: 'Your appointment has been completed.', no_show: 'You missed your appointment. Please reschedule.', confirmed: 'Your appointment is confirmed.' };
    if (statusMessages[status]) {
      await sendNotification(io, onlineUsers, {
        recipientId: apt.patient, title: 'Appointment Update',
        body: statusMessages[status], type: 'appointment_reminder',
        metadata: { appointmentId: apt._id, status }
      });
    }
    io.to(`user:${apt.patient}`).emit('appointment:status_changed', { appointmentId: apt._id, status });
    res.json({ success: true, appointment: updated });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// DELETE /api/appointments/:id — Patient cancel
router.delete('/:id', protect, async (req, res) => {
  try {
    const { reason } = req.body;
    const apt = await Appointment.findById(req.params.id);
    if (!apt) return res.status(404).json({ message: 'Not found' });
    if (apt.patient.toString() !== req.user._id.toString() && !['staff','admin'].includes(req.user.role)) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    await Appointment.findByIdAndUpdate(req.params.id, { status: 'cancelled', cancelledBy: req.user.role === 'patient' ? 'patient' : 'staff', cancelReason: reason, cancelledAt: new Date() });
    await User.findByIdAndUpdate(apt.patient, { $inc: { totalAppointments: -1 } });
    res.json({ success: true, message: 'Appointment cancelled' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
