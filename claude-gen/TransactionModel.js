const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  // Core transaction details
  booking: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    required: true,
  },
  property: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: true,
  },
  guest: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  host: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },

  // Transaction type and status
  type: {
    type: String,
    enum: [
      'booking_payment',
      'security_deposit',
      'host_payout',
      'refund',
      'cancellation_fee',
      'service_fee',
      'platform_fee',
    ],
    required: true,
  },
  status: {
    type: String,
    enum: [
      'pending',
      'processing',
      'completed',
      'failed',
      'cancelled',
      'refunded',
    ],
    default: 'pending',
  },

  // Financial details
  amount: {
    type: Number,
    required: true,
    min: 0,
  },
  currency: {
    type: String,
    default: 'USD',
    required: true,
  },

  // Breakdown of amounts
  breakdown: {
    subtotal: { type: Number, required: true, min: 0 },
    serviceFee: { type: Number, default: 0, min: 0 },
    platformFee: { type: Number, default: 0, min: 0 },
    taxes: { type: Number, default: 0, min: 0 },
    cleaningFee: { type: Number, default: 0, min: 0 },
    securityDeposit: { type: Number, default: 0, min: 0 },
    total: { type: Number, required: true, min: 0 },
  },

  // Host earnings calculation
  hostEarnings: {
    grossAmount: { type: Number, required: true, min: 0 },
    platformCommission: { type: Number, default: 0, min: 0 },
    processingFee: { type: Number, default: 0, min: 0 },
    netAmount: { type: Number, required: true, min: 0 },
    commissionRate: { type: Number, default: 0.03, min: 0, max: 1 }, // 3% default
  },

  // Payment gateway details
  paymentGateway: {
    provider: {
      type: String,
      enum: ['stripe', 'paypal', 'square', 'manual'],
      required: true,
    },
    transactionId: { type: String, required: true },
    paymentIntentId: { type: String },
    chargeId: { type: String },
    receiptUrl: { type: String },
  },

  // Payment method information
  paymentMethod: {
    type: {
      type: String,
      enum: ['card', 'bank_transfer', 'paypal', 'apple_pay', 'google_pay'],
      required: true,
    },
    lastFour: { type: String }, // Last 4 digits of card
    brand: { type: String }, // Visa, Mastercard, etc.
    expiryMonth: { type: Number },
    expiryYear: { type: Number },
  },

  // Receipt and invoice data
  receipt: {
    receiptNumber: { type: String, required: true, unique: true },
    issueDate: { type: Date, default: Date.now },
    dueDate: { type: Date },
    items: [
      {
        description: { type: String, required: true },
        quantity: { type: Number, default: 1 },
        unitPrice: { type: Number, required: true },
        totalPrice: { type: Number, required: true },
      },
    ],
  },

  // Status tracking
  statusHistory: [
    {
      status: {
        type: String,
        enum: [
          'pending',
          'processing',
          'completed',
          'failed',
          'cancelled',
          'refunded',
        ],
      },
      changedAt: { type: Date, default: Date.now },
      reason: { type: String },
      details: { type: mongoose.Schema.Types.Mixed },
    },
  ],

  // Refund information
  refund: {
    isRefunded: { type: Boolean, default: false },
    refundAmount: { type: Number, default: 0 },
    refundDate: { type: Date },
    refundReason: { type: String },
    refundTransactionId: { type: String },
    refundedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  },

  // Payout information (for hosts)
  payout: {
    isPaidOut: { type: Boolean, default: false },
    payoutAmount: { type: Number, default: 0 },
    payoutDate: { type: Date },
    payoutMethod: {
      type: String,
      enum: ['bank_transfer', 'paypal', 'stripe'],
    },
    payoutTransactionId: { type: String },
    payoutStatus: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
  },

  // Additional metadata
  metadata: {
    userAgent: { type: String },
    ipAddress: { type: String },
    notes: { type: String },
    internalNotes: { type: String }, // For admin use
  },

  // Timestamps
  processedAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Indexes for better performance
