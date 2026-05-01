const express = require('express');
const router = express.Router();
const Inventory = require('../models/Inventory');
const { auth, authorizeRoles } = require('../middleware/auth');

// Get inventory
router.get('/', auth, async (req, res) => {
  try {
    const items = await Inventory.find().sort({ bloodGroup: 1 });
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Admin update inventory
router.post('/', auth, authorizeRoles('admin', 'bloodbank', 'hospital'), async (req, res) => {
  try {
    const { bloodGroup, units, trend } = req.body;
    let inv = await Inventory.findOne({ bloodGroup });
    if (inv) {
      inv.units = units;
      if (trend) inv.trend = trend;
      await inv.save();
    } else {
      inv = new Inventory({ bloodGroup, units, trend });
      await inv.save();
    }
    res.json(inv);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
