# AI-Driven Unified Healthcare Emergency Intelligence System
### Full-Stack: React Native (Expo) + Node.js + Express + MongoDB + Socket.io

---

## WHAT MAKES THIS UNIQUE

| Feature | BloodConnect | Red Cross App | eRaktKosh | THIS APP |
|---------|-------------|---------------|-----------|----------|
| AI No-Show Prediction | ❌ | ❌ | ❌ | ✅ Random Forest |
| SHAP Explainability | ❌ | ❌ | ❌ | ✅ Visual bars |
| Tamil Voice Booking | ❌ | ❌ | ❌ | ✅ NLP extraction |
| Breast Milk Donation | ❌ | ❌ | ❌ | ✅ Full module |
| 5-tier NLP Triage (ESI) | ❌ | ❌ | ❌ | ✅ RED→BLUE |
| Composite Donor Score | ❌ | ❌ | ❌ | ✅ 4-factor weighted |
| Live GPS Donor Tracking | ❌ | ❌ | ❌ | ✅ Socket.io |
| Donor Eligibility Engine | ❌ | ❌ | ❌ | ✅ 56-day, weight, age |
| Emergency Audit Timeline | ❌ | ❌ | ❌ | ✅ Full event log |
| Admin Broadcast System | ❌ | ❌ | ❌ | ✅ Role-targeted |

---

## PREREQUISITES

| Software | Version | Download |
|----------|---------|----------|
| Node.js  | 18+ LTS | https://nodejs.org |
| MongoDB Atlas Account | Free | https://cloud.mongodb.com |
| Expo Go App | Latest | App Store / Play Store |

---

## STEP 1 — Find Your Computer's Local IP Address

> Your phone and computer must be on the SAME Wi-Fi network.

**Windows:**
```
ipconfig
```
Find: `IPv4 Address . . . . : 192.168.x.x`

**Mac/Linux:**
```
ifconfig | grep "inet "
```
Find: `inet 192.168.x.x`

Write this IP down — you need it in Step 4.

---

## STEP 2 — MongoDB Atlas Setup

1. Go to https://cloud.mongodb.com → Create free account
2. Create a **free cluster** (M0 Sandbox)
3. **Database Access** → Add user:
   - Username: `healthuser`
   - Password: `HealthPass123`
   - Role: Atlas Admin
4. **Network Access** → Add IP → Click **"Allow Access From Anywhere"** → `0.0.0.0/0`
5. **Database** → **Connect** → **Drivers** → Copy the connection string:
   ```
   mongodb+srv://healthuser:HealthPass123@cluster0.xxxxx.mongodb.net/
   ```

---

## STEP 3 — Setup & Start Backend

```bash
cd healthcare-app/backend
npm install
```

Create your `.env` file:
```bash
cp .env.example .env
```

Open `.env` and fill in:
```
PORT=5000
MONGO_URI=mongodb+srv://healthuser:HealthPass123@cluster0.xxxxx.mongodb.net/healthcare_ai?retryWrites=true&w=majority
JWT_SECRET=MyVeryStrongSecretKey2025Healthcare!
JWT_EXPIRE=7d
NODE_ENV=development
```

Start the server:
```bash
npm run dev
```

You should see:
```
✅ Server running on port 5000
✅ MongoDB Connected: cluster0.xxxxx.mongodb.net
📡 Socket.io ready for real-time connections
```

Test in browser: `http://localhost:5000`
Expected: `{"status":"running","app":"AI Healthcare Emergency Intelligence System",...}`

---

## STEP 4 — Configure Mobile App IP

Open this file:
```
healthcare-app/mobile/src/utils/api.js
```

Change line 7 to YOUR IP from Step 1:
```js
// BEFORE (placeholder):
export const BASE_URL = 'http://192.168.1.100:5000';

// AFTER (your actual IP):
export const BASE_URL = 'http://192.168.1.55:5000';
```

Save the file.

---

## STEP 5 — Setup & Run Mobile App

```bash
cd healthcare-app/mobile
npm install
npx expo start
```

A **QR code** appears in terminal.

**On your phone:**
- Install **Expo Go** from App Store or Play Store
- Make sure phone is on **same Wi-Fi** as computer
- **Android:** Open Expo Go → Scan QR
- **iPhone:** Open Camera → Scan QR → Tap link

The app loads on your phone!

---

## STEP 6 — Create Your First Account

Open the app → Tap **"Create Account"**

