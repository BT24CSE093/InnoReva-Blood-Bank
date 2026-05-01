const express = require('express');
const router = express.Router();
const BloodRequest = require('../models/BloodRequest');
const Notification = require('../models/Notification');
const { auth } = require('../middleware/auth');

// Create new blood request
router.post('/', auth, async (req, res) => {
  try {
    const { patientName, bloodGroup, quantity, hospital, location, urgency, isEmergency, contactPhone, notes, lat, lng } = req.body;
    
    const newRequest = new BloodRequest({
      patientName, bloodGroup, quantity, hospital, location, urgency, isEmergency, contactPhone, notes,
      lat: lat != null ? Math.round(lat * 100) / 100 : null,
      lng: lng != null ? Math.round(lng * 100) / 100 : null,
      requestedBy: req.user.id,
      requestedByRole: req.user.role
    });

    const saved = await newRequest.save();

    // Trigger Notification for nearby donors (simplified logic: send to all active donors for now)
    const User = require('../models/User');
    const donors = await User.find({ role: 'donor', isAvailable: true, bloodGroup: bloodGroup });
    const notifications = donors.map(donor => ({
      user: donor._id,
      title: isEmergency ? `EMERGENCY: ${bloodGroup} Blood Needed` : `New ${bloodGroup} Blood Request`,
      message: `${hospital} needs ${quantity} units of ${bloodGroup} blood.`,
      type: isEmergency ? 'EMERGENCY' : 'NORMAL',
      actionLabel: 'Respond',
      actionType: 'accept',
      relatedRequestId: saved._id
    }));
    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
    }

    res.status(201).json(saved);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/requests/emergency
router.get('/emergency', auth, async (req, res) => {
  try {
    const requests = await BloodRequest.find({ isEmergency: true, status: 'Pending' })
      .populate('requestedBy', 'name email phone')
      .sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get all requests
router.get('/', auth, async (req, res) => {
  try {
    const requests = await BloodRequest.find()
      .populate('requestedBy', 'name email phone')
      .sort({ isEmergency: -1, createdAt: -1 }); // Prioritize emergency
    res.json(requests);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get single request
router.get('/:id', auth, async (req, res) => {
  try {
    const request = await BloodRequest.findById(req.params.id)
      .populate('requestedBy', 'name phone')
      .populate('respondedBy', 'name phone');
    if (!request) return res.status(404).json({ message: 'Request not found' });
    res.json(request);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update request status (e.g. Accept request)
router.patch('/:id/status', auth, async (req, res) => {
  try {
    const { status } = req.body;
    const request = await BloodRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Not found' });

    request.status = status;
    if (status === 'Accepted') {
      request.respondedBy = req.user.id;
      
      // Notify the requester
      await Notification.create({
        user: request.requestedBy,
        title: 'Request Accepted \u2705',
        message: `Your ${request.bloodGroup} blood request has been accepted.`,
        type: 'APPROVED',
        relatedRequestId: request._id
      });
    }

    const updated = await request.save();
    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
