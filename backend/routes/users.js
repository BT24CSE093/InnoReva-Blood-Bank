const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { auth } = require('../middleware/auth');

// Haversine formula to compute distance in km between two lat/lng points
const haversine = (lat1, lng1, lat2, lng2) => {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2) ** 2 +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng/2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
};

// Truncate coordinates to 2dp (~1km precision) for privacy
const truncateCoord = (coord) => coord != null ? Math.round(coord * 100) / 100 : null;

// Get current user profile
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(user);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Update profile (including location lat/lng)
router.put('/me', auth, async (req, res) => {
  try {
    const updateData = { ...req.body };
    delete updateData.password;
    // Truncate coords for privacy
    if (updateData.lat != null) updateData.lat = truncateCoord(updateData.lat);
    if (updateData.lng != null) updateData.lng = truncateCoord(updateData.lng);
    const updatedUser = await User.findByIdAndUpdate(req.user.id, updateData, { new: true }).select('-password');
    res.json(updatedUser);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Search Donors (existing endpoint)
router.get('/search', auth, async (req, res) => {
  try {
    const { bloodGroup } = req.query;
    let query = { role: 'donor', isAvailable: true };
    if (bloodGroup) query.bloodGroup = bloodGroup;
    const donors = await User.find(query).select('-password');
    const me = await User.findById(req.user.id);
    const donorsWithDistance = donors.map(donor => {
      const d = donor.toObject();
      d.lat = truncateCoord(d.lat);
      d.lng = truncateCoord(d.lng);
      if (me && me.lat && me.lng && d.lat && d.lng) {
        d.distance = haversine(me.lat, me.lng, d.lat, d.lng).toFixed(1) + ' km';
      } else {
        d.distance = donor.calculateApproxDistance(me?.location || '');
      }
      return d;
    });
    res.json(donorsWithDistance);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /users/map-data - Returns all donors, hospitals on map with optional radius filter
// Query params: lat, lng, radius (km), roles (comma-separated e.g. donor,hospital)
router.get('/map-data', auth, async (req, res) => {
  try {
    const { lat, lng, radius, roles } = req.query;
    const userLat = parseFloat(lat);
    const userLng = parseFloat(lng);
    const radiusKm = parseFloat(radius) || 999;
    const roleFilter = roles ? roles.split(',') : ['donor', 'hospital', 'ngo', 'bloodbank'];

    const users = await User.find({ role: { $in: roleFilter } }).select('-password');

    const results = users
      .map(u => {
        const obj = u.toObject();
        // Truncate coords for privacy
        const safeLat = truncateCoord(obj.lat);
        const safeLng = truncateCoord(obj.lng);
        let distance = null;
        if (!isNaN(userLat) && !isNaN(userLng) && safeLat != null && safeLng != null) {
          distance = haversine(userLat, userLng, safeLat, safeLng);
        }
        return {
          id: obj._id,
          name: obj.name,
          role: obj.role,
          bloodGroup: obj.bloodGroup,
          location: obj.location,
          lat: safeLat,
          lng: safeLng,
          isAvailable: obj.isAvailable,
          verified: obj.verified,
          totalDonations: obj.totalDonations,
          distance: distance != null ? parseFloat(distance.toFixed(1)) : null,
        };
      })
      // Only include users who have coordinates
      .filter(u => u.lat != null && u.lng != null)
      // Filter by radius if user's lat/lng provided
      .filter(u => u.distance == null || u.distance <= radiusKm)
      // Sort by nearest first
      .sort((a, b) => (a.distance ?? 999) - (b.distance ?? 999));

    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
