const express = require('express');
const Booking = require('../models/Booking');
const Property = require('../models/Property');
const auth = require('../middleware/auth');
const router = express.Router();

// Create booking
router.post('/', auth, async (req, res) => {
  try {
    const { propertyId, checkIn, checkOut, guests, totalPrice } = req.body;

    // Check if property exists
    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    // Check for overlapping bookings
    const overlappingBooking = await Booking.findOne({
      property: propertyId,
      status: { $in: ['pending', 'confirmed'] },
      $or: [{ checkIn: { $lte: checkOut }, checkOut: { $gte: checkIn } }],
    });

    if (overlappingBooking) {
      return res
        .status(400)
        .json({ message: 'Property is not available for selected dates' });
    }

    const booking = new Booking({
      guest: req.user.userId,
      property: propertyId,
      checkIn,
      checkOut,
      guests,
      totalPrice,
    });

    await booking.save();
    await booking.populate([
      { path: 'property', select: 'title location images' },
      { path: 'guest', select: 'firstName lastName email' },
    ]);

    res.status(201).json(booking);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get user's bookings
router.get('/my-bookings', auth, async (req, res) => {
  try {
    const bookings = await Booking.find({ guest: req.user.userId })
      .populate('property', 'title location images')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get bookings for host's properties
router.get('/host-bookings', auth, async (req, res) => {
  try {
    const userProperties = await Property.find({ host: req.user.userId });
    const propertyIds = userProperties.map((p) => p._id);

    const bookings = await Booking.find({ property: { $in: propertyIds } })
      .populate([
        { path: 'property', select: 'title location' },
        { path: 'guest', select: 'firstName lastName email' },
      ])
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update booking status
router.put('/:id/status', auth, async (req, res) => {
  try {
    const { status } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if user is authorized to update this booking
    const userProperties = await Property.find({ host: req.user.userId });
    const propertyIds = userProperties.map((p) => p._id);

    if (
      booking.guest.toString() !== req.user.userId &&
      !propertyIds.includes(booking.property)
    ) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    booking.status = status;
    await booking.save();

    res.json(booking);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
