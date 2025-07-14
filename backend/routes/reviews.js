const express = require('express');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Property = require('../models/Property');
const auth = require('../middleware/auth');
const router = express.Router();

// Create review
router.post('/', auth, async (req, res) => {
  try {
    const { bookingId, propertyId, rating, comment } = req.body;

    // Check if booking exists and belongs to user
    const booking = await Booking.findById(bookingId);
    if (!booking || booking.guest.toString() !== req.user.userId) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if review already exists
    const existingReview = await Review.findOne({ booking: bookingId });
    if (existingReview) {
      return res
        .status(400)
        .json({ message: 'Review already exists for this booking' });
    }

    const review = new Review({
      booking: bookingId,
      property: propertyId,
      guest: req.user.userId,
      rating,
      comment,
    });

    await review.save();
    await review.populate('guest', 'firstName lastName');

    // Update property rating
    const propertyReviews = await Review.find({ property: propertyId });
    const avgRating =
      propertyReviews.reduce((sum, r) => sum + r.rating, 0) /
      propertyReviews.length;

    await Property.findByIdAndUpdate(propertyId, {
      rating: Math.round(avgRating * 10) / 10,
      reviewCount: propertyReviews.length,
    });

    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get reviews for a property
router.get('/property/:propertyId', async (req, res) => {
  try {
    const reviews = await Review.find({ property: req.params.propertyId })
      .populate('guest', 'firstName lastName')
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get user's reviews
router.get('/my-reviews', auth, async (req, res) => {
  try {
    const reviews = await Review.find({ guest: req.user.userId })
      .populate('property', 'title location')
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
