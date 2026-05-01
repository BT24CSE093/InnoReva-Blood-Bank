const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('./models/User');
const Request = require('./models/BloodRequest');
const Inventory = require('./models/Inventory');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://admininnoreva1011_db_user:Vishal%401011@cluster0.vu2ycyk.mongodb.net/innoreva?appName=Cluster0';

// Coords truncated to 2dp (~1km precision) for privacy
const COORDS = {
  mumbai_andheri:  { lat: 19.12, lng: 72.85, location: 'Andheri West, Mumbai' },
  mumbai_bandra:   { lat: 19.05, lng: 72.84, location: 'Bandra West, Mumbai' },
  mumbai_dadar:    { lat: 19.01, lng: 72.84, location: 'Dadar, Mumbai' },
  mumbai_tata:     { lat: 19.00, lng: 72.84, location: 'Parel, Mumbai' },
  delhi_connaught: { lat: 28.63, lng: 77.21, location: 'Connaught Place, Delhi' },
  delhi_saket:     { lat: 28.52, lng: 77.21, location: 'Saket, Delhi' },
  delhi_aiims:     { lat: 28.56, lng: 77.21, location: 'AIIMS, Delhi' },
  delhi_central:   { lat: 28.65, lng: 77.23, location: 'Central Delhi' },
};

const seedData = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to DB for seeding...');

    await User.deleteMany({});
    await Request.deleteMany({});
    await Inventory.deleteMany({});
    console.log('Cleared existing collections...');

    const salt = await bcrypt.genSalt(10);
    const pass = await bcrypt.hash('demo1234', salt);

    const users = await User.insertMany([
      // Donors (Mumbai)
      { name: 'Arjun Sharma', email: 'arjun@email.com', phone: '1234567890', bloodGroup: 'O+',
        password: pass, role: 'donor', verified: true, totalDonations: 8, isAvailable: true,
        ...COORDS.mumbai_andheri },
      { name: 'Vikram Singh', email: 'vikram@email.com', phone: '2222222222', bloodGroup: 'B+',
        password: pass, role: 'donor', verified: true, totalDonations: 5, isAvailable: true,
        ...COORDS.mumbai_bandra },
      { name: 'Ravi Kumar', email: 'ravi@email.com', phone: '5555555555', bloodGroup: 'A+',
        password: pass, role: 'donor', verified: false, totalDonations: 2, isAvailable: true,
        ...COORDS.mumbai_dadar },
      // Donors (Delhi)
      { name: 'Priya Verma', email: 'priya@email.com', phone: '3333333333', bloodGroup: 'O-',
        password: pass, role: 'donor', verified: true, totalDonations: 12, isAvailable: true,
        ...COORDS.delhi_connaught },
      { name: 'Anita Rao', email: 'anita@email.com', phone: '6666666666', bloodGroup: 'AB+',
        password: pass, role: 'donor', verified: true, totalDonations: 3, isAvailable: false,
        ...COORDS.delhi_saket },
      // Receiver
      { name: 'Sneha Patel', email: 'sneha@email.com', phone: '0987654321', bloodGroup: 'A-',
        password: pass, role: 'receiver', verified: true, ...COORDS.delhi_aiims },
      // Admins
      { name: 'Master Admin', email: 'admin@agon.com', phone: '9999999999', bloodGroup: 'AB+',
        password: pass, role: 'admin', location: 'Headquarters', verified: true },
      { name: 'Admin Desk', email: 'admin@innorevabb.com', phone: '1111111111', bloodGroup: 'AB+',
        password: pass, role: 'admin', location: 'Headquarters', verified: true },
      // Hospitals (shown on map as hospital markers)
      { name: 'Apollo Hospital Delhi', email: 'apollo.delhi@hospital.com', phone: '7777777771', bloodGroup: 'N/A',
        password: pass, role: 'hospital', verified: true, location: 'Saket, Delhi',
        lat: 28.52, lng: 77.21 },
      { name: 'Tata Memorial Mumbai', email: 'tata.memorial@hospital.com', phone: '7777777772', bloodGroup: 'N/A',
        password: pass, role: 'hospital', verified: true, location: 'Parel, Mumbai',
        lat: 19.00, lng: 72.84 },
      { name: 'AIIMS New Delhi', email: 'aiims@hospital.com', phone: '7777777773', bloodGroup: 'N/A',
        password: pass, role: 'hospital', verified: true, location: 'AIIMS, Delhi',
        lat: 28.56, lng: 77.21 },
      { name: 'Lilavati Hospital Mumbai', email: 'lilavati@hospital.com', phone: '7777777774', bloodGroup: 'N/A',
        password: pass, role: 'hospital', verified: true, location: 'Bandra West, Mumbai',
        lat: 19.05, lng: 72.82 },
    ]);
    console.log(`Created ${users.length} users...`);

    const inventoryData = [
      { bloodGroup: 'A+', units: 45, trend: 'up', lastUpdated: new Date() },
      { bloodGroup: 'O+', units: 60, trend: 'up', lastUpdated: new Date() },
      { bloodGroup: 'B+', units: 30, trend: 'stable', lastUpdated: new Date() },
      { bloodGroup: 'AB+', units: 15, trend: 'down', lastUpdated: new Date() },
      { bloodGroup: 'A-', units: 5, trend: 'down', lastUpdated: new Date() },
      { bloodGroup: 'O-', units: 2, trend: 'stable', lastUpdated: new Date() },
      { bloodGroup: 'B-', units: 8, trend: 'up', lastUpdated: new Date() },
      { bloodGroup: 'AB-', units: 4, trend: 'down', lastUpdated: new Date() },
    ];
    await Inventory.insertMany(inventoryData);
    console.log('Created Inventory...');

    const receiverId = users.find(u => u.role === 'receiver')._id;
    const reqData = [
      {
        requestedBy: receiverId, patientName: 'Sneha Patel', bloodGroup: 'A-', quantity: 2,
        hospital: 'Apollo Hospital, Delhi', location: 'Saket, Delhi', urgency: 'Critical',
        status: 'Pending', isEmergency: true, contactPhone: '0987654321',
        lat: 28.52, lng: 77.21
      },
      {
        requestedBy: receiverId, patientName: 'Rahul Kumar', bloodGroup: 'O+', quantity: 1,
        hospital: 'City Hospital, Delhi', location: 'Central Delhi', urgency: 'Normal',
        status: 'Accepted', isEmergency: false, contactPhone: '0987654321',
        lat: 28.65, lng: 77.23
      },
      {
        requestedBy: users[0]._id, patientName: 'Meera Sharma', bloodGroup: 'B+', quantity: 3,
        hospital: 'Tata Memorial, Mumbai', location: 'Parel, Mumbai', urgency: 'Urgent',
        status: 'Pending', isEmergency: false, contactPhone: '1234567890',
        lat: 19.00, lng: 72.84
      },
    ];
    await Request.insertMany(reqData);
    console.log('Created Blood Requests...');

    console.log('✅ Database seeding completely successful!');
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
};

seedData();
