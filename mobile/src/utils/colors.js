export const C = {
  // Brand
  primary:      '#0B3D91',
  primaryMid:   '#1557C0',
  primaryLight: '#3A7BDB',
  primaryBg:    '#EEF4FF',

  // Danger
  red:      '#C0392B',
  redLight: '#FDECEA',
  redMid:   '#E74C3C',

  // Success
  green:      '#1A7A4A',
  greenLight: '#E8F8F0',
  greenMid:   '#27AE60',

  // Warning
  amber:      '#B45309',
  amberLight: '#FEF3C7',
  amberMid:   '#F59E0B',

  // Accent
  teal:      '#0E7490',
  tealLight: '#E0F7FA',
  purple:    '#5B21B6',
  purpleLight:'#F3F0FF',

  // Neutral
  bg:       '#F4F6FA',
  card:     '#FFFFFF',
  border:   '#E2E8F0',
  text:     '#0F172A',
  textMid:  '#475569',
  textSoft: '#94A3B8',
  white:    '#FFFFFF',
  black:    '#000000',

  // Triage codes
  triageRed:    '#DC2626',
  triageOrange: '#EA580C',
  triageYellow: '#CA8A04',
  triageGreen:  '#16A34A',
  triageBlue:   '#2563EB',
};

export const TRIAGE_COLORS = { RED: C.triageRed, ORANGE: C.triageOrange, YELLOW: C.triageYellow, GREEN: C.triageGreen, BLUE: C.triageBlue };
export const RISK_COLORS = { critical: C.triageRed, high: C.triageOrange, medium: C.triageYellow, low: C.triageGreen };
export const STATUS_COLORS = {
  scheduled: C.primaryLight, confirmed: C.greenMid, in_progress: C.teal,
  completed: C.green, cancelled: C.textSoft, no_show: C.amberMid,
  pending: C.amberMid, searching: C.primaryMid, matched: C.greenMid,
  donor_en_route: C.teal, fulfilled: C.green, expired: C.textSoft
};