transactionSchema.index({ booking: 1 });
transactionSchema.index({ guest: 1, createdAt: -1 });
transactionSchema.index({ host: 1, createdAt: -1 });
transactionSchema.index({ property: 1, createdAt: -1 });
transactionSchema.index({ status: 1, type: 1 });
transactionSchema.index({ 'receipt.receiptNumber': 1 });
transactionSchema.index({ 'paymentGateway.transactionId': 1 });

// Middleware to update timestamps
transactionSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

// Generate unique receipt number
transactionSchema.pre('save', function (next) {
  if (this.isNew && !this.receipt.receiptNumber) {
    const timestamp = Date.now().toString();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    this.receipt.receiptNumber = `RCP-${timestamp}-${random}`;
  }
  next();
});

// Instance Methods

// Update transaction status with history tracking
transactionSchema.methods.updateStatus = function (
  newStatus,
  reason = '',
  details = {}
) {
  const validTransitions = {
    pending: ['processing', 'completed', 'failed', 'cancelled'],
    processing: ['completed', 'failed', 'cancelled'],
    completed: ['refunded'],
    failed: ['pending', 'cancelled'],
    cancelled: [],
    refunded: [],
  };

  if (!validTransitions[this.status].includes(newStatus)) {
    throw new Error(
      `Invalid status transition from ${this.status} to ${newStatus}`
    );
  }

  // Add to status history
  this.statusHistory.push({
    status: this.status,
    reason: reason,
    details: details,
  });

  this.status = newStatus;

  // Set specific timestamps based on status
  if (newStatus === 'completed') {
    this.processedAt = new Date();
  }

  return this.save();
};

// Process refund
transactionSchema.methods.processRefund = function (
  refundAmount,
  reason,
  refundedBy
) {
  if (this.status !== 'completed') {
    throw new Error('Can only refund completed transactions');
  }

  if (refundAmount > this.amount) {
    throw new Error('Refund amount cannot exceed original transaction amount');
  }

  this.refund = {
    isRefunded: true,
    refundAmount: refundAmount,
    refundDate: new Date(),
    refundReason: reason,
    refundedBy: refundedBy,
  };

  return this.updateStatus('refunded', reason, { refundAmount });
};

// Process host payout
transactionSchema.methods.processHostPayout = function (
  payoutMethod,
  payoutTransactionId
) {
  if (this.type !== 'booking_payment' || this.status !== 'completed') {
    throw new Error('Can only payout completed booking payments');
  }

  this.payout = {
    isPaidOut: true,
    payoutAmount: this.hostEarnings.netAmount,
    payoutDate: new Date(),
    payoutMethod: payoutMethod,
    payoutTransactionId: payoutTransactionId,
    payoutStatus: 'completed',
  };

  return this.save();
};

// Calculate host earnings
transactionSchema.methods.calculateHostEarnings = function (
  commissionRate = 0.03
) {
  const grossAmount = this.breakdown.subtotal + this.breakdown.cleaningFee;
  const platformCommission = grossAmount * commissionRate;
  const processingFee = this.amount * 0.029 + 0.3; // Standard processing fee
  const netAmount = grossAmount - platformCommission - processingFee;

  this.hostEarnings = {
    grossAmount: grossAmount,
    platformCommission: platformCommission,
    processingFee: processingFee,
    netAmount: Math.max(0, netAmount), // Ensure non-negative
    commissionRate: commissionRate,
  };

  return this.save();
};

// Generate receipt items from breakdown
transactionSchema.methods.generateReceiptItems = function () {
  const items = [];

  if (this.breakdown.subtotal > 0) {
    items.push({
      description: 'Accommodation',
      quantity: 1,
      unitPrice: this.breakdown.subtotal,
      totalPrice: this.breakdown.subtotal,
    });
  }

  if (this.breakdown.cleaningFee > 0) {
    items.push({
      description: 'Cleaning Fee',
      quantity: 1,
      unitPrice: this.breakdown.cleaningFee,
      totalPrice: this.breakdown.cleaningFee,
    });
  }

  if (this.breakdown.serviceFee > 0) {
    items.push({
      description: 'Service Fee',
      quantity: 1,
      unitPrice: this.breakdown.serviceFee,
      totalPrice: this.breakdown.serviceFee,
    });
  }

  if (this.breakdown.taxes > 0) {
    items.push({
      description: 'Taxes',
      quantity: 1,
      unitPrice: this.breakdown.taxes,
      totalPrice: this.breakdown.taxes,
    });
  }

  if (this.breakdown.securityDeposit > 0) {
    items.push({
      description: 'Security Deposit',
      quantity: 1,
      unitPrice: this.breakdown.securityDeposit,
      totalPrice: this.breakdown.securityDeposit,
    });
  }

  this.receipt.items = items;
  return this.save();
};

