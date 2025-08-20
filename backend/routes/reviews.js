const express = require('express');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Property = require('../models/Property');
const { auth } = require('../middleware/auth');
const { validateReview } = require('../middleware/validation');
const router = express.Router();

// Create review
router.post('/', auth, validateReview, async (req, res) => {
  try {
    const { bookingId, propertyId, rating, comment } = req.body;

    // Check if booking exists and belongs to user
    const booking = await Booking.findById(bookingId);
    if (!booking || booking.guest.toString() !== req.user._id) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if booking is completed
    if (booking.status !== 'completed') {
      return res.status(400).json({
        message: 'Can only review completed bookings',
      });
    }

    // Check if review already exists
    const existingReview = await Review.findOne({ booking: bookingId });
    if (existingReview) {
      return res.status(400).json({
        message: 'Review already exists for this booking',
      });
    }

    const review = new Review({
      booking: bookingId,
      property: propertyId,
      guest: req.user._id,
      rating,
      comment,
    });

    await review.save();
    await review.populate('guest', 'firstName lastName avatar');

    // Update property rating
    await updatePropertyRating(propertyId);

    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get reviews for a property
router.get('/property/:propertyId', async (req, res) => {
  try {
    const { page = 1, limit = 10, sort = 'newest', rating } = req.query;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = { property: req.params.propertyId };
    if (rating && rating !== 'all') {
      filter.rating = parseInt(rating);
    }

    // Build sort
    let sortObj = {};
    switch (sort) {
      case 'newest':
        sortObj = { createdAt: -1 };
        break;
      case 'oldest':
        sortObj = { createdAt: 1 };
        break;
      case 'highest':
        sortObj = { rating: -1, createdAt: -1 };
        break;
      case 'lowest':
        sortObj = { rating: 1, createdAt: -1 };
        break;
      default:
        sortObj = { createdAt: -1 };
    }

    const reviews = await Review.find(filter)
      .populate('guest', 'firstName lastName avatar')
      .sort(sortObj)
      .skip(skip)
      .limit(parseInt(limit));

    const total = await Review.countDocuments(filter);

    res.json({
      reviews,
      pagination: {
        page: parseInt(page),
        pages: Math.ceil(total / limit),
        total,
        hasMore: skip + reviews.length < total,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get user's reviews
router.get('/my-reviews', auth, async (req, res) => {
  try {
    const reviews = await Review.find({ guest: req.user._id })
      .populate('property', 'title location images')
      .populate('booking', 'checkIn checkOut')
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get rating breakdown for a property
router.get('/property/:propertyId/breakdown', async (req, res) => {
  try {
    const propertyId = req.params.propertyId;

    const breakdown = await Review.aggregate([
      { $match: { property: propertyId } },
      {
        $group: {
          _id: '$rating',
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: -1 } },
    ]);

    // Convert to object format
    const result = {};
    [5, 4, 3, 2, 1].forEach((rating) => {
      const item = breakdown.find((b) => b._id === rating);
      result[rating] = item ? item.count : 0;
    });

    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get review statistics for a property
router.get('/property/:propertyId/stats', async (req, res) => {
  try {
    const propertyId = req.params.propertyId;

    const stats = await Review.aggregate([
      { $match: { property: propertyId } },
      {
        $group: {
          _id: null,
          totalReviews: { $sum: 1 },
          averageRating: { $avg: '$rating' },
          ratingDistribution: {
            $push: '$rating',
          },
        },
      },
    ]);

    if (stats.length === 0) {
      return res.json({
        totalReviews: 0,
        averageRating: 0,
        ratingDistribution: {},
      });
    }

    const result = stats[0];

    // Calculate rating distribution
    const distribution = {};
    [1, 2, 3, 4, 5].forEach((rating) => {
      distribution[rating] = result.ratingDistribution.filter(
        (r) => r === rating
      ).length;
    });

    res.json({
      totalReviews: result.totalReviews,
      averageRating: Math.round(result.averageRating * 10) / 10,
      ratingDistribution: distribution,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Check if user can review a booking
router.get('/can-review/:bookingId', auth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.bookingId);

    if (!booking || booking.guest.toString() !== req.user._id) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    if (booking.status !== 'completed') {
      return res.json({
        canReview: false,
        reason: 'Booking must be completed to leave a review',
      });
    }

    const existingReview = await Review.findOne({
      booking: req.params.bookingId,
    });
    if (existingReview) {
      return res.json({
        canReview: false,
        reason: 'Review already exists for this booking',
        existingReview: existingReview._id,
      });
    }

    res.json({
      canReview: true,
      booking: {
        _id: booking._id,
        checkIn: booking.checkIn,
        checkOut: booking.checkOut,
        property: booking.property,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Report a review
router.post('/:reviewId/report', auth, async (req, res) => {
  try {
    const { reason } = req.body;
    const reviewId = req.params.reviewId;

    if (!reason || reason.trim().length === 0) {
      return res.status(400).json({ message: 'Report reason is required' });
    }

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Don't allow users to report their own reviews
    if (review.guest.toString() === req.user._id) {
      return res.status(400).json({ message: 'Cannot report your own review' });
    }

    // In a real application, you would save this report to a separate collection
    // For now, we'll just log it and return success
    console.log(
      `Review ${reviewId} reported by user ${req.user._id} for reason: ${reason}`
    );

    // You could implement a ReviewReport model here
    // const report = new ReviewReport({
    //   review: reviewId,
    //   reportedBy: req.user._id,
    //   reason,
    //   status: 'pending'
    // });
    // await report.save();

    res.json({ message: 'Review reported successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update a review (optional - allow users to edit their reviews within a time limit)
router.put('/:reviewId', auth, async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const reviewId = req.params.reviewId;

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Check if review belongs to user
    if (review.guest.toString() !== req.user._id) {
      return res
        .status(403)
        .json({ message: 'Not authorized to edit this review' });
    }

    // Check if review is within edit window (e.g., 24 hours)
    const editWindow = 24 * 60 * 60 * 1000; // 24 hours in milliseconds
    const reviewAge = Date.now() - review.createdAt.getTime();

    if (reviewAge > editWindow) {
      return res.status(400).json({
        message: 'Review can only be edited within 24 hours of creation',
      });
    }

    // Update review
    if (rating !== undefined) review.rating = rating;
    if (comment !== undefined) review.comment = comment;

    await review.save();
    await review.populate('guest', 'firstName lastName avatar');

    // Update property rating
    await updatePropertyRating(review.property);

    res.json(review);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete a review (admin only or within time limit)
router.delete('/:reviewId', auth, async (req, res) => {
  try {
    const reviewId = req.params.reviewId;

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ message: 'Review not found' });
    }

    // Check permissions
    const isOwner = review.guest.toString() === req.user._id;
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res
        .status(403)
        .json({ message: 'Not authorized to delete this review' });
    }

    // If user is owner, check edit window
    if (isOwner && !isAdmin) {
      const editWindow = 24 * 60 * 60 * 1000; // 24 hours
      const reviewAge = Date.now() - review.createdAt.getTime();

      if (reviewAge > editWindow) {
        return res.status(400).json({
          message: 'Review can only be deleted within 24 hours of creation',
        });
      }
    }

    await Review.findByIdAndDelete(reviewId);

    // Update property rating
    await updatePropertyRating(review.property);

    res.json({ message: 'Review deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get bookings that can be reviewed (completed bookings without reviews)
router.get('/reviewable-bookings', auth, async (req, res) => {
  try {
    // Find completed bookings for the user that don't have reviews yet
    const completedBookings = await Booking.find({
      guest: req.user._id,
      status: 'completed',
    })
      .populate('property', 'title location images')
      .sort({ checkOut: -1 }); // Most recent first

    // Get reviews already written by this user
    const existingReviews = await Review.find({
      guest: req.user._id,
    }).select('booking');

    const reviewedBookingIds = existingReviews.map((review) =>
      review.booking.toString()
    );

    // Filter out bookings that already have reviews
    const reviewableBookings = completedBookings.filter(
      (booking) => !reviewedBookingIds.includes(booking._id.toString())
    );

    res.json(reviewableBookings);
  } catch (error) {
    console.error('Error fetching reviewable bookings:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message,
    });
  }
});

// Check if a specific booking can be reviewed
router.get('/can-review/:bookingId', auth, async (req, res) => {
  try {
    const { bookingId } = req.params;

    // Check if booking exists and belongs to user
    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({
        canReview: false,
        reason: 'Booking not found',
      });
    }

    if (booking.guest.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        canReview: false,
        reason: 'Not authorized to review this booking',
      });
    }

    // Check if booking is completed
    if (booking.status !== 'completed') {
      return res.status(400).json({
        canReview: false,
        reason: 'Can only review completed bookings',
      });
    }

    // Check if review already exists
    const existingReview = await Review.findOne({ booking: bookingId });
    if (existingReview) {
      return res.status(400).json({
        canReview: false,
        reason: 'Review already exists for this booking',
      });
    }

    // Check if booking is too old (optional - e.g., can only review within 1 year)
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

    if (booking.checkOut < oneYearAgo) {
      return res.status(400).json({
        canReview: false,
        reason: 'Booking is too old to review (must be within 1 year)',
      });
    }

    res.json({
      canReview: true,
      reason: 'Booking can be reviewed',
    });
  } catch (error) {
    console.error('Error checking review eligibility:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message,
    });
  }
});

// Helper function to update property rating
async function updatePropertyRating(propertyId) {
  try {
    const reviews = await Review.find({ property: propertyId });

    if (reviews.length === 0) {
      await Property.findByIdAndUpdate(propertyId, {
        rating: 0,
        reviewCount: 0,
      });
      return;
    }

    const avgRating =
      reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;

    await Property.findByIdAndUpdate(propertyId, {
      rating: Math.round(avgRating * 10) / 10,
      reviewCount: reviews.length,
    });
  } catch (error) {
    console.error('Error updating property rating:', error);
  }
}

module.exports = router;
