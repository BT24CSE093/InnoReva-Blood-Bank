const mongoose = require('mongoose');

const bloodRequestSchema = new mongoose.Schema({
  patientName: { type: String, required: true },
  bloodGroup: { type: String, required: true },
  quantity: { type: Number, required: true },
  hospital: { type: String, required: true },
  location: { type: String, required: true },
  lat: { type: Number, default: null },
  lng: { type: Number, default: null },
  urgency: { type: String, enum: ['Critical', 'Urgent', 'Normal'], default: 'Normal' },
  isEmergency: { type: Boolean, default: false }, // REQUIRED IMPROVEMENT 1
  status: { type: String, enum: ['Pending', 'Accepted', 'Completed', 'Rejected'], default: 'Pending' },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  requestedByRole: { type: String },
  contactPhone: { type: String, required: true },
  notes: { type: String },
  respondedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

module.exports = mongoose.model('BloodRequest', bloodRequestSchema);