// Static Methods

// Find transactions for a user (guest or host)
transactionSchema.statics.findByUser = function (userId, role = 'guest') {
  const query = role === 'guest' ? { guest: userId } : { host: userId };
  return this.find(query)
    .populate('booking', 'checkIn checkOut guests status')
    .populate('property', 'title location.city')
    .populate('guest', 'firstName lastName email')
    .populate('host', 'firstName lastName email')
    .sort({ createdAt: -1 });
};

// Get earnings summary for host
transactionSchema.statics.getHostEarnings = function (hostId, dateRange = {}) {
  const matchQuery = {
    host: mongoose.Types.ObjectId(hostId),
    status: 'completed',
    type: 'booking_payment',
  };

  if (dateRange.startDate || dateRange.endDate) {
    matchQuery.createdAt = {};
    if (dateRange.startDate)
      matchQuery.createdAt.$gte = new Date(dateRange.startDate);
    if (dateRange.endDate)
      matchQuery.createdAt.$lte = new Date(dateRange.endDate);
  }

  return this.aggregate([
    { $match: matchQuery },
    {
      $group: {
        _id: null,
        totalEarnings: { $sum: '$hostEarnings.netAmount' },
        totalGross: { $sum: '$hostEarnings.grossAmount' },
        totalCommission: { $sum: '$hostEarnings.platformCommission' },
        totalProcessingFees: { $sum: '$hostEarnings.processingFee' },
        transactionCount: { $sum: 1 },
        paidOut: {
          $sum: {
            $cond: ['$payout.isPaidOut', '$hostEarnings.netAmount', 0],
          },
        },
        pendingPayout: {
          $sum: {
            $cond: [
              { $eq: ['$payout.isPaidOut', false] },
              '$hostEarnings.netAmount',
              0,
            ],
          },
        },
      },
    },
  ]);
};

// Get payment history for guest
transactionSchema.statics.getGuestPayments = function (
  guestId,
  dateRange = {}
) {
  const matchQuery = {
    guest: mongoose.Types.ObjectId(guestId),
    status: { $in: ['completed', 'refunded'] },
  };

  if (dateRange.startDate || dateRange.endDate) {
    matchQuery.createdAt = {};
    if (dateRange.startDate)
      matchQuery.createdAt.$gte = new Date(dateRange.startDate);
    if (dateRange.endDate)
      matchQuery.createdAt.$lte = new Date(dateRange.endDate);
  }

  return this.find(matchQuery)
    .populate('booking', 'checkIn checkOut guests status')
    .populate('property', 'title location.city images')
    .populate('host', 'firstName lastName')
    .sort({ createdAt: -1 });
};

// Find pending payouts
transactionSchema.statics.findPendingPayouts = function () {
  return this.find({
    type: 'booking_payment',
    status: 'completed',
    'payout.isPaidOut': false,
  })
    .populate('host', 'firstName lastName email bankDetails')
    .populate('property', 'title')
    .sort({ createdAt: 1 });
};

// Monthly earnings report
transactionSchema.statics.getMonthlyEarnings = function (hostId, year) {
  return this.aggregate([
    {
      $match: {
        host: mongoose.Types.ObjectId(hostId),
        status: 'completed',
        type: 'booking_payment',
        createdAt: {
          $gte: new Date(`${year}-01-01`),
          $lte: new Date(`${year}-12-31`),
        },
      },
    },
    {
      $group: {
        _id: { $month: '$createdAt' },
        totalEarnings: { $sum: '$hostEarnings.netAmount' },
        totalBookings: { $sum: 1 },
        averageBookingValue: { $avg: '$hostEarnings.netAmount' },
      },
    },
    { $sort: { _id: 1 } },
  ]);
};

module.exports = mongoose.model('Transaction', transactionSchema);
