const express = require('express');
const User = require('../models/User');
const Property = require('../models/Property');
const Booking = require('../models/Booking');
const Transaction = require('../models/Transaction');
const Payout = require('../models/Payout');
const Review = require('../models/Review');
const {
  adminAuth,
  adminUserManagement,
  adminPropertyManagement,
  adminBookingManagement,
  adminPayoutManagement,
  adminPlatformSettings,
} = require('../middleware/admin');

const router = express.Router();

// ===== USER MANAGEMENT ROUTES =====

// Get all users with pagination and filtering
router.get('/users', adminAuth, adminUserManagement, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      role,
      isHost,
      verificationStatus,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    // Build query
    const query = {};
    if (role) query.role = role;
    if (isHost !== undefined) query.isHost = isHost === 'true';
    if (verificationStatus) query.verificationStatus = verificationStatus;
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }

    // Sort configuration
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    // Execute query with pagination
    const users = await User.find(query)
      .select('-password -passwordResetToken -emailConfirmationToken')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .exec();

    const total = await User.countDocuments(query);

    res.json({
      users,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalUsers: total,
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    console.error('Admin get users error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get single user details
router.get(
  '/users/:userId',
  adminAuth,
  adminUserManagement,
  async (req, res) => {
    try {
      const user = await User.findById(req.params.userId).select(
        '-password -passwordResetToken -emailConfirmationToken'
      );

      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      // Get user's properties count
      const propertiesCount = await Property.countDocuments({ host: user._id });

      // Get user's booking history
      const bookingsAsGuest = await Booking.countDocuments({ guest: user._id });
      const bookingsAsHost = await Booking.countDocuments({
        property: {
          $in: await Property.find({ host: user._id }).select('_id'),
        },
      });

      // Get user's transaction summary
      const transactionSummary = await Transaction.aggregate([
        { $match: { $or: [{ guest: user._id }, { host: user._id }] } },
        {
          $group: {
            _id: null,
            totalSpent: {
              $sum: { $cond: [{ $eq: ['$guest', user._id] }, '$amount', 0] },
            },
            totalEarned: {
              $sum: {
                $cond: [{ $eq: ['$host', user._id] }, '$hostEarnings', 0],
              },
            },
            transactionCount: { $sum: 1 },
          },
        },
      ]);

      res.json({
        user,
        stats: {
          propertiesCount,
          bookingsAsGuest,
          bookingsAsHost,
          transactions: transactionSummary[0] || {
            totalSpent: 0,
            totalEarned: 0,
            transactionCount: 0,
          },
        },
      });
    } catch (error) {
      console.error('Admin get user error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// Update user details
router.put(
  '/users/:userId',
  adminAuth,
  adminUserManagement,
  async (req, res) => {
    try {
      const { userId } = req.params;
      const allowedUpdates = [
        'firstName',
        'lastName',
        'email',
        'phone',
        'isHost',
        'role',
        'verificationStatus',
        'isEmailConfirmed',
      ];

      const updates = {};
      Object.keys(req.body).forEach((key) => {
        if (allowedUpdates.includes(key)) {
          updates[key] = req.body[key];
        }
      });

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ message: 'No valid updates provided' });
      }

      const user = await User.findByIdAndUpdate(userId, updates, {
        new: true,
        runValidators: true,
      }).select('-password -passwordResetToken -emailConfirmationToken');

      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      res.json({ message: 'User updated successfully', user });
    } catch (error) {
      console.error('Admin update user error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// Deactivate/activate user account
router.patch(
  '/users/:userId/status',
  adminAuth,
  adminUserManagement,
  async (req, res) => {
    try {
      const { userId } = req.params;
      const { action } = req.body; // 'activate' or 'deactivate'

      if (!['activate', 'deactivate'].includes(action)) {
        return res
          .status(400)
          .json({ message: 'Invalid action. Use "activate" or "deactivate"' });
      }

      const updates = {
        isActive: action === 'activate',
        ...(action === 'deactivate' && {
          lockUntil: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
        }), // Lock for 1 year
        ...(action === 'activate' && {
          $unset: { lockUntil: 1, loginAttempts: 1 },
        }),
      };

      const user = await User.findByIdAndUpdate(userId, updates, {
        new: true,
      }).select('-password -passwordResetToken -emailConfirmationToken');

      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      res.json({
        message: `User ${action}d successfully`,
        user,
      });
    } catch (error) {
      console.error('Admin user status error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// ===== PROPERTY MANAGEMENT ROUTES =====

// Get all properties with filtering
router.get(
  '/properties',
  adminAuth,
  adminPropertyManagement,
  async (req, res) => {
    try {
      const {
        page = 1,
        limit = 20,
        propertyType,
        isActive,
        isArchived,
        search,
        hostId,
        sortBy = 'createdAt',
        sortOrder = 'desc',
      } = req.query;

      // Build query
      const query = {};
      if (propertyType) query.propertyType = propertyType;
      if (isActive !== undefined) query.isActive = isActive === 'true';
      if (isArchived !== undefined) query.isArchived = isArchived === 'true';
      if (hostId) query.host = hostId;
      if (search) {
        query.$or = [
          { title: { $regex: search, $options: 'i' } },
          { description: { $regex: search, $options: 'i' } },
          { 'location.city': { $regex: search, $options: 'i' } },
          { 'location.address': { $regex: search, $options: 'i' } },
        ];
      }

      // Sort configuration
      const sort = {};
      sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

      const properties = await Property.find(query)
        .populate('host', 'firstName lastName email')
        .sort(sort)
        .limit(limit * 1)
        .skip((page - 1) * limit);

      const total = await Property.countDocuments(query);

      res.json({
        properties,
        pagination: {
          currentPage: parseInt(page),
          totalPages: Math.ceil(total / limit),
          totalProperties: total,
          hasNext: page * limit < total,
          hasPrev: page > 1,
        },
      });
    } catch (error) {
      console.error('Admin get properties error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// Get single property details
router.get(
  '/properties/:propertyId',
  adminAuth,
  adminPropertyManagement,
  async (req, res) => {
    try {
      const property = await Property.findById(req.params.propertyId).populate(
        'host',
        'firstName lastName email phone bankDetails'
      );

      if (!property) {
        return res.status(404).json({ message: 'Property not found' });
      }

      // Get property booking statistics
      const bookingStats = await Booking.aggregate([
        { $match: { property: property._id } },
        {
          $group: {
            _id: null,
            totalBookings: { $sum: 1 },
            completedBookings: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
            },
            cancelledBookings: {
              $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] },
            },
            totalRevenue: { $sum: '$totalPrice' },
          },
        },
      ]);

      // Get recent reviews
      const recentReviews = await Review.find({ property: property._id })
        .populate('guest', 'firstName lastName')
        .sort({ createdAt: -1 })
        .limit(5);

      res.json({
        property,
        stats: bookingStats[0] || {
          totalBookings: 0,
          completedBookings: 0,
          cancelledBookings: 0,
          totalRevenue: 0,
        },
        recentReviews,
      });
    } catch (error) {
      console.error('Admin get property error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// Update property status
router.patch(
  '/properties/:propertyId/status',
  adminAuth,
  adminPropertyManagement,
  async (req, res) => {
    try {
      const { propertyId } = req.params;
      const { action } = req.body; // 'activate', 'deactivate', 'archive', 'restore'

      if (!['activate', 'deactivate', 'archive', 'restore'].includes(action)) {
        return res.status(400).json({
          message:
            'Invalid action. Use "activate", "deactivate", "archive", or "restore"',
        });
      }

      let updates = {};
      switch (action) {
        case 'activate':
          updates = { isActive: true, isArchived: false };
          break;
        case 'deactivate':
          updates = { isActive: false };
          break;
        case 'archive':
          updates = {
            isActive: false,
            isArchived: true,
            archivedAt: new Date(),
          };
          break;
        case 'restore':
          updates = {
            isActive: true,
            isArchived: false,
            $unset: { archivedAt: 1 },
          };
          break;
      }

      const property = await Property.findByIdAndUpdate(propertyId, updates, {
        new: true,
      }).populate('host', 'firstName lastName email');

      if (!property) {
        return res.status(404).json({ message: 'Property not found' });
      }

      res.json({
        message: `Property ${action}d successfully`,
        property,
      });
    } catch (error) {
      console.error('Admin property status error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// ===== BOOKING MANAGEMENT ROUTES =====

// Get all bookings with filtering
router.get('/bookings', adminAuth, adminBookingManagement, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      paymentStatus,
      guestId,
      propertyId,
      dateFrom,
      dateTo,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    // Build query
    const query = {};
    if (status) query.status = status;
    if (paymentStatus) query.paymentStatus = paymentStatus;
    if (guestId) query.guest = guestId;
    if (propertyId) query.property = propertyId;
    if (dateFrom || dateTo) {
      query.checkIn = {};
      if (dateFrom) query.checkIn.$gte = new Date(dateFrom);
      if (dateTo) query.checkIn.$lte = new Date(dateTo);
    }

    // Sort configuration
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const bookings = await Booking.find(query)
      .populate('guest', 'firstName lastName email')
      .populate('property', 'title location.city location.address host')
      .populate('property.host', 'firstName lastName email')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Booking.countDocuments(query);

    res.json({
      bookings,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalBookings: total,
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    console.error('Admin get bookings error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get single booking details
router.get(
  '/bookings/:bookingId',
  adminAuth,
  adminBookingManagement,
  async (req, res) => {
    try {
      const booking = await Booking.findById(req.params.bookingId)
        .populate('guest', 'firstName lastName email phone')
        .populate('property', 'title location host')
        .populate('property.host', 'firstName lastName email phone')
        .populate('statusHistory.changedBy', 'firstName lastName');

      if (!booking) {
        return res.status(404).json({ message: 'Booking not found' });
      }

      // Get related transactions
      const transactions = await Transaction.find({
        booking: booking._id,
      }).sort({ createdAt: -1 });

      // Get reviews for this booking
      const review = await Review.findOne({ booking: booking._id }).populate(
        'guest',
        'firstName lastName'
      );

      res.json({
        booking,
        transactions,
        review,
      });
    } catch (error) {
      console.error('Admin get booking error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// Update booking status
router.patch(
  '/bookings/:bookingId/status',
  adminAuth,
  adminBookingManagement,
  async (req, res) => {
    try {
      const { bookingId } = req.params;
      const { status, reason } = req.body;

      const validStatuses = [
        'pending',
        'confirmed',
        'checked-in',
        'completed',
        'cancelled',
      ];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          message: 'Invalid status',
          validStatuses,
        });
      }

      const booking = await Booking.findById(bookingId);
      if (!booking) {
        return res.status(404).json({ message: 'Booking not found' });
      }

      // Use the booking's updateStatus method
      await booking.updateStatus(
        status,
        req.user._id,
        reason || `Admin updated status to ${status}`
      );

      const updatedBooking = await Booking.findById(bookingId)
        .populate('guest', 'firstName lastName email')
        .populate('property', 'title location.city');

      res.json({
        message: 'Booking status updated successfully',
        booking: updatedBooking,
      });
    } catch (error) {
      console.error('Admin booking status error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// Get booking analytics
router.get(
  '/bookings/analytics/summary',
  adminAuth,
  adminBookingManagement,
  async (req, res) => {
    try {
      const { dateFrom, dateTo } = req.query;
      const dateQuery = {};
      if (dateFrom) dateQuery.$gte = new Date(dateFrom);
      if (dateTo) dateQuery.$lte = new Date(dateTo);

      const matchQuery =
        Object.keys(dateQuery).length > 0 ? { createdAt: dateQuery } : {};

      const analytics = await Booking.aggregate([
        { $match: matchQuery },
        {
          $group: {
            _id: null,
            totalBookings: { $sum: 1 },
            pendingBookings: {
              $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
            },
            confirmedBookings: {
              $sum: { $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0] },
            },
            completedBookings: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
            },
            cancelledBookings: {
              $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] },
            },
            totalRevenue: { $sum: '$totalPrice' },
            averageBookingValue: { $avg: '$totalPrice' },
          },
        },
      ]);

      res.json(
        analytics[0] || {
          totalBookings: 0,
          pendingBookings: 0,
          confirmedBookings: 0,
          completedBookings: 0,
          cancelledBookings: 0,
          totalRevenue: 0,
          averageBookingValue: 0,
        }
      );
    } catch (error) {
      console.error('Admin booking analytics error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// ===== PAYOUT MANAGEMENT ROUTES =====

// Get all payouts with filtering
router.get('/payouts', adminAuth, adminPayoutManagement, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      status,
      hostId,
      dateFrom,
      dateTo,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = req.query;

    // Build query
    const query = {};
    if (status) query.status = status;
    if (hostId) query.host = hostId;
    if (dateFrom || dateTo) {
      query.createdAt = {};
      if (dateFrom) query.createdAt.$gte = new Date(dateFrom);
      if (dateTo) query.createdAt.$lte = new Date(dateTo);
    }

    // Sort configuration
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const payouts = await Payout.find(query)
      .populate('host', 'firstName lastName email bankDetails')
      .populate('booking', 'checkIn checkOut totalPrice')
      .populate('property', 'title location.city')
      .sort(sort)
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Payout.countDocuments(query);

    res.json({
      payouts,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalPayouts: total,
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    console.error('Admin get payouts error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get pending payouts
router.get(
  '/payouts/pending',
  adminAuth,
  adminPayoutManagement,
  async (req, res) => {
    try {
      const pendingPayouts = await Payout.findEligiblePayouts();

      res.json({
        count: pendingPayouts.length,
        payouts: pendingPayouts,
      });
    } catch (error) {
      console.error('Admin get pending payouts error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// Approve/process single payout
router.post(
  '/payouts/:payoutId/process',
  adminAuth,
  adminPayoutManagement,
  async (req, res) => {
    try {
      const { payoutId } = req.params;
      const { notes } = req.body;

      const payout = await Payout.findById(payoutId).populate(
        'host',
        'firstName lastName email bankDetails'
      );

      if (!payout) {
        return res.status(404).json({ message: 'Payout not found' });
      }

      if (payout.status !== 'eligible') {
        return res.status(400).json({
          message: 'Payout is not eligible for processing',
          currentStatus: payout.status,
        });
      }

      // Mark as processing and add admin info
      payout.status = 'processing';
      payout.processedBy = req.user._id;
      payout.processedDate = new Date();
      if (notes) payout.notes = notes;

      await payout.save();

      // Here you would integrate with your Paystack service
      // For now, we'll simulate the processing
      const transferData = await payout.processWithPaystack();

      res.json({
        message: 'Payout processing initiated',
        payout,
        transferData,
      });
    } catch (error) {
      console.error('Admin process payout error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// Batch process multiple payouts
router.post(
  '/payouts/batch-process',
  adminAuth,
  adminPayoutManagement,
  async (req, res) => {
    try {
      const { payoutIds, notes } = req.body;

      if (!Array.isArray(payoutIds) || payoutIds.length === 0) {
        return res
          .status(400)
          .json({ message: 'Payout IDs array is required' });
      }

      // Process batch update
      const result = await Payout.batchProcess(payoutIds, req.user._id);

      // Add notes to each payout if provided
      if (notes) {
        await Payout.updateMany(
          { _id: { $in: payoutIds } },
          { $set: { notes } }
        );
      }

      res.json({
        message: `${result.modifiedCount} payouts processed successfully`,
        processedCount: result.modifiedCount,
      });
    } catch (error) {
      console.error('Admin batch process payouts error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// Hold payout
router.post(
  '/payouts/:payoutId/hold',
  adminAuth,
  adminPayoutManagement,
  async (req, res) => {
    try {
      const { payoutId } = req.params;
      const { reason, holdUntil } = req.body;

      if (!reason) {
        return res.status(400).json({ message: 'Hold reason is required' });
      }

      const payout = await Payout.findById(payoutId);
      if (!payout) {
        return res.status(404).json({ message: 'Payout not found' });
      }

      await payout.holdPayout(
        reason,
        holdUntil ? new Date(holdUntil) : undefined
      );

      res.json({
        message: 'Payout placed on hold successfully',
        payout,
      });
    } catch (error) {
      console.error('Admin hold payout error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// Release payout from hold
router.post(
  '/payouts/:payoutId/release',
  adminAuth,
  adminPayoutManagement,
  async (req, res) => {
    try {
      const { payoutId } = req.params;

      const payout = await Payout.findById(payoutId);
      if (!payout) {
        return res.status(404).json({ message: 'Payout not found' });
      }

      await payout.releaseFromHold();

      res.json({
        message: 'Payout released from hold successfully',
        payout,
      });
    } catch (error) {
      console.error('Admin release payout error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// Get payout analytics
router.get(
  '/payouts/analytics/summary',
  adminAuth,
  adminPayoutManagement,
  async (req, res) => {
    try {
      const { dateFrom, dateTo } = req.query;
      const dateQuery = {};
      if (dateFrom) dateQuery.$gte = new Date(dateFrom);
      if (dateTo) dateQuery.$lte = new Date(dateTo);

      const matchQuery =
        Object.keys(dateQuery).length > 0 ? { createdAt: dateQuery } : {};

      const analytics = await Payout.aggregate([
        { $match: matchQuery },
        {
          $group: {
            _id: null,
            totalPayouts: { $sum: 1 },
            pendingPayouts: {
              $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
            },
            completedPayouts: {
              $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
            },
            failedPayouts: {
              $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] },
            },
            totalPayoutAmount: { $sum: '$netAmount' },
            totalCommissionEarned: { $sum: '$platformCommission.amount' },
            averagePayoutAmount: { $avg: '$netAmount' },
          },
        },
      ]);

      // Get monthly breakdown
      const monthlyStats = await Payout.getMonthlyStats();

      res.json({
        summary: analytics[0] || {
          totalPayouts: 0,
          pendingPayouts: 0,
          completedPayouts: 0,
          failedPayouts: 0,
          totalPayoutAmount: 0,
          totalCommissionEarned: 0,
          averagePayoutAmount: 0,
        },
        monthlyBreakdown: monthlyStats,
      });
    } catch (error) {
      console.error('Admin payout analytics error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// ===== PLATFORM SETTINGS ROUTES =====

// Platform settings schema (you might want to create a separate Settings model)
const platformSettings = {
  commissionRate: 0.1, // 10% default
  paymentProcessingRate: 0.025, // 2.5%
  fixedFee: 100, // ₦1 in kobo
  autoPayoutEnabled: true,
  payoutDelayHours: 24,
  maxRetryAttempts: 3,
};

// Get current platform settings
router.get('/settings', adminAuth, adminPlatformSettings, async (req, res) => {
  try {
    // In a real implementation, you'd fetch this from a Settings model or database
    res.json({
      settings: platformSettings,
      lastUpdated: new Date(),
    });
  } catch (error) {
    console.error('Admin get settings error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update platform commission rate
router.put(
  '/settings/commission',
  adminAuth,
  adminPlatformSettings,
  async (req, res) => {
    try {
      const { commissionRate } = req.body;

      if (
        typeof commissionRate !== 'number' ||
        commissionRate < 0 ||
        commissionRate > 1
      ) {
        return res.status(400).json({
          message:
            'Commission rate must be a number between 0 and 1 (0% to 100%)',
        });
      }

      // Update the platform settings
      platformSettings.commissionRate = commissionRate;

      // In a real implementation, you'd save this to a Settings model
      // await Settings.updateOne({}, { commissionRate }, { upsert: true });

      res.json({
        message: 'Commission rate updated successfully',
        newCommissionRate: commissionRate,
        percentageRate: `${(commissionRate * 100).toFixed(1)}%`,
      });
    } catch (error) {
      console.error('Admin update commission error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// Update payment processing settings
router.put(
  '/settings/payment-processing',
  adminAuth,
  adminPlatformSettings,
  async (req, res) => {
    try {
      const { paymentProcessingRate, fixedFee } = req.body;

      const updates = {};

      if (paymentProcessingRate !== undefined) {
        if (
          typeof paymentProcessingRate !== 'number' ||
          paymentProcessingRate < 0 ||
          paymentProcessingRate > 1
        ) {
          return res.status(400).json({
            message: 'Payment processing rate must be a number between 0 and 1',
          });
        }
        updates.paymentProcessingRate = paymentProcessingRate;
        platformSettings.paymentProcessingRate = paymentProcessingRate;
      }

      if (fixedFee !== undefined) {
        if (typeof fixedFee !== 'number' || fixedFee < 0) {
          return res.status(400).json({
            message: 'Fixed fee must be a non-negative number',
          });
        }
        updates.fixedFee = fixedFee;
        platformSettings.fixedFee = fixedFee;
      }

      res.json({
        message: 'Payment processing settings updated successfully',
        updates,
      });
    } catch (error) {
      console.error('Admin update payment processing error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// Update payout settings
router.put(
  '/settings/payouts',
  adminAuth,
  adminPlatformSettings,
  async (req, res) => {
    try {
      const { autoPayoutEnabled, payoutDelayHours, maxRetryAttempts } =
        req.body;

      const updates = {};

      if (autoPayoutEnabled !== undefined) {
        if (typeof autoPayoutEnabled !== 'boolean') {
          return res.status(400).json({
            message: 'autoPayoutEnabled must be a boolean',
          });
        }
        updates.autoPayoutEnabled = autoPayoutEnabled;
        platformSettings.autoPayoutEnabled = autoPayoutEnabled;
      }

      if (payoutDelayHours !== undefined) {
        if (typeof payoutDelayHours !== 'number' || payoutDelayHours < 0) {
          return res.status(400).json({
            message: 'payoutDelayHours must be a non-negative number',
          });
        }
        updates.payoutDelayHours = payoutDelayHours;
        platformSettings.payoutDelayHours = payoutDelayHours;
      }

      if (maxRetryAttempts !== undefined) {
        if (
          typeof maxRetryAttempts !== 'number' ||
          maxRetryAttempts < 0 ||
          maxRetryAttempts > 10
        ) {
          return res.status(400).json({
            message: 'maxRetryAttempts must be a number between 0 and 10',
          });
        }
        updates.maxRetryAttempts = maxRetryAttempts;
        platformSettings.maxRetryAttempts = maxRetryAttempts;
      }

      res.json({
        message: 'Payout settings updated successfully',
        updates,
      });
    } catch (error) {
      console.error('Admin update payout settings error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// ===== ANALYTICS AND REPORTING ROUTES =====

// Get platform overview analytics
router.get('/analytics/overview', adminAuth, async (req, res) => {
  try {
    const { dateFrom, dateTo } = req.query;
    const dateQuery = {};
    if (dateFrom) dateQuery.$gte = new Date(dateFrom);
    if (dateTo) dateQuery.$lte = new Date(dateTo);

    const dateFilter =
      Object.keys(dateQuery).length > 0 ? { createdAt: dateQuery } : {};

    // Get user statistics
    const userStats = await User.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: null,
          totalUsers: { $sum: 1 },
          totalHosts: { $sum: { $cond: ['$isHost', 1, 0] } },
          totalGuests: { $sum: { $cond: [{ $not: '$isHost' }, 1, 0] } },
          verifiedUsers: {
            $sum: {
              $cond: [{ $eq: ['$verificationStatus', 'verified'] }, 1, 0],
            },
          },
        },
      },
    ]);

    // Get property statistics
    const propertyStats = await Property.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: null,
          totalProperties: { $sum: 1 },
          activeProperties: { $sum: { $cond: ['$isActive', 1, 0] } },
          archivedProperties: { $sum: { $cond: ['$isArchived', 1, 0] } },
        },
      },
    ]);

    // Get booking statistics
    const bookingStats = await Booking.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: null,
          totalBookings: { $sum: 1 },
          completedBookings: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
          cancelledBookings: {
            $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] },
          },
          totalRevenue: { $sum: '$totalPrice' },
        },
      },
    ]);

    // Get transaction statistics
    const transactionStats = await Transaction.aggregate([
      { $match: { ...dateFilter, status: 'completed' } },
      {
        $group: {
          _id: null,
          totalTransactions: { $sum: 1 },
          totalVolume: { $sum: '$amount' },
          totalFees: { $sum: '$fees.totalFees' },
          totalHostEarnings: { $sum: '$hostEarnings' },
        },
      },
    ]);

    // Get payout statistics
    const payoutStats = await Payout.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: null,
          totalPayouts: { $sum: 1 },
          completedPayouts: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
          pendingPayouts: {
            $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] },
          },
          totalPayoutAmount: { $sum: '$netAmount' },
          totalCommission: { $sum: '$platformCommission.amount' },
        },
      },
    ]);

    res.json({
      period: {
        from: dateFrom || 'All time',
        to: dateTo || 'Present',
      },
      users: userStats[0] || {
        totalUsers: 0,
        totalHosts: 0,
        totalGuests: 0,
        verifiedUsers: 0,
      },
      properties: propertyStats[0] || {
        totalProperties: 0,
        activeProperties: 0,
        archivedProperties: 0,
      },
      bookings: bookingStats[0] || {
        totalBookings: 0,
        completedBookings: 0,
        cancelledBookings: 0,
        totalRevenue: 0,
      },
      transactions: transactionStats[0] || {
        totalTransactions: 0,
        totalVolume: 0,
        totalFees: 0,
        totalHostEarnings: 0,
      },
      payouts: payoutStats[0] || {
        totalPayouts: 0,
        completedPayouts: 0,
        pendingPayouts: 0,
        totalPayoutAmount: 0,
        totalCommission: 0,
      },
      platformSettings,
    });
  } catch (error) {
    console.error('Admin analytics overview error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get monthly growth analytics
router.get('/analytics/growth', adminAuth, async (req, res) => {
  try {
    const { year = new Date().getFullYear() } = req.query;
    const startDate = new Date(year, 0, 1);
    const endDate = new Date(parseInt(year) + 1, 0, 1);

    // Monthly user growth
    const userGrowth = await User.aggregate([
      { $match: { createdAt: { $gte: startDate, $lt: endDate } } },
      {
        $group: {
          _id: { $month: '$createdAt' },
          newUsers: { $sum: 1 },
          newHosts: { $sum: { $cond: ['$isHost', 1, 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Monthly booking growth
    const bookingGrowth = await Booking.aggregate([
      { $match: { createdAt: { $gte: startDate, $lt: endDate } } },
      {
        $group: {
          _id: { $month: '$createdAt' },
          newBookings: { $sum: 1 },
          totalRevenue: { $sum: '$totalPrice' },
          completedBookings: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Monthly property growth
    const propertyGrowth = await Property.aggregate([
      { $match: { createdAt: { $gte: startDate, $lt: endDate } } },
      {
        $group: {
          _id: { $month: '$createdAt' },
          newProperties: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({
      year: parseInt(year),
      userGrowth,
      bookingGrowth,
      propertyGrowth,
    });
  } catch (error) {
    console.error('Admin growth analytics error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get top performing hosts
router.get('/analytics/top-hosts', adminAuth, async (req, res) => {
  try {
    const { limit = 10, period = '30' } = req.query;
    const periodDays = parseInt(period);
    const dateFrom = new Date(Date.now() - periodDays * 24 * 60 * 60 * 1000);

    const topHosts = await Booking.aggregate([
      {
        $match: {
          createdAt: { $gte: dateFrom },
          status: 'completed',
        },
      },
      {
        $lookup: {
          from: 'properties',
          localField: 'property',
          foreignField: '_id',
          as: 'propertyInfo',
        },
      },
      { $unwind: '$propertyInfo' },
      {
        $group: {
          _id: '$propertyInfo.host',
          totalBookings: { $sum: 1 },
          totalRevenue: { $sum: '$totalPrice' },
          averageBookingValue: { $avg: '$totalPrice' },
          properties: { $addToSet: '$property' },
        },
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'hostInfo',
        },
      },
      { $unwind: '$hostInfo' },
      {
        $project: {
          host: {
            id: '$hostInfo._id',
            firstName: '$hostInfo.firstName',
            lastName: '$hostInfo.lastName',
            email: '$hostInfo.email',
          },
          totalBookings: 1,
          totalRevenue: 1,
          averageBookingValue: { $round: ['$averageBookingValue', 2] },
          propertyCount: { $size: '$properties' },
        },
      },
      { $sort: { totalRevenue: -1 } },
      { $limit: parseInt(limit) },
    ]);

    res.json({
      period: `Last ${periodDays} days`,
      topHosts,
    });
  } catch (error) {
    console.error('Admin top hosts analytics error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get revenue analytics
router.get('/analytics/revenue', adminAuth, async (req, res) => {
  try {
    const { dateFrom, dateTo, groupBy = 'month' } = req.query;

    let dateQuery = {};
    if (dateFrom || dateTo) {
      dateQuery.createdAt = {};
      if (dateFrom) dateQuery.createdAt.$gte = new Date(dateFrom);
      if (dateTo) dateQuery.createdAt.$lte = new Date(dateTo);
    }

    // Define grouping based on period
    let groupByField;
    switch (groupBy) {
      case 'day':
        groupByField = {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
          day: { $dayOfMonth: '$createdAt' },
        };
        break;
      case 'week':
        groupByField = {
          year: { $year: '$createdAt' },
          week: { $week: '$createdAt' },
        };
        break;
      case 'month':
      default:
        groupByField = {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
        };
        break;
    }

    const revenueData = await Transaction.aggregate([
      {
        $match: {
          ...dateQuery,
          status: 'completed',
          type: 'payment',
        },
      },
      {
        $group: {
          _id: groupByField,
          totalRevenue: { $sum: '$amount' },
          platformFees: { $sum: '$fees.totalFees' },
          hostEarnings: { $sum: '$hostEarnings' },
          transactionCount: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1, '_id.week': 1 } },
    ]);

    res.json({
      groupBy,
      period: {
        from: dateFrom || 'All time',
        to: dateTo || 'Present',
      },
      revenueData,
    });
  } catch (error) {
    console.error('Admin revenue analytics error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