Register as any role:
- **Patient** → Book appointments, request emergency donors
- **Donor** → Receive live emergency alerts, accept/decline
- **Staff** → View patient queue, SHAP explanations, triage
- **Admin** → Full system management, user verification, broadcast

---

## REAL-TIME FEATURES

### WebSocket Events (live, no polling)
| Event | Triggered When | Received By |
|-------|---------------|-------------|
| `emergency:new_request` | Patient creates emergency | Nearby donors |
| `emergency:donor_accepted` | Donor accepts | Patient (instantly) |
| `appointment:ai_flagged` | AI detects high no-show risk | Staff dashboard |
| `appointment:critical_triage` | RED/ORANGE symptom detected | Staff dashboard |
| `notification:new` | Any notification created | Target user |
| `system:announcement` | Admin broadcasts | All role users |
| `donor:location_changed` | Donor updates GPS | Staff dashboard |

---

## TROUBLESHOOTING

**"Network request failed":**
- Phone and computer must be on same Wi-Fi network
- Check IP in `mobile/src/utils/api.js` matches your computer's IP
- Confirm backend is running: `npm run dev`
- Windows: Allow port 5000 in firewall → Settings → Windows Defender Firewall → Allow app

**"MongoDB connection error":**
- Check MONGO_URI in `.env` is correct (no spaces)
- Atlas Network Access: confirm `0.0.0.0/0` is added
- Try your Atlas username/password directly in MongoDB Compass

**"Cannot find module":**
```bash
rm -rf node_modules
npm install
```

**Expo QR won't scan:**
- Press `w` in terminal to open web version for testing
- Try `npx expo start --tunnel` (uses ngrok, slower but works across networks)

**Location permission denied:**
- Settings → Apps → Expo Go → Permissions → Enable Location

---

## PROJECT STRUCTURE

```
healthcare-app/
├── backend/
│   ├── models/
│   │   ├── User.js              # Geospatial index, donor/patient fields
│   │   ├── Appointment.js       # AI prediction + triage storage
│   │   ├── EmergencyRequest.js  # Auto-code, timeline, composite scores
│   │   ├── Notification.js      # Priority + expiry
│   │   └── AuditLog.js
│   ├── routes/
│   │   ├── auth.js              # Register, Login, Profile, Change Password
│   │   ├── appointments.js      # Book + AI analysis, queue, flagged
│   │   ├── donors.js            # Go-live, geo-search, eligibility
│   │   ├── emergency.js         # Create, match, respond, fulfill
│   │   ├── notifications.js     # Read/unread management
│   │   ├── ai.js                # Predict, triage, analyze
│   │   ├── admin.js             # Stats, users, broadcast, analytics
│   │   └── healthCheck.js
│   ├── middleware/auth.js        # JWT + RBAC
│   ├── utils/
│   │   ├── aiEngine.js          # RF prediction + SHAP + triage + donor score
│   │   └── notifier.js          # Real-time + DB notifications
│   ├── server.js                # Express + Socket.io with 8 event types
│   └── .env.example
│
└── mobile/
    ├── src/
    │   ├── services/socket.js    # Socket.io client manager
    │   ├── context/AuthContext.js
    │   ├── navigation/AppNavigator.js  # Role-based routing
    │   ├── components/
    │   │   ├── ShapChart.js      # SHAP feature bar visualization
    │   │   ├── RiskMeter.js      # AI risk score display
    │   │   ├── TriageBadge.js    # 5-tier triage badge
    │   │   ├── GradientHeader.js, Card.js, PrimaryButton.js
    │   │   ├── FormInput.js, Badge.js
    │   ├── screens/
    │   │   ├── auth/             # Login (2-step), Register
    │   │   ├── patient/          # Home, BookAppointment, MyAppointments,
    │   │   │                     # VoiceBooking, EmergencyRequest
    │   │   ├── donor/            # DonorHome (live alerts)
    │   │   ├── staff/            # StaffDashboard (queue+SHAP+triage)
    │   │   ├── admin/            # AdminDashboard (users+broadcast)
    │   │   ├── NotificationsScreen.js
    │   │   └── ProfileScreen.js
    │   └── utils/                # api.js, colors.js, helpers.js
    ├── App.js
    └── babel.config.js
```

---

**Based on IEEE Paper:**
*"AI-Driven Unified Healthcare Emergency Intelligence System with No-Show Prediction and Real-Time Donor Matching"*
"# HealthCareApplication" 
"# HealthCareApplication" 
