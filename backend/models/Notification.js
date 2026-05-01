const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ['EMERGENCY', 'NORMAL', 'APPROVED', 'INFO'], default: 'NORMAL' }, // REQUIRED IMPROVEMENT 4
  isRead: { type: Boolean, default: false }, // REQUIRED IMPROVEMENT 4
  actionLabel: { type: String },
  actionType: { type: String },
  relatedRequestId: { type: mongoose.Schema.Types.ObjectId, ref: 'BloodRequest' }
}, { timestamps: true });

module.exports = mongoose.model('Notification', notificationSchema);
