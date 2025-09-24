const express = require('express');
const Booking = require('../models/Booking');
const Property = require('../models/Property');
const User = require('../models/User');
const {
  auth,
  isPropertyHost,
  preventSelfBooking,
} = require('../middleware/auth');
const { verifyEmail } = require('../middleware/verifyEmail');
const { sendTemplatedEmail } = require('../utils/emailService');
const { notificationCreators } = require('../utils/notificationService');
const router = express.Router();

// Helper function to schedule booking timeout
const scheduleBookingTimeout = (bookingId) => {
  setTimeout(async () => {
    try {
      const booking = await Booking.findById(bookingId);
      if (booking && booking.hostApprovalStatus === 'pending' && booking.status === 'pending') {
        booking.hostApprovalStatus = 'timeout';
        booking.hostApprovedAt = new Date();
        await booking.updateStatus('rejected', null, 'Host approval timeout (30 minutes)');
        
        console.log(`Booking ${bookingId} automatically rejected due to timeout`);
        
        // Send timeout notification to guest
        try {
          const guest = await User.findById(booking.guest);
          const property = await Property.findById(booking.property);
          
          if (guest && property) {
            await notificationCreators.bookingTimeout(guest._id, {
              bookingId: booking._id,
              propertyId: property._id,
              propertyName: property.title
            });
          }
        } catch (notificationError) {
          console.error('Failed to send timeout notification:', notificationError);
        }
        
        // Send timeout email to guest
        try {
          const guest = await User.findById(booking.guest);
          const property = await Property.findById(booking.property);
          
          if (guest && property && guest.email) {
            await sendTemplatedEmail(guest.email, 'bookingTimeout', {
              name: guest.firstName,
              propertyName: property.title,
              bookingId: booking._id
            });
            
            console.log(`Booking timeout email sent to ${guest.email}`);
          }
        } catch (emailError) {
          console.error('Failed to send booking timeout email:', emailError);
        }
      }
    } catch (error) {
      console.error('Error handling booking timeout:', error);
    }
  }, 30 * 60 * 1000); // 30 minutes
};

