const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  // Core transaction details
  transactionId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },

  // Related entities
  booking: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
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
  property: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: true,
  },

  // Transaction type and purpose
  type: {
    type: String,
    enum: ['payment', 'refund', 'payout', 'fee', 'adjustment'],
    required: true,
  },

  category: {
    type: String,
    enum: [
      'booking_payment',
      'service_fee',
      'host_payout',
      'refund',
      'cancellation_fee',
    ],
    required: true,
  },

  // Financial details
  amount: {
    type: Number,
    required: true,
    min: 0,
  },
  currency: {
    type: String,
    default: 'NGN',
    uppercase: true,
  },

  // Platform fees breakdown
  fees: {
    platformFee: { type: Number, default: 0 },
    paymentProcessingFee: { type: Number, default: 0 },
    hostServiceFee: { type: Number, default: 0 },
    guestServiceFee: { type: Number, default: 0 },
    totalFees: { type: Number, default: 0 },
  },

  // Net amounts after fees
  netAmount: {
    type: Number,
    required: true,
  }, // Amount after deducting fees
  hostEarnings: {
    type: Number,
    default: 0,
  }, // Amount host will receive

  // Paystack integration
  paystackReference: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },
  paystackStatus: {
    type: String,
    enum: ['pending', 'success', 'failed', 'abandoned'],
    default: 'pending',
  },
  paystackResponse: {
    type: mongoose.Schema.Types.Mixed,
  }, // Store full Paystack response
  paystackTransferCode: {
    type: String,
  }, // For payouts to hosts

  // Transaction status
  status: {
    type: String,
    enum: [
      'pending',
      'completed',
      'failed',
      'cancelled',
      'refunded',
      'processing',
    ],
    default: 'pending',
  },

  // Payment method details
  paymentMethod: {
    type: {
      type: String,
      enum: ['card', 'bank_transfer', 'ussd', 'qr', 'mobile_money'],
      default: 'card',
    },
    last4: { type: String }, // Last 4 digits of card
    brand: { type: String }, // Visa, Mastercard, etc.
    bank: { type: String }, // Bank name for transfers
    authorizationCode: { type: String }, // For future payments
    signature: { type: String }, // Paystack card signature
  },

  // Receipt and documentation
  receiptNumber: {
    type: String,
    unique: true,
    sparse: true,
  },
  receiptUrl: { type: String }, // URL to generated receipt
  description: { type: String, required: true },

  // Refund details
  refundDetails: {
    reason: { type: String },
    refundedAt: { type: Date },
    refundedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    originalTransactionId: { type: String },
    refundReference: { type: String },
  },

  // Payout details (for host earnings)
  payoutDetails: {
    bankAccount: {
      accountNumber: { type: String },
      bankCode: { type: String },
      accountName: { type: String },
    },
    scheduledPayoutDate: { type: Date },
    actualPayoutDate: { type: Date },
    payoutStatus: {
      type: String,
      enum: ['pending', 'processing', 'completed', 'failed'],
      default: 'pending',
    },
    payoutReference: { type: String },
  },

  // Timestamps
  processedAt: { type: Date },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Indexes for better performance
transactionSchema.index({ guest: 1, createdAt: -1 });
transactionSchema.index({ host: 1, createdAt: -1 });
transactionSchema.index({ booking: 1 });
transactionSchema.index({ status: 1, type: 1 });
transactionSchema.index({ paystackReference: 1 });
transactionSchema.index({ receiptNumber: 1 });
transactionSchema.index({ createdAt: -1 });

// Pre-save middleware to update timestamps
transactionSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  if (
    this.isModified('status') &&
    this.status === 'completed' &&
    !this.processedAt
  ) {
    this.processedAt = new Date();
  }
  next();
});

// Generate unique receipt number
transactionSchema.methods.generateReceiptNumber = function () {
  const prefix = 'RCT';
  const timestamp = Date.now().toString();
  const random = Math.random().toString(36).substr(2, 4).toUpperCase();
  this.receiptNumber = `${prefix}-${timestamp}-${random}`;
  return this.receiptNumber;
};

// Calculate platform fees
transactionSchema.methods.calculateFees = function (amount, feeConfig = {}) {
  const {
    platformFeeRate = 0.04, // 4% platform fee
    paymentProcessingRate = 0.015, // 1.5% payment processing
    fixedFee = 100, // Fixed fee in kobo (₦1)
  } = feeConfig;

  const platformFee = Math.round(amount * platformFeeRate);
  const paymentProcessingFee =
    Math.round(amount * paymentProcessingRate) + fixedFee;
  const totalFees = platformFee + paymentProcessingFee;

  this.fees = {
    platformFee,
    paymentProcessingFee,
    hostServiceFee: platformFee,
    guestServiceFee: paymentProcessingFee,
    totalFees,
  };

  this.netAmount = amount - totalFees;
  this.hostEarnings = this.netAmount;

  return this.fees;
};

