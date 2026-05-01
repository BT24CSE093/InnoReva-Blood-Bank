const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema({
  bloodGroup: { type: String, required: true, unique: true },
  units: { type: Number, default: 0 },
  trend: { type: String, enum: ['up', 'down', 'stable'], default: 'stable' }
}, { timestamps: true });

module.exports = mongoose.model('Inventory', inventorySchema);
