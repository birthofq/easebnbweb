const express = require('express');
const router = express.Router();
const Transaction = require('../models/Transaction');
const { auth } = require('../middleware/auth');

// Get payment receipts for current user (guest or host)
router.get('/receipts', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    const { page = 1, limit = 10, status = 'completed' } = req.query;

    // Find transactions where user is either guest or host
    const transactions = await Transaction.find({
      $or: [{ guest: userId }, { host: userId }],
      status,
      receiptNumber: { $exists: true, $ne: null },
    })
      .populate('booking', 'checkIn checkOut guests totalPrice')
      .populate('property', 'title location.city location.address images')
      .populate('guest', 'firstName lastName email')
      .populate('host', 'firstName lastName email')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Transaction.countDocuments({
      $or: [{ guest: userId }, { host: userId }],
      status,
      receiptNumber: { $exists: true, $ne: null },
    });

    const receipts = transactions.map((transaction) => {
      const receiptData = transaction.getReceiptData();
      return {
        ...receiptData,
        userRole:
          transaction.guest.toString() === userId.toString() ? 'guest' : 'host',
        property: transaction.property,
        booking: transaction.booking,
      };
    });

    res.json({
      receipts,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalReceipts: total,
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    console.error('Error fetching receipts:', error);
    res.status(500).json({ message: 'Server error fetching receipts' });
  }
});

// Get single receipt by receipt number
router.get('/receipts/:receiptNumber', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    const { receiptNumber } = req.params;

    const transaction = await Transaction.findOne({
      receiptNumber,
      $or: [{ guest: userId }, { host: userId }],
    })
      .populate('booking', 'checkIn checkOut guests totalPrice status')
      .populate('property', 'title location.city location.address images')
      .populate('guest', 'firstName lastName email')
      .populate('host', 'firstName lastName email');

    if (!transaction) {
      return res.status(404).json({ message: 'Receipt not found' });
    }

    const receiptData = transaction.getReceiptData();
    const userRole =
      transaction.guest.toString() === userId.toString() ? 'guest' : 'host';

    res.json({
      ...receiptData,
      userRole,
      property: transaction.property,
      booking: transaction.booking,
    });
  } catch (error) {
    console.error('Error fetching receipt:', error);
    res.status(500).json({ message: 'Server error fetching receipt' });
  }
});

// Get booking history for current user
router.get('/booking-history', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    const { page = 1, limit = 20, type, status } = req.query;

    // Build query based on user role and filters
    let query = {
      $or: [{ guest: userId }, { host: userId }],
    };

    if (type) {
      query.type = type;
    }

    if (status) {
      query.status = status;
    }

    const transactions = await Transaction.find(query)
      .populate(
        'booking',
        'checkIn checkOut guests totalPrice status createdAt'
      )
      .populate('property', 'title location.city location.address images')
      .populate('guest', 'firstName lastName email avatar')
      .populate('host', 'firstName lastName email avatar')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Transaction.countDocuments(query);

    const history = transactions.map((transaction) => {
      const userRole =
        transaction.guest.toString() === userId.toString() ? 'guest' : 'host';

      return {
        transactionId: transaction.transactionId,
        receiptNumber: transaction.receiptNumber,
        type: transaction.type,
        category: transaction.category,
        amount: transaction.amount,
        currency: transaction.currency,
        fees: transaction.fees,
        netAmount: transaction.netAmount,
        hostEarnings:
          userRole === 'host' ? transaction.hostEarnings : undefined,
        status: transaction.status,
        description: transaction.description,
        paymentMethod: transaction.paymentMethod,
        createdAt: transaction.createdAt,
        processedAt: transaction.processedAt,
        userRole,
        booking: transaction.booking,
        property: transaction.property,
        guest: transaction.guest,
        host: transaction.host,
      };
    });

    res.json({
      history,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalTransactions: total,
        hasNext: page < Math.ceil(total / limit),
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    console.error('Error fetching booking history:', error);
    res.status(500).json({ message: 'Server error fetching booking history' });
  }
});

