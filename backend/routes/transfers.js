const express = require('express');
const router = express.Router();
const Transfer = require('../models/Transfer');
const Inventory = require('../models/Inventory');
const { auth, authorizeRoles } = require('../middleware/auth');

// Get all transfers (Admin/Hospital only)
router.get('/', auth, async (req, res) => {
  try {
    const q = req.user.role === 'admin' ? {} : { $or: [{ from: req.user.id }, { to: req.user.id }] };
    const transfers = await Transfer.find(q)
      .populate('from', 'name')
      .populate('to', 'name')
      .sort({ createdAt: -1 });
    res.json(transfers);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Create a transfer request
router.post('/', auth, authorizeRoles('admin', 'hospital'), async (req, res) => {
  try {
    const { bloodGroup, units, from, to, urgency, notes } = req.body;
    
    // Check if sender has enough stock (if not admin)
    if (req.user.role !== 'admin') {
      const inv = await Inventory.findOne({ bloodGroup });
      if (!inv || inv.units < units) {
        return res.status(400).json({ message: 'Insufficient blood units in inventory' });
      }
    }

    const transfer = new Transfer({
      bloodGroup,
      units,
      from: from || req.user.id,
      to,
      urgency,
      notes,
      status: 'Pending'
    });

    await transfer.save();
    res.json(transfer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update transfer status
router.patch('/:id/status', auth, async (req, res) => {
  try {
    const { status } = req.body;
    const transfer = await Transfer.findById(req.params.id);
    if (!transfer) return res.status(404).json({ message: 'Transfer not found' });

    transfer.status = status;

    // If completed, update inventory for both parties
    if (status === 'Completed') {
      // Deduct from sender
      await Inventory.findOneAndUpdate(
         { bloodGroup: transfer.bloodGroup },
         { $inc: { units: -transfer.units } },
         { upsert: true }
      );
      // Add to receiver
      // (Simplified: in a real multi-entity system, each hospital has its own inventory model. 
      // For this app, we have a centralized inventory, so we'll just track the flow)
      console.log(`Transfer ${transfer._id} completed: ${transfer.units} units of ${transfer.bloodGroup} moved.`);
    }

    await transfer.save();
    res.json(transfer);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
