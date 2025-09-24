const mongoose = require('mongoose');
const crypto = require('crypto');

const payoutSchema = new mongoose.Schema({
  // Core payout identification
  payoutId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },

  // Related entities
  host: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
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
  sourceTransaction: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Transaction',
    required: true,
  },

  // Financial details
  grossAmount: {
    type: Number,
    required: true,
    min: 0,
  }, // Original booking amount
  platformCommission: {
    rate: { type: Number, required: true, default: 0.04 }, // 4% default
    amount: { type: Number, required: true },
  },
  processingFee: {
    rate: { type: Number, default: 0.01 }, // 1% for bank transfer
    amount: { type: Number, default: 0 },
  },
  netAmount: {
    type: Number,
    required: true,
    min: 0,
  }, // Amount to be paid to host
  currency: {
    type: String,
    default: 'NGN',
    uppercase: true,
  },

  // Payout configuration
  payoutType: {
    type: String,
    enum: ['automatic', 'manual', 'scheduled'],
    default: 'automatic',
  },
  triggerEvent: {
    type: String,
    enum: ['check_in', 'check_out', 'completion', 'manual_request'],
    required: true,
  },
  payoutMethod: {
    type: String,
    enum: ['bank_transfer', 'mobile_money'],
    default: 'bank_transfer',
  },

  // Payout schedule and timing
  scheduledDate: { type: Date }, // When payout should be processed
  eligibleDate: { type: Date }, // When payout becomes eligible (after check-in)
  requestedDate: { type: Date }, // When host requested manual payout
  processedDate: { type: Date }, // When actually processed
  completedDate: { type: Date }, // When confirmed successful

  // Status tracking
  status: {
    type: String,
    enum: [
      'pending', // Waiting for trigger event
      'eligible', // Ready to be processed
      'processing', // Being processed by Paystack
      'completed', // Successfully transferred
      'failed', // Transfer failed
      'cancelled', // Payout cancelled
      'on_hold', // Temporarily held
      'disputed', // Under dispute
    ],
    default: 'pending',
  },

  // Paystack integration
  paystackTransferCode: { type: String, unique: true, sparse: true },
  paystackRecipientCode: { type: String },
  paystackReference: { type: String, unique: true, sparse: true },
  paystackResponse: { type: mongoose.Schema.Types.Mixed },
  paystackTransferStatus: {
    type: String,
    enum: ['pending', 'success', 'failed', 'reversed'],
  },

  // Bank details (snapshot at time of payout)
  bankDetails: {
    accountHolderName: { type: String, required: true },
    bankName: { type: String, required: true },
    bankCode: { type: String, required: true },
    accountNumber: { type: String, required: true },
    isVerified: { type: Boolean, default: false },
  },

  // Host wallet integration
  walletBalance: {
    previousBalance: { type: Number, default: 0 },
    newBalance: { type: Number, default: 0 },
    isWalletPayout: { type: Boolean, default: false }, // If paid to wallet instead of bank
  },

  // Failure and retry handling
  failureReason: { type: String },
  retryCount: { type: Number, default: 0 },
  maxRetries: { type: Number, default: 3 },
  nextRetryDate: { type: Date },

  // Hold and dispute handling
  holdReason: { type: String },
  holdUntil: { type: Date },
  disputeDetails: {
    reason: { type: String },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    reportedDate: { type: Date },
    resolution: { type: String },
    resolvedDate: { type: Date },
  },

  // Admin and audit
  processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notes: { type: String },
  metadata: { type: mongoose.Schema.Types.Mixed }, // Additional data

  // Timestamps
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Indexes for performance
payoutSchema.index({ host: 1, status: 1 });
payoutSchema.index({ status: 1, scheduledDate: 1 });
payoutSchema.index({ booking: 1 });
payoutSchema.index({ paystackTransferCode: 1 });
payoutSchema.index({ createdAt: -1 });
payoutSchema.index({ eligibleDate: 1, status: 1 });

// Pre-save middleware
payoutSchema.pre('save', function (next) {
  this.updatedAt = Date.now();

  // Generate payout ID if not exists
  if (!this.payoutId) {
    this.payoutId = this.generatePayoutId();
  }

  // Set processed date when status changes to processing
  if (
    this.isModified('status') &&
    this.status === 'processing' &&
    !this.processedDate
  ) {
    this.processedDate = new Date();
  }

  // Set completed date when status changes to completed
  if (
    this.isModified('status') &&
    this.status === 'completed' &&
    !this.completedDate
  ) {
    this.completedDate = new Date();
  }

  next();
});

