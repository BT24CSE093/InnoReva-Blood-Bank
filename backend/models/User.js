const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  phone: { type: String, required: true },
  bloodGroup: { type: String, required: true },
  role: { type: String, enum: ['donor', 'receiver', 'admin', 'hospital', 'ngo', 'bloodbank'], default: 'donor' },
  location: { type: String, default: '' },
  lat: { type: Number, default: null },
  lng: { type: Number, default: null },
  lastDonation: { type: Date },
  totalDonations: { type: Number, default: 0 },
  isAvailable: { type: Boolean, default: true },
  verified: { type: Boolean, default: false },
  rating: { type: Number, default: 0 },
  joinedDate: { type: Date, default: Date.now },
  badges: [{ type: String }],
  fcmToken: { type: String } // For push notifications if needed later
}, { timestamps: true });

// Basic distance-based logic helper
userSchema.methods.calculateApproxDistance = function(targetLocation) {
  // Mock logic: Returns string distance based on random math for demonstration, 
  // replacing this with real geometry requires geoJSON points which might overcomplicate the current scope unless specified.
  if (this.location === targetLocation) return '0.5 km';
  return (Math.random() * 10 + 1).toFixed(1) + ' km';
};

module.exports = mongoose.model('User', userSchema);
