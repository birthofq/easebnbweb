const express = require('express');
const axios = require('axios');
const crypto = require('crypto');
const Booking = require('../models/Booking');
const Transaction = require('../models/Transaction');
const { auth } = require('../middleware/auth');
const { sendTemplatedEmail } = require('../utils/emailService');
const { notificationCreators } = require('../utils/notificationService');
const router = express.Router();

// Paystack configuration
const PAYSTACK_SECRET_KEY = process.env.PAYSTACK_SECRET_KEY;
const PAYSTACK_BASE_URL = 'https://api.paystack.co';

// Verify payment endpoint
router.post('/verify', auth, async (req, res) => {
  try {
    const { reference, bookingId, paystackResponse } = req.body;

    if (!reference || !bookingId) {
      return res.status(400).json({
        success: false,
        message: 'Reference and booking ID are required'
      });
    }

    // Verify payment with Paystack
    const verifyResponse = await axios.get(
      `${PAYSTACK_BASE_URL}/transaction/verify/${reference}`,
      {
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const paymentData = verifyResponse.data.data;

    if (verifyResponse.data.status !== true || paymentData.status !== 'success') {
      return res.status(400).json({
        success: false,
        message: 'Payment verification failed',
        data: paymentData
      });
    }

    // Find and validate booking
    const booking = await Booking.findById(bookingId)
      .populate('property', 'title location host')
      .populate('guest', 'firstName lastName email');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check if user is authorized to verify this payment
    if (booking.guest._id.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to verify this payment'
      });
    }

    // Check if booking is in correct state for payment
    if (booking.hostApprovalStatus !== 'approved' || booking.status !== 'approved') {
      return res.status(400).json({
        success: false,
        message: 'Booking must be approved by host before payment',
        currentStatus: booking.status,
        approvalStatus: booking.hostApprovalStatus
      });
    }

    if (booking.paymentStatus === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Payment already processed for this booking'
      });
    }

    // Verify payment amount matches booking
    const expectedAmount = paymentData.metadata?.originalAmount || booking.totalPrice;
    const paidAmount = paymentData.amount / 100; // Convert from kobo to naira
    
    // Calculate expected total (booking + processing fee)
    const platformFee = Math.round(expectedAmount * 0.04); // 4%
    const paymentProcessingFee = Math.round(expectedAmount * 0.015) + 100; // 1.5% + ₦1
    const expectedTotal = expectedAmount + paymentProcessingFee;

    if (Math.abs(paidAmount - expectedTotal) > 1) { // Allow ₦1 variance for rounding
      return res.status(400).json({
        success: false,
        message: `Payment amount mismatch. Expected: ₦${expectedTotal}, Paid: ₦${paidAmount}`
      });
    }

    // Create transaction record
    const transaction = new Transaction({
      transactionId: `TXN-${bookingId}-${Date.now()}`,
      booking: bookingId,
      guest: booking.guest._id,
      host: booking.property.host,
      property: booking.property._id,
      type: 'payment',
      category: 'booking_payment',
      amount: expectedAmount,
      currency: 'NGN',
      fees: {
        platformFee,
        paymentProcessingFee,
        totalFees: platformFee + paymentProcessingFee,
      },
      netAmount: expectedAmount, // Amount before fees
      hostEarnings: expectedAmount - platformFee, // Host gets amount minus 4% platform fee
      paystackReference: reference,
      paystackStatus: 'success',
      paystackResponse: paymentData,
      paymentMethod: {
        type: paymentData.channel,
        last4: paymentData.authorization?.last4,
        brand: paymentData.authorization?.brand,
        bank: paymentData.authorization?.bank,
        authorizationCode: paymentData.authorization?.authorization_code,
      },
      description: `Payment for booking ${bookingId}`,
      status: 'completed',
      processedAt: new Date(),
    });

    await transaction.save();

    // Update booking status to confirmed after payment
    booking.paymentStatus = 'paid';
    booking.paymentReference = reference;
    booking.paymentVerifiedAt = new Date();
    booking.paymentLog = paymentData;
    await booking.updateStatus('confirmed', req.user._id, 'Payment completed and booking confirmed');

    try {
      // Send payment confirmation notification to guest
      await notificationCreators.paymentReceived(booking.guest._id, {
        bookingId: booking._id,
        propertyId: booking.property._id,
        propertyName: booking.property.title,
        checkIn: new Date(booking.checkIn).toLocaleDateString(),
        checkOut: new Date(booking.checkOut).toLocaleDateString(),
        amount: expectedAmount
      });

      // Send booking confirmation notification to host
      await notificationCreators.bookingConfirmed(booking.property.host, {
        bookingId: booking._id,
        propertyId: booking.property._id,
        propertyName: booking.property.title,
        guestId: booking.guest._id,
        guestName: `${booking.guest.firstName} ${booking.guest.lastName}`,
        checkIn: new Date(booking.checkIn).toLocaleDateString(),
        checkOut: new Date(booking.checkOut).toLocaleDateString(),
        amount: expectedAmount
      });

    } catch (notificationError) {
      console.error('Notification failed:', notificationError);
    }

    res.json({
      success: true,
      message: 'Payment verified successfully',
      booking: booking,
      transaction: {
        transactionId: transaction.transactionId,
        amount: transaction.amount,
        fees: transaction.fees,
        hostEarnings: transaction.hostEarnings,
        status: transaction.status,
      }
    });

  } catch (error) {
    console.error('❌ Payment verification error:', error);
    
    // If Paystack API error, provide more specific message
    if (error.response?.data) {
      return res.status(400).json({
        success: false,
        message: error.response.data.message || 'Payment verification failed',
        error: error.response.data
      });
    }

    res.status(500).json({
      success: false,
      message: 'Payment verification failed',
      error: error.message
    });
  }
});

// Paystack webhook endpoint
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const hash = crypto
      .createHmac('sha512', PAYSTACK_SECRET_KEY)
      .update(JSON.stringify(req.body))
      .digest('hex');

    if (hash !== req.headers['x-paystack-signature']) {
      return res.status(400).send('Invalid signature');
    }

    const event = req.body;

    if (event.event === 'charge.success') {
      const paymentData = event.data;
      const bookingId = paymentData.metadata?.bookingId;

      if (bookingId) {
        // Handle successful payment
        const booking = await Booking.findById(bookingId);
        if (booking && booking.paymentStatus === 'pending') {
          booking.paymentStatus = 'paid';
          booking.paymentReference = paymentData.reference;
          booking.paymentVerifiedAt = new Date();
          booking.status = 'confirmed';
          await booking.save();
        }
      }
    }

    res.status(200).send('Webhook processed');
  } catch (error) {
    console.error('Webhook error:', error);
    res.status(500).send('Webhook processing failed');
  }
});

// Get payment history for user
router.get('/history', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    
    const transactions = await Transaction.findByUser(req.user._id, 'guest')
      .limit(limit * 1)
      .skip((page - 1) * limit);

    res.json({
      transactions,
      currentPage: page,
      hasNext: transactions.length === limit,
    });
  } catch (error) {
    console.error('❌ Get payment history error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;