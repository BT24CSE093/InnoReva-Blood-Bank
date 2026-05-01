const mongoose = require('mongoose');
require('dotenv').config();
const User = require('./models/User');
const Request = require('./models/BloodRequest');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://admininnoreva1011_db_user:Vishal%401011@cluster0.vu2ycyk.mongodb.net/innoreva?appName=Cluster0';

async function check() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('--- Database Verification ---');

    const userCount = await User.countDocuments();
    const reqCount = await Request.countDocuments();
    
    console.log(`✅ Total Users stored: ${userCount}`);
    console.log(`✅ Total Requests stored: ${reqCount}`);

    const usersWithGeo = await User.countDocuments({ lat: { $ne: null } });
    console.log(`✅ Users with Geo-Coordinates (Live Map Data): ${usersWithGeo}`);

    if (usersWithGeo > 0) {
      console.log('\n--- Sample Live Map Data ---');
      const samples = await User.find({ lat: { $ne: null } }).limit(3);
      samples.forEach(u => {
        console.log(`📍 ${u.name} (${u.role}): ${u.location || 'N/A'} -> [${u.lat}, ${u.lng}]`);
      });
    }

    const inventory = await mongoose.model('Inventory', new mongoose.Schema({})).countDocuments();
    console.log(`✅ Inventory Records: ${inventory}`);

    process.exit(0);
  } catch (err) {
    console.error('❌ Error checking database:', err);
    process.exit(1);
  }
}

check();
