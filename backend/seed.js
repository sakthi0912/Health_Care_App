/**
 * Seed script - creates demo accounts for testing
 * Run: node seed.js
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/healthcare_db';

const demoUsers = [
  { name:'Alex Patient', email:'patient@demo.com', password:'demo123', role:'patient', phone:'+91 98765 00001', bloodType:'O+', age:32, weight:70 },
  { name:'Priya Donor', email:'donor@demo.com', password:'demo123', role:'donor', phone:'+91 98765 00002', bloodType:'A+', age:28, weight:60, isAvailable:true, donationCount:5, location:{ type:'Point', coordinates:[80.2707,13.0827]} },
  { name:'Dr. Rajan Staff', email:'staff@demo.com', password:'demo123', role:'staff', phone:'+91 98765 00003', age:40 },
  { name:'Admin User', email:'admin@demo.com', password:'demo123', role:'admin', phone:'+91 98765 00004', isVerified:true },
  { name:'Meera Lactating', email:'lactating@demo.com', password:'demo123', role:'donor', phone:'+91 98765 00005', bloodType:'B+', age:26, weight:55, isAvailable:true, isLactating:true, location:{ type:'Point', coordinates:[80.28,13.09]} },
];

async function seed() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB');
    for (const u of demoUsers) {
      const exists = await User.findOne({ email: u.email });
      if (!exists) { await User.create(u); console.log(`Created: ${u.email}`); }
      else { console.log(`Exists: ${u.email}`); }
    }
    console.log('\nDemo accounts ready:');
    console.log('  patient@demo.com / demo123  (Patient)');
    console.log('  donor@demo.com / demo123    (Donor)');
    console.log('  staff@demo.com / demo123    (Staff)');
    console.log('  admin@demo.com / demo123    (Admin)');
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err.message);
    process.exit(1);
  }
}

seed();
