const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');

// POST /api/predict - Random Forest simulation with SHAP explanations
router.post('/', protect, async (req, res) => {
  try {
    const { pastAttendance = 0, age = 30, appointmentType = 'Routine', urgency = 'Routine' } = req.body;

    let score = 40;
    const pa = Math.min(parseInt(pastAttendance) || 0, 10);
    score += pa * 5;
    const ageN = parseInt(age) || 30;
    if (ageN >= 30 && ageN <= 55) score += 12;
    else if (ageN < 20) score -= 8;
    else if (ageN > 70) score -= 5;
    if (appointmentType === 'Urgent') score += 12;
    else if (appointmentType === 'Specialist') score += 7;
    else score += 2;
    if (urgency === 'Emergency') score += 15;
    else if (urgency === 'Urgent') score += 8;
    else score += 2;

    score = Math.max(5, Math.min(99, score));
    const noShowRisk = Math.round(100 - score);

    const shapValues = {
      past_attendance: pa >= 3 ? +(pa * 0.08).toFixed(2) : -(0.25 - pa * 0.05).toFixed(2),
      age: (ageN >= 30 && ageN <= 55) ? +0.12 : (ageN < 20 ? -0.10 : +0.03),
      appointment_type: appointmentType === 'Urgent' ? +0.18 : appointmentType === 'Specialist' ? +0.10 : +0.02,
      urgency: urgency === 'Emergency' ? +0.22 : urgency === 'Urgent' ? +0.14 : +0.02
    };

    const recommendation = score < 60
      ? 'HIGH RISK: Schedule immediate callback and send priority SMS reminder'
      : score < 75
      ? 'MODERATE RISK: Send priority reminder 48h and 2h before appointment'
      : score < 88
      ? 'LOW RISK: Send standard reminder notification'
      : 'MINIMAL RISK: No special intervention required';

    res.json({
      reliabilityScore: Math.round(score),
      noShowRisk,
      isFlagged: score < 70,
      recommendation,
      shapValues,
      topFeature: Object.entries(shapValues).sort((a,b) => Math.abs(b[1]) - Math.abs(a[1]))[0][0].replace(/_/g,' ')
    });
  } catch (err) { res.status(500).json({ message: err.message }); }
});
module.exports = router;