// Instance Methods

// Generate unique payout ID
payoutSchema.methods.generatePayoutId = function () {
  const prefix = 'PO';
  const timestamp = Date.now().toString();
  const random = Math.random().toString(36).substr(2, 4).toUpperCase();
  return `${prefix}-${timestamp}-${random}`;
};

// Calculate payout amounts
payoutSchema.methods.calculateAmounts = function (
  grossAmount,
  commissionRate = 0.04
) {
  this.grossAmount = grossAmount;
  this.platformCommission.rate = commissionRate;
  this.platformCommission.amount = Math.round(grossAmount * commissionRate);

  // Calculate processing fee (1% of net amount for bank transfers)
  const netBeforeFees = grossAmount - this.platformCommission.amount;
  this.processingFee.amount = Math.round(
    netBeforeFees * this.processingFee.rate
  );

  // Final net amount
  this.netAmount = netBeforeFees - this.processingFee.amount;

  return {
    gross: this.grossAmount,
    commission: this.platformCommission.amount,
    processingFee: this.processingFee.amount,
    net: this.netAmount,
  };
};

// Set bank details from host profile
payoutSchema.methods.setBankDetails = function (hostBankDetails) {
  this.bankDetails = {
    accountHolderName: hostBankDetails.accountHolderName,
    bankName: hostBankDetails.bankName,
    bankCode: hostBankDetails.bankCode || '', // You'll need to map bank names to codes
    accountNumber: hostBankDetails.accountNumber,
    isVerified: hostBankDetails.isVerified || false,
  };

  return this;
};

// Mark as eligible for payout (typically after check-in)
payoutSchema.methods.markEligible = function (triggerDate = new Date()) {
  this.status = 'eligible';
  this.eligibleDate = triggerDate;

  // Set scheduled date based on payout type
  if (this.payoutType === 'automatic') {
    this.scheduledDate = new Date(triggerDate.getTime() + 24 * 60 * 60 * 1000); // Next day
  }

  return this.save();
};

// Process payout with Paystack
payoutSchema.methods.processWithPaystack = function (paystackClient) {
  if (this.status !== 'eligible') {
    throw new Error('Payout is not eligible for processing');
  }

  if (!this.bankDetails.isVerified) {
    throw new Error('Bank details must be verified before payout');
  }

  this.status = 'processing';
  this.paystackReference = `payout-${this.payoutId}-${Date.now()}`;

  // This would integrate with your Paystack service
  const transferData = {
    source: 'balance',
    amount: this.netAmount * 100, // Convert to kobo
    recipient: this.paystackRecipientCode,
    reason: `Payout for booking ${this.booking}`,
    currency: this.currency,
    reference: this.paystackReference,
  };

  return this.save().then(() => transferData);
};

// Handle Paystack webhook response
payoutSchema.methods.handlePaystackResponse = function (response) {
  this.paystackResponse = response;
  this.paystackTransferStatus = response.status;

  if (response.status === 'success') {
    this.status = 'completed';
    this.paystackTransferCode = response.transfer_code;
  } else if (response.status === 'failed') {
    this.status = 'failed';
    this.failureReason = response.failure_reason || 'Transfer failed';
    this.scheduleRetry();
  }

  return this.save();
};

// Schedule retry for failed payout
payoutSchema.methods.scheduleRetry = function () {
  if (this.retryCount < this.maxRetries) {
    this.retryCount += 1;
    const retryDelays = [30, 60, 120]; // minutes
    const delayMinutes = retryDelays[this.retryCount - 1] || 120;
    this.nextRetryDate = new Date(Date.now() + delayMinutes * 60 * 1000);
    this.status = 'eligible'; // Make eligible for retry
  } else {
    this.status = 'failed';
    this.failureReason = 'Maximum retry attempts exceeded';
  }

  return this;
};

// Place payout on hold
payoutSchema.methods.holdPayout = function (reason, holdUntil) {
  this.status = 'on_hold';
  this.holdReason = reason;
  this.holdUntil = holdUntil;

  return this.save();
};

// Release payout from hold
payoutSchema.methods.releaseFromHold = function () {
  if (this.status === 'on_hold') {
    this.status = 'eligible';
    this.holdReason = undefined;
    this.holdUntil = undefined;
  }

  return this.save();
};