// Get earnings summary (hosts and guests can see their respective earnings/spending)
router.get('/earnings', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    const { startDate, endDate, year } = req.query;

    const dateRange = {};
    if (startDate && endDate) {
      dateRange.startDate = startDate;
      dateRange.endDate = endDate;
    }

    // Determine if user is primarily a host or guest based on their profile
    const isHost = req.user.isHost || req.user.role === 'host';

    if (isHost) {
      // Host earnings summary
      const earningsSummary = await Transaction.getHostEarnings(
        userId,
        dateRange
      );
      const monthlyEarnings = await Transaction.getMonthlyEarnings(
        userId,
        year ? parseInt(year) : undefined
      );

      // Get pending payouts
      const pendingPayouts = await Transaction.find({
        host: userId,
        type: 'payment',
        status: 'completed',
        'payoutDetails.payoutStatus': 'pending',
        hostEarnings: { $gt: 0 },
      }).select('hostEarnings createdAt booking');

      const totalPendingPayouts = pendingPayouts.reduce(
        (sum, transaction) => sum + transaction.hostEarnings,
        0
      );

      res.json({
        userType: 'host',
        summary: earningsSummary[0] || {
          totalEarnings: 0,
          totalTransactions: 0,
          totalFees: 0,
          averageBookingValue: 0,
        },
        monthlyBreakdown: monthlyEarnings,
        pendingPayouts: {
          total: totalPendingPayouts,
          count: pendingPayouts.length,
          transactions: pendingPayouts,
        },
      });
    } else {
      // Guest spending summary
      const matchQuery = {
        guest: userId,
        type: { $in: ['payment', 'refund'] },
      };

      if (startDate && endDate) {
        matchQuery.createdAt = {
          $gte: new Date(startDate),
          $lte: new Date(endDate),
        };
      }

      const spendingSummary = await Transaction.aggregate([
        { $match: matchQuery },
        {
          $group: {
            _id: '$status',
            totalAmount: { $sum: '$amount' },
            totalFees: { $sum: '$fees.totalFees' },
            transactionCount: { $sum: 1 },
          },
        },
      ]);

      // Get monthly spending breakdown
      const currentYear = year ? parseInt(year) : new Date().getFullYear();
      const monthlySpending = await Transaction.aggregate([
        {
          $match: {
            guest: userId,
            type: { $in: ['payment', 'refund'] },
            status: 'completed',
            createdAt: {
              $gte: new Date(currentYear, 0, 1),
              $lt: new Date(currentYear + 1, 0, 1),
            },
          },
        },
        {
          $group: {
            _id: { $month: '$createdAt' },
            totalSpent: { $sum: '$amount' },
            transactionCount: { $sum: 1 },
            totalFees: { $sum: '$fees.totalFees' },
          },
        },
        { $sort: { _id: 1 } },
      ]);

      // Format spending summary
      const summary = {
        totalSpent: 0,
        totalRefunded: 0,
        totalFees: 0,
        totalTransactions: 0,
        completedTransactions: 0,
      };

      spendingSummary.forEach((item) => {
        if (item._id === 'completed') {
          summary.totalSpent = item.totalAmount;
          summary.completedTransactions = item.transactionCount;
          summary.totalFees = item.totalFees;
        } else if (item._id === 'refunded') {
          summary.totalRefunded = item.totalAmount;
        }
        summary.totalTransactions += item.transactionCount;
      });

      res.json({
        userType: 'guest',
        summary,
        monthlyBreakdown: monthlySpending,
      });
    }
  } catch (error) {
    console.error('Error fetching earnings:', error);
    res.status(500).json({ message: 'Server error fetching earnings' });
  }
});

// Get detailed transaction by ID
router.get('/:transactionId', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    const { transactionId } = req.params;

    const transaction = await Transaction.findOne({
      transactionId,
      $or: [{ guest: userId }, { host: userId }],
    })
      .populate('booking', 'checkIn checkOut guests totalPrice status')
      .populate('property', 'title location.city location.address images')
      .populate('guest', 'firstName lastName email avatar')
      .populate('host', 'firstName lastName email avatar');

    if (!transaction) {
      return res.status(404).json({ message: 'Transaction not found' });
    }

    const userRole =
      transaction.guest.toString() === userId.toString() ? 'guest' : 'host';

    res.json({
      ...transaction.toObject(),
      userRole,
    });
  } catch (error) {
    console.error('Error fetching transaction:', error);
    res.status(500).json({ message: 'Server error fetching transaction' });
  }
});

// Get transactions for a specific booking
router.get('/booking/:bookingId/transactions', auth, async (req, res) => {
  try {
    const userId = req.user._id;
    const { bookingId } = req.params;

    const transactions = await Transaction.find({
      booking: bookingId,
      $or: [{ guest: userId }, { host: userId }],
    })
      .populate('property', 'title location.city')
      .populate('guest', 'firstName lastName email')
      .populate('host', 'firstName lastName email')
      .sort({ createdAt: -1 });

    if (!transactions.length) {
      return res
        .status(404)
        .json({ message: 'No transactions found for this booking' });
    }

    const userRole =
      transactions[0].guest.toString() === userId.toString() ? 'guest' : 'host';

    res.json({
      bookingId,
      userRole,
      transactions: transactions.map((transaction) => ({
        transactionId: transaction.transactionId,
        type: transaction.type,
        category: transaction.category,
        amount: transaction.amount,
        currency: transaction.currency,
        fees: transaction.fees,
        netAmount: transaction.netAmount,
        hostEarnings:
          userRole === 'host' ? transaction.hostEarnings : undefined,
        status: transaction.status,
        description: transaction.description,
        receiptNumber: transaction.receiptNumber,
        createdAt: transaction.createdAt,
        processedAt: transaction.processedAt,
      })),
    });
  } catch (error) {
    console.error('Error fetching booking transactions:', error);
    res
      .status(500)
      .json({ message: 'Server error fetching booking transactions' });
  }
});

module.exports = router;
