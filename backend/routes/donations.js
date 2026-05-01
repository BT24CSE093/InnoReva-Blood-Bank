const express = require('express');
const router = express.Router();
const Donation = require('../models/Donation');
const { auth } = require('../middleware/auth');
const User = require('../models/User');

// Record a new donation
router.post('/', auth, async (req, res) => {
  try {
    const { hospital, units, bloodGroup } = req.body;
    
    const newDonation = new Donation({
      user: req.user.id,
      hospital, units, bloodGroup,
      status: 'Completed',
      certificate: true
    });

    const saved = await newDonation.save();
    
    // Update user stats
    await User.findByIdAndUpdate(req.user.id, {
      lastDonation: new Date(),
      $inc: { totalDonations: 1 }
    });

    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get user's donations
router.get('/my', auth, async (req, res) => {
  try {
    const donations = await Donation.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.json(donations);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