// Cancel payout
payoutSchema.methods.cancel = function (reason) {
  if (['pending', 'eligible', 'on_hold'].includes(this.status)) {
    this.status = 'cancelled';
    this.notes = reason;
    return this.save();
  }

  throw new Error('Cannot cancel payout in current status');
};

// Static Methods

// Create payout from transaction
payoutSchema.statics.createFromTransaction = function (
  transaction,
  triggerEvent = 'check_in'
) {
  const payoutData = {
    host: transaction.host,
    booking: transaction.booking,
    property: transaction.property,
    sourceTransaction: transaction._id,
    triggerEvent,
    paystackReference: `payout-${transaction.transactionId}-${Date.now()}`,
  };

  const payout = new this(payoutData);
  payout.calculateAmounts(transaction.amount);

  return payout.save();
};

// Find eligible payouts for processing
payoutSchema.statics.findEligiblePayouts = function () {
  return this.find({
    status: 'eligible',
    scheduledDate: { $lte: new Date() },
    $or: [
      { nextRetryDate: { $exists: false } },
      { nextRetryDate: { $lte: new Date() } },
    ],
  })
    .populate('host', 'firstName lastName bankDetails')
    .populate('booking', 'checkIn checkOut')
    .sort({ scheduledDate: 1 });
};

// Get host payout history
payoutSchema.statics.getHostPayoutHistory = function (hostId, options = {}) {
  const { page = 1, limit = 20, status, dateRange } = options;
  const query = { host: hostId };

  if (status) query.status = status;
  if (dateRange?.start && dateRange?.end) {
    query.createdAt = {
      $gte: new Date(dateRange.start),
      $lte: new Date(dateRange.end),
    };
  }

  return this.find(query)
    .populate('booking', 'checkIn checkOut guests totalPrice')
    .populate('property', 'title location.city')
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);
};

// Get host wallet balance
payoutSchema.statics.getHostWalletBalance = function (hostId) {
  return this.aggregate([
    { $match: { host: new mongoose.Types.ObjectId(hostId) } },
    {
      $group: {
        _id: null,
        totalEarnings: {
          $sum: {
            $cond: [{ $eq: ['$status', 'completed'] }, '$netAmount', 0],
          },
        },
        pendingPayouts: {
          $sum: {
            $cond: [
              { $in: ['$status', ['pending', 'eligible', 'processing']] },
              '$netAmount',
              0,
            ],
          },
        },
        failedPayouts: {
          $sum: {
            $cond: [{ $eq: ['$status', 'failed'] }, '$netAmount', 0],
          },
        },
        totalCommissionPaid: { $sum: '$platformCommission.amount' },
        payoutCount: { $sum: 1 },
      },
    },
  ]);
};

// Get pending payouts summary
payoutSchema.statics.getPendingPayoutsSummary = function () {
  return this.aggregate([
    {
      $match: {
        status: { $in: ['pending', 'eligible', 'processing'] },
      },
    },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalAmount: { $sum: '$netAmount' },
      },
    },
  ]);
};

// Find payouts ready for automatic processing
payoutSchema.statics.findAutomaticPayouts = function () {
  return this.find({
    payoutType: 'automatic',
    status: 'eligible',
    scheduledDate: { $lte: new Date() },
    'bankDetails.isVerified': true,
  }).populate('host', 'firstName lastName email bankDetails');
};

// Batch process multiple payouts
payoutSchema.statics.batchProcess = function (payoutIds, processedBy) {
  return this.updateMany(
    {
      _id: { $in: payoutIds },
      status: 'eligible',
    },
    {
      $set: {
        status: 'processing',
        processedBy,
        processedDate: new Date(),
      },
    }
  );
};

// Get monthly payout statistics
payoutSchema.statics.getMonthlyStats = function (
  year = new Date().getFullYear()
) {
  return this.aggregate([
    {
      $match: {
        createdAt: {
          $gte: new Date(year, 0, 1),
          $lt: new Date(year + 1, 0, 1),
        },
        status: 'completed',
      },
    },
    {
      $group: {
        _id: { $month: '$createdAt' },
        totalPayouts: { $sum: '$netAmount' },
        totalCommission: { $sum: '$platformCommission.amount' },
        payoutCount: { $sum: 1 },
        averagePayout: { $avg: '$netAmount' },
      },
    },
    { $sort: { _id: 1 } },
  ]);
};

module.exports = mongoose.model('Payout', payoutSchema);