// Create booking reservation (new flow - no payment yet)
router.post(
  '/reserve',
  auth,
  verifyEmail('book_listing'),
  preventSelfBooking,
  async (req, res) => {
    try {
      const {
        propertyId,
        checkIn,
        checkOut,
        guests,
        totalPrice,
        specialRequests,
      } = req.body;

      const property = await Property.findById(propertyId).populate(
        'host',
        'email firstName lastName'
      );
      if (!property) {
        return res.status(404).json({ message: 'Property not found' });
      }

      // Check for overlapping bookings
      const overlappingBooking = await Booking.findOne({
        property: propertyId,
        status: { $in: ['pending', 'confirmed', 'checked-in'] },
        $or: [{ checkIn: { $lte: checkOut }, checkOut: { $gte: checkIn } }],
      });

      if (overlappingBooking) {
        return res.status(400).json({
          message: 'Property is not available for selected dates',
        });
      }

      // Create reservation without payment
      const booking = new Booking({
        guest: req.user._id,
        property: propertyId,
        checkIn,
        checkOut,
        guests,
        totalPrice,
        specialRequests: specialRequests || '',
        status: 'pending',
        hostApprovalRequired: true,
        hostApprovalStatus: 'pending',
        paymentStatus: 'pending',
        reservationExpiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes from now
      });

      await booking.save();

      // Schedule automatic timeout
      scheduleBookingTimeout(booking._id);

      await booking.populate([
        { path: 'property', select: 'title location images' },
        { path: 'guest', select: 'firstName lastName email' },
      ]);

      // Send notification to host
      try {
        await notificationCreators.bookingRequest(property.host._id, {
          bookingId: booking._id,
          propertyId: property._id,
          propertyName: property.title,
          guestId: req.user._id,
          guestName: `${req.user.firstName} ${req.user.lastName}`,
          checkIn: new Date(checkIn).toLocaleDateString(),
          checkOut: new Date(checkOut).toLocaleDateString(),
          guests: guests,
          amount: totalPrice
        });
      } catch (notificationError) {
        console.error('Host notification failed:', notificationError);
      }

      // Send booking request email to host
      try {
        const approvalLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/host/reservations?booking=${booking._id}`;
        
        await sendTemplatedEmail(property.host.email, 'hostBookingRequest', {
          name: property.host.firstName || 'Property Host',
          bookingDetails: {
            propertyName: property.title,
            guestName: `${req.user.firstName} ${req.user.lastName}`,
            checkIn: new Date(checkIn).toLocaleDateString(),
            checkOut: new Date(checkOut).toLocaleDateString(),
            guests: guests,
            amount: totalPrice,
            bookingId: booking._id
          },
          approvalLink: approvalLink,
          expiryTime: '30 minutes'
        });

        console.log(`Host booking request email sent to ${property.host.email}`);
      } catch (emailError) {
        console.error('Failed to send host booking request email:', emailError);
      }

      res.status(201).json(booking);
    } catch (error) {
      console.error('❌ Create reservation error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// Get booking status (for polling)
router.get('/:id/status', auth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('property', 'title location')
      .populate('guest', 'firstName lastName email');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check authorization
    const isGuest = booking.guest._id.toString() === req.user._id.toString();
    const property = await Property.findById(booking.property._id);
    const isHost = property && property.host.toString() === req.user._id.toString();

    if (!isGuest && !isHost) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    res.json(booking);
  } catch (error) {
    console.error('❌ Get booking status error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create booking (enhanced with auto-approval check) - Keep for backward compatibility
router.post(
  '/',
  auth,
  verifyEmail('book_listing'),
  preventSelfBooking,
  async (req, res) => {
    try {
      const {
        propertyId,
        checkIn,
        checkOut,
        guests,
        totalPrice,
        specialRequests,
      } = req.body;

      const property = await Property.findById(propertyId).populate(
        'host',
        'email firstName lastName'
      );
      if (!property) {
        return res.status(404).json({ message: 'Property not found' });
      }

      // Check for overlapping bookings
      const overlappingBooking = await Booking.findOne({
        property: propertyId,
        status: { $in: ['pending', 'confirmed', 'checked-in'] },
        $or: [{ checkIn: { $lte: checkOut }, checkOut: { $gte: checkIn } }],
      });

      if (overlappingBooking) {
        return res.status(400).json({
          message: 'Property is not available for selected dates',
        });
      }

      const booking = new Booking({
        guest: req.user._id,
        property: propertyId,
        checkIn,
        checkOut,
        guests,
        totalPrice,
        specialRequests: specialRequests || '',
        // Check if property has auto-approval enabled
        autoApprove: property.autoApprove || false,
        hostApprovalRequired: !property.autoApprove,
      });

      await booking.save();

      // Auto-approve if property allows it
      if (property.autoApprove) {
        await booking.approveByHost(property.host._id, true);
      }

      await booking.populate([
        { path: 'property', select: 'title location images autoApprove' },
        { path: 'guest', select: 'firstName lastName email' },
      ]);

      // Separate email sending into try-catch blocks
      try {
        // Send confirmation to guest
        await sendTemplatedEmail(booking.guest.email, 'bookingConfirmation', {
          name: booking.guest.firstName,
          bookingDetails: {
            propertyName: property.title,
            checkIn: new Date(checkIn).toLocaleDateString(),
            checkOut: new Date(checkOut).toLocaleDateString(),
            amount: totalPrice,
          },
        });

        console.log(`Booking email sent to ${booking.guest.email}`);
      } catch (emailError) {
        console.error('Guest email notification failed:', emailError);
        // Don't throw error, continue with host notification
      }

      // Only attempt to send host email if we have host information
      if (property.host && property.host.email) {
        try {
          await sendTemplatedEmail(
            property.host.email,
            'hostBookingNotification',
            {
              name: property.host.firstName || 'Property Host',
              bookingDetails: {
                propertyName: property.title,
                guestName: `${req.user.firstName} ${req.user.lastName}`,
                checkIn: new Date(checkIn).toLocaleDateString(),
                checkOut: new Date(checkOut).toLocaleDateString(),
                amount: totalPrice,
              },
            }
          );

          console.log(`Host notification sent to ${property.host.email}`);
        } catch (emailError) {
          console.error('Host email notification failed:', emailError);
          // Don't throw error, booking is still valid
        }
      } else {
        console.warn('Host email not found for property:', propertyId);
      }

      res.status(201).json(booking);
    } catch (error) {
      console.error('❌ Create booking error:', error);
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// Get user's bookings (existing route)
router.get('/my-bookings', auth, async (req, res) => {
  try {
    const bookings = await Booking.find({ guest: req.user._id })
      .populate('property', 'title location images')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    console.error('❌ My bookings error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get bookings for host's properties (existing route)
router.get('/host-bookings', auth, async (req, res) => {
  try {
    const userProperties = await Property.find({ host: req.user._id });
    const propertyIds = userProperties.map((p) => p._id);

    const bookings = await Booking.find({ property: { $in: propertyIds } })
      .populate([
        { path: 'property', select: 'title location' },
        { path: 'guest', select: 'firstName lastName email' },
      ])
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    console.error('❌ Host bookings error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// HOST APPROVAL ROUTES

// Get bookings pending host approval
router.get('/pending-approval', auth, async (req, res) => {
  try {
    const userProperties = await Property.find({ host: req.user._id });
    const propertyIds = userProperties.map((p) => p._id);

    const pendingBookings = await Booking.find({
      property: { $in: propertyIds },
      hostApprovalStatus: 'pending',
      status: 'pending',
    })
      .populate([
        { path: 'property', select: 'title location' },
        { path: 'guest', select: 'firstName lastName email' },
      ])
      .sort({ createdAt: -1 });

    res.json(pendingBookings);
  } catch (error) {
    console.error('❌ Pending approval error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Approve/Reject booking (Host only)
router.put('/:id/host-approval', auth, async (req, res) => {
  try {
    const { action, reason } = req.body; // action: 'approve' | 'reject'

    const booking = await Booking.findById(req.params.id)
      .populate('guest', 'firstName lastName email')
      .populate('property', 'title location host');

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Verify user is the host
    if (!booking.property || booking.property.host.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: 'Only the property host can approve bookings' });
    }

    // Check if booking is still pending
    if (booking.status !== 'pending' || booking.hostApprovalStatus !== 'pending') {
      return res.status(400).json({ 
        message: 'Booking is no longer pending approval',
        currentStatus: booking.status,
        approvalStatus: booking.hostApprovalStatus
      });
    }

    if (action === 'approve') {
      await booking.approveByHost(req.user._id);

      // Send approval notification to guest
      try {
        await notificationCreators.bookingApproved(booking.guest._id, {
          bookingId: booking._id,
          propertyId: booking.property._id,
          propertyName: booking.property.title,
          hostId: req.user._id,
          checkIn: new Date(booking.checkIn).toLocaleDateString(),
          checkOut: new Date(booking.checkOut).toLocaleDateString(),
          amount: booking.totalPrice
        });
      } catch (notificationError) {
        console.error('Failed to send approval notification:', notificationError);
      }

      // Send approval email to guest
      try {
        const paymentLink = `${process.env.FRONTEND_URL || 'http://localhost:3000'}/bookings/${booking._id}/payment`;
        
        await sendTemplatedEmail(booking.guest.email, 'bookingApproved', {
          name: booking.guest.firstName,
          bookingDetails: {
            propertyName: booking.property.title,
            checkIn: new Date(booking.checkIn).toLocaleDateString(),
            checkOut: new Date(booking.checkOut).toLocaleDateString(),
            amount: booking.totalPrice
          },
          paymentLink: paymentLink
        });

        console.log(`Booking approval email sent to ${booking.guest.email}`);
      } catch (emailError) {
        console.error('Failed to send booking approval email:', emailError);
      }

    } else if (action === 'reject') {
      await booking.rejectByHost(req.user._id, reason);

      // Send rejection notification to guest
      try {
        await notificationCreators.bookingRejected(booking.guest._id, {
          bookingId: booking._id,
          propertyId: booking.property._id,
          propertyName: booking.property.title,
          hostId: req.user._id,
          checkIn: new Date(booking.checkIn).toLocaleDateString(),
          checkOut: new Date(booking.checkOut).toLocaleDateString(),
          reason: reason || 'No reason provided'
        });
      } catch (notificationError) {
        console.error('Failed to send rejection notification:', notificationError);
      }

      // Send rejection email to guest
      try {
        await sendTemplatedEmail(booking.guest.email, 'bookingRejected', {
          name: booking.guest.firstName,
          bookingDetails: {
            propertyName: booking.property.title,
            checkIn: new Date(booking.checkIn).toLocaleDateString(),
            checkOut: new Date(booking.checkOut).toLocaleDateString()
          },
          reason: reason || ''
        });

        console.log(`Booking rejection email sent to ${booking.guest.email}`);
      } catch (emailError) {
        console.error('Failed to send booking rejection email:', emailError);
      }
    }

    // Reload booking with updated data
    await booking.populate([
      { path: 'property', select: 'title location host' },
      { path: 'guest', select: 'firstName lastName email' },
    ]);

    res.json({
      message: `Booking ${action}ed successfully`,
      booking: booking
    });
  } catch (error) {
    console.error('❌ Host approval error:', error);
    res.status(500).json({ 
      message: error.message.includes('Invalid status transition') 
        ? error.message 
        : 'Server error', 
      error: error.message 
    });
  }
});

// BOOKING STATUS MANAGEMENT

// Update booking status (Enhanced)
router.put('/:id/status', auth, async (req, res) => {
  try {
    const { status, reason } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check authorization
    const userProperties = await Property.find({ host: req.user._id });
    const propertyIds = userProperties.map((p) => p._id.toString());

    const isGuest = booking.guest.toString() === req.user._id.toString();
    const isHost = propertyIds.includes(booking.property.toString());

    if (!isGuest && !isHost) {
      return res.status(401).json({ message: 'Not authorized' });
    }

    // Use the enhanced updateStatus method
    await booking.updateStatus(status, req.user._id, reason);

    await booking.populate([
      { path: 'property', select: 'title location' },
      { path: 'guest', select: 'firstName lastName email' },
    ]);

    res.json(booking);
  } catch (error) {
    console.error('❌ Update status error:', error);
    res.status(500).json({
      message: error.message.includes('Invalid status transition')
        ? error.message
        : 'Server error',
      error: error.message,
    });
  }
});

// CHECK-IN/CHECK-OUT ROUTES

// Perform check-in
router.post('/:id/checkin', auth, async (req, res) => {
  try {
    const { verificationCode } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check authorization (guest or host can perform check-in)
    const property = await Property.findById(booking.property);
    const isGuest = booking.guest.toString() === req.user._id.toString();
    const isHost = property.host.toString() === req.user._id.toString();

    if (!isGuest && !isHost) {
      return res
        .status(403)
        .json({ message: 'Not authorized to perform check-in' });
    }

    await booking.performCheckIn(req.user._id, verificationCode);

    await booking.populate([
      { path: 'property', select: 'title location' },
      { path: 'guest', select: 'firstName lastName email' },
    ]);

    res.json(booking);
  } catch (error) {
    console.error('❌ Check-in error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Perform check-out
router.post('/:id/checkout', auth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check authorization (guest or host can perform check-out)
    const property = await Property.findById(booking.property);
    const isGuest = booking.guest.toString() === req.user._id.toString();
    const isHost = property.host.toString() === req.user._id.toString();

    if (!isGuest && !isHost) {
      return res
        .status(403)
        .json({ message: 'Not authorized to perform check-out' });
    }

    await booking.performCheckOut(req.user._id);

    await booking.populate([
      { path: 'property', select: 'title location' },
      { path: 'guest', select: 'firstName lastName email' },
    ]);

    res.json(booking);
  } catch (error) {
    console.error('❌ Check-out error:', error);
    res.status(500).json({ message: error.message });
  }
});

// Set check-in verification code (Host only)
router.put('/:id/checkin-code', auth, async (req, res) => {
  try {
    const { checkInCode } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Verify user is the host
    const property = await Property.findById(booking.property);
    if (!property || property.host.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: 'Only the property host can set check-in codes' });
    }

    booking.checkInCode = checkInCode;
    await booking.save();

    res.json({ message: 'Check-in code updated successfully' });
  } catch (error) {
    console.error('❌ Set check-in code error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// UTILITY ROUTES

// Get booking details with full history
router.get('/:id/details', auth, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id).populate([
      { path: 'property', select: 'title location images amenities' },
      { path: 'guest', select: 'firstName lastName email' },
      { path: 'hostApprovedBy', select: 'firstName lastName' },
      { path: 'checkInVerifiedBy', select: 'firstName lastName' },
      { path: 'checkOutVerifiedBy', select: 'firstName lastName' },
      { path: 'cancelledBy', select: 'firstName lastName' },
      { path: 'statusHistory.changedBy', select: 'firstName lastName' },
    ]);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check authorization
    const isGuest = booking.guest._id.toString() === req.user._id.toString();
    const isHost =
      booking.property.host &&
      booking.property.host.toString() === req.user._id.toString();

    if (!isGuest && !isHost) {
      return res
        .status(403)
        .json({ message: 'Not authorized to view this booking' });
    }

    // Add current phase information
    const bookingWithPhase = {
      ...booking.toObject(),
      currentPhase: booking.getCurrentPhase(),
      canBeCancelled: booking.canBeCancelled(),
    };

    res.json(bookingWithPhase);
  } catch (error) {
    console.error('❌ Get booking details error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get overdue bookings (Host only)
router.get('/overdue', auth, async (req, res) => {
  try {
    const userProperties = await Property.find({ host: req.user._id });
    const propertyIds = userProperties.map((p) => p._id);

    const overdueBookings = await Booking.findOverdue()
      .find({ property: { $in: propertyIds } })
      .populate([
        { path: 'property', select: 'title location' },
        { path: 'guest', select: 'firstName lastName email phone' },
      ]);

    res.json(overdueBookings);
  } catch (error) {
    console.error('❌ Get overdue bookings error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update payment status (for integration with payment systems)
router.put('/:id/payment-status', auth, async (req, res) => {
  try {
    const { paymentStatus } = req.body;
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Only allow payment status updates by the guest or system
    if (booking.guest.toString() !== req.user._id.toString()) {
      return res
        .status(403)
        .json({ message: 'Not authorized to update payment status' });
    }

    booking.paymentStatus = paymentStatus;

    // Auto-confirm if both payment and host approval are complete
    if (
      paymentStatus === 'paid' &&
      booking.hostApprovalStatus === 'approved' &&
      booking.status === 'pending'
    ) {
      await booking.updateStatus(
        'confirmed',
        req.user._id,
        'Auto-confirmed after payment and host approval'
      );
    }

    await booking.save();
    res.json(booking);
  } catch (error) {
    console.error('❌ Update payment status error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get bookings for a specific property (for property owners)
router.get('/property/:propertyId', auth, async (req, res) => {
  try {
    const { propertyId } = req.params;

    // Verify that the user owns this property
    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    // Check if user is the property owner
    if (property.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message:
          'Access denied. You can only view bookings for your own properties.',
      });
    }

    // Get all bookings for this property
    const bookings = await Booking.find({ property: propertyId })
      .populate('guest', 'firstName lastName email avatar')
      .populate('property', 'title location')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    console.error('Get property bookings error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update booking status (for property owners)
router.put('/:bookingId/status', auth, async (req, res) => {
  try {
    const { bookingId } = req.params;
    const { status } = req.body;

    // Validate status
    const validStatuses = ['pending', 'confirmed', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }

    // Find the booking
    const booking = await Booking.findById(bookingId).populate('property');
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found' });
    }

    // Check if user is the property owner
    if (booking.property.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message:
          'Access denied. You can only update bookings for your own properties.',
      });
    }

    // Validate status transitions
    const allowedTransitions = {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['completed', 'cancelled'],
      completed: [],
      cancelled: [],
    };

    if (!allowedTransitions[booking.status].includes(status)) {
      return res.status(400).json({
        message: `Cannot change booking status from ${booking.status} to ${status}`,
      });
    }

    // Update the booking status
    booking.status = status;
    booking.updatedAt = new Date();

    // Add status change timestamp
    if (status === 'confirmed') {
      booking.confirmedAt = new Date();
    } else if (status === 'completed') {
      booking.completedAt = new Date();
    } else if (status === 'cancelled') {
      booking.cancelledAt = new Date();
    }

    await booking.save();

    // Populate the response
    await booking.populate('guest', 'firstName lastName email avatar');
    await booking.populate('property', 'title location');

    res.json({
      message: `Booking ${status} successfully`,
      booking,
    });
  } catch (error) {
    console.error('Update booking status error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get booking statistics for a property
router.get('/property/:propertyId/stats', auth, async (req, res) => {
  try {
    const { propertyId } = req.params;

    // Verify that the user owns this property
    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    // Check if user is the property owner
    if (property.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Access denied' });
    }

    // Get booking statistics
    const stats = await Booking.aggregate([
      { $match: { property: mongoose.Types.ObjectId(propertyId) } },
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
          totalRevenue: {
            $sum: {
              $cond: [
                { $in: ['$status', ['confirmed', 'completed']] },
                '$totalPrice',
                0,
              ],
            },
          },
          averageBookingValue: { $avg: '$totalPrice' },
          totalNights: { $sum: '$nights' },
        },
      },
    ]);

    const result =
      stats.length > 0
        ? stats[0]
        : {
            totalBookings: 0,
            pendingBookings: 0,
            confirmedBookings: 0,
            completedBookings: 0,
            cancelledBookings: 0,
            totalRevenue: 0,
            averageBookingValue: 0,
            totalNights: 0,
          };

    res.json(result);
  } catch (error) {
    console.error('Get booking stats error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
