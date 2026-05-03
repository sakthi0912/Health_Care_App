const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/auth');

const CRITICAL = ['chest pain','heart attack','stroke','unconscious','severe bleeding','cannot breathe','shortness of breath','seizure','paralysis','cardiac arrest','anaphylaxis','coma'];
const HIGH = ['high fever','acute infection','fracture','trauma','vomiting blood','difficulty breathing','severe headache','acute abdomen','hypertension crisis','diabetic emergency'];
const ROUTINE = ['follow-up','vaccination','checkup','prescription refill','mild cough','cold','general consultation','routine blood test'];

router.post('/', protect, async (req, res) => {
  try {
    const { symptoms } = req.body;
    const txt = (symptoms || '').toLowerCase();
    let severity = 30, label = 'Routine - Standard queue';
    const matched = [];

    CRITICAL.forEach(k => { if (txt.includes(k)) matched.push({ keyword: k, level: 'Critical' }); });
    HIGH.forEach(k => { if (txt.includes(k)) matched.push({ keyword: k, level: 'High' }); });
    ROUTINE.forEach(k => { if (txt.includes(k)) matched.push({ keyword: k, level: 'Routine' }); });

    if (matched.some(m => m.level === 'Critical')) { severity = 95; label = 'CRITICAL - Immediate Emergency Attention'; }
    else if (matched.some(m => m.level === 'High')) { severity = 70; label = 'HIGH PRIORITY - Prompt Medical Attention'; }

    res.json({ severity, label, matchedKeywords: matched, recommendation: label });
  } catch (err) { res.status(500).json({ message: err.message }); }
});
module.exports = router;