// Update transaction status
transactionSchema.methods.updateStatus = function (
  newStatus,
  paystackResponse = null
) {
  this.status = newStatus;

  if (paystackResponse) {
    this.paystackResponse = paystackResponse;
    this.paystackStatus = paystackResponse.status;
  }

  if (newStatus === 'completed') {
    this.processedAt = new Date();
    if (!this.receiptNumber) {
      this.generateReceiptNumber();
    }
  }

  return this.save();
};

// Create refund transaction
transactionSchema.methods.createRefund = function (refundData) {
  const refundTransaction = {
    transactionId: `REF-${this.transactionId}-${Date.now()}`,
    booking: this.booking,
    guest: this.guest,
    host: this.host,
    property: this.property,
    type: 'refund',
    category: 'refund',
    amount: refundData.amount || this.amount,
    currency: this.currency,
    netAmount: refundData.amount || this.amount,
    paystackReference: `refund-${this.paystackReference}-${Date.now()}`,
    description: `Refund for booking ${this.booking}`,
    refundDetails: {
      reason: refundData.reason,
      refundedBy: refundData.refundedBy,
      originalTransactionId: this.transactionId,
      refundedAt: new Date(),
    },
    status: 'pending',
  };

  return mongoose.model('Transaction').create(refundTransaction);
};

// Get formatted receipt data
transactionSchema.methods.getReceiptData = function () {
  return {
    receiptNumber: this.receiptNumber,
    transactionId: this.transactionId,
    date: this.createdAt,
    amount: this.amount,
    currency: this.currency,
    fees: this.fees,
    netAmount: this.netAmount,
    paymentMethod: this.paymentMethod,
    description: this.description,
    status: this.status,
    booking: this.booking,
    guest: this.guest,
    host: this.host,
    property: this.property,
  };
};

// Static Methods

// Find transactions by user (guest or host)
transactionSchema.statics.findByUser = function (userId, userType = 'guest') {
  const query = userType === 'guest' ? { guest: userId } : { host: userId };
  return this.find(query)
    .populate('booking', 'checkIn checkOut guests totalPrice')
    .populate('property', 'title location.city location.address')
    .populate('guest', 'firstName lastName email')
    .populate('host', 'firstName lastName email')
    .sort({ createdAt: -1 });
};

// Get guest payment history with receipts
transactionSchema.statics.getGuestPaymentHistory = function (guestId) {
  return this.find({
    guest: guestId,
    type: { $in: ['payment', 'refund'] },
    status: 'completed',
  })
    .populate('booking', 'checkIn checkOut guests totalPrice status')
    .populate('property', 'title location.city location.address images')
    .populate('host', 'firstName lastName')
    .sort({ createdAt: -1 });
};

// Get host earnings summary
transactionSchema.statics.getHostEarnings = function (hostId, dateRange = {}) {
  const { startDate, endDate } = dateRange;
  const matchQuery = {
    host: hostId,
    type: 'payment',
    status: 'completed',
  };

  if (startDate && endDate) {
    matchQuery.createdAt = {
      $gte: new Date(startDate),
      $lte: new Date(endDate),
    };
  }

  return this.aggregate([
    { $match: matchQuery },
    {
      $group: {
        _id: null,
        totalEarnings: { $sum: '$hostEarnings' },
        totalTransactions: { $sum: 1 },
        totalFees: { $sum: '$fees.totalFees' },
        averageBookingValue: { $avg: '$amount' },
      },
    },
    {
      $project: {
        _id: 0,
        totalEarnings: 1,
        totalTransactions: 1,
        totalFees: 1,
        averageBookingValue: { $round: ['$averageBookingValue', 2] },
      },
    },
  ]);
};

// Get monthly earnings breakdown for host
transactionSchema.statics.getMonthlyEarnings = function (
  hostId,
  year = new Date().getFullYear()
) {
  return this.aggregate([
    {
      $match: {
        host: new mongoose.Types.ObjectId(hostId),
        type: 'payment',
        status: 'completed',
        createdAt: {
          $gte: new Date(year, 0, 1),
          $lt: new Date(year + 1, 0, 1),
        },
      },
    },
    {
      $group: {
        _id: { $month: '$createdAt' },
        totalEarnings: { $sum: '$hostEarnings' },
        transactionCount: { $sum: 1 },
        totalBookingValue: { $sum: '$amount' },
      },
    },
    {
      $sort: { _id: 1 },
    },
  ]);
};

// Find pending payouts for hosts
transactionSchema.statics.findPendingPayouts = function () {
  return this.find({
    type: 'payment',
    status: 'completed',
    'payoutDetails.payoutStatus': 'pending',
    hostEarnings: { $gt: 0 },
  })
    .populate('host', 'firstName lastName bankDetails')
    .sort({ createdAt: 1 });
};

// Get booking financial summary
transactionSchema.statics.getBookingFinancials = function (bookingId) {
  return this.find({ booking: bookingId })
    .select('type category amount fees netAmount hostEarnings status createdAt')
    .sort({ createdAt: -1 });
};

module.exports = mongoose.model('Transaction', transactionSchema);
