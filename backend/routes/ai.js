const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');
const { predictNoShow, triageSymptoms } = require('../utils/aiEngine');

// POST /api/ai/predict — No-Show Prediction with SHAP
router.post('/predict', protect, async (req, res) => {
  try {
    const { attendedCount, totalAppointments, age, appointmentType, urgency, appointmentDate } = req.body;
    const result = predictNoShow({ attendedCount, totalAppointments, age, appointmentType, urgency, appointmentDate: appointmentDate || new Date(Date.now() + 86400000) });
    res.json({ success: true, prediction: result });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// POST /api/ai/triage — NLP Symptom Severity
router.post('/triage', protect, async (req, res) => {
  try {
    const { symptoms } = req.body;
    if (!symptoms) return res.status(400).json({ message: 'Symptoms text required' });
    const result = triageSymptoms(symptoms);
    res.json({ success: true, triage: result });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

// POST /api/ai/analyze-appointment — Run both prediction + triage together
router.post('/analyze-appointment', protect, async (req, res) => {
  try {
    const { symptoms, appointmentType, urgency, appointmentDate, age } = req.body;
    const user = req.user;
    const prediction = predictNoShow({
      attendedCount: user.attendedCount || 0,
      totalAppointments: user.totalAppointments || 0,
      age: age || user.age || 30,
      appointmentType, urgency, appointmentDate
    });
    const triage = symptoms ? triageSymptoms(symptoms) : null;
    res.json({ success: true, prediction, triage });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
