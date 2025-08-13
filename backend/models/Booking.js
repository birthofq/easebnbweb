const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  guest: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  property: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property',
    required: true,
  },
  checkIn: { type: Date, required: true },
  checkOut: { type: Date, required: true },
  guests: { type: Number, required: true },
  totalPrice: { type: Number, required: true },

  // Enhanced status management
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'checked-in', 'completed', 'cancelled'],
    default: 'pending',
  },

  // Host approval system
  hostApprovalRequired: { type: Boolean, default: true },
  hostApprovalStatus: {
    type: String,
    enum: ['pending', 'approved', 'rejected'],
    default: 'pending',
  },
  hostApprovedAt: { type: Date },
  hostApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  // Auto-approval settings
  autoApprove: { type: Boolean, default: false },
  autoApprovedAt: { type: Date },

  // Payment details
  paymentReference: {
    type: String,
    index: true,
    sparse: true,
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending',
  },
  paymentVerifiedAt: { type: Date },
  paymentLog: { type: Object }, // Store Paystack API/webhook response

  // Check-in/Check-out tracking
  actualCheckIn: { type: Date },
  actualCheckOut: { type: Date },
  checkInStatus: {
    type: String,
    enum: ['not-started', 'in-progress', 'completed', 'missed'],
    default: 'not-started',
  },
  checkOutStatus: {
    type: String,
    enum: ['not-started', 'in-progress', 'completed', 'late'],
    default: 'not-started',
  },

  // Check-in/out verification
  checkInCode: { type: String },
  checkInVerifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  checkOutVerifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  // Status history tracking
  statusHistory: [
    {
      status: {
        type: String,
        enum: ['pending', 'confirmed', 'checked-in', 'completed', 'cancelled'],
      },
      changedAt: { type: Date, default: Date.now },
      changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      reason: { type: String },
    },
  ],

  specialRequests: { type: String, default: '' },

  // Cancellation details
  cancellationReason: { type: String },
  cancelledAt: { type: Date },
  cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },

  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Middleware to update timestamps
bookingSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

// Instance methods for status management
bookingSchema.methods.updateStatus = function (newStatus, userId, reason = '') {
  const validTransitions = {
    pending: ['confirmed', 'cancelled'],
    confirmed: ['checked-in', 'cancelled'],
    'checked-in': ['completed', 'cancelled'],
    completed: [],
    cancelled: [],
  };

  if (!validTransitions[this.status].includes(newStatus)) {
    throw new Error(
      `Invalid status transition from ${this.status} to ${newStatus}`
    );
  }

  // Add to status history
  this.statusHistory.push({
    status: this.status,
    changedBy: userId,
    reason: reason,
  });

  this.status = newStatus;

  // Set specific timestamps based on status
  if (newStatus === 'cancelled') {
    this.cancelledAt = new Date();
    this.cancelledBy = userId;
    if (reason) this.cancellationReason = reason;
  }

  return this.save();
};

// Method for host approval
bookingSchema.methods.approveByHost = function (hostId, autoApprove = false) {
  if (autoApprove) {
    this.autoApprove = true;
    this.autoApprovedAt = new Date();
    this.hostApprovalStatus = 'approved';
  } else {
    this.hostApprovalStatus = 'approved';
    this.hostApprovedAt = new Date();
    this.hostApprovedBy = hostId;
  }

  // Auto-confirm if payment is already completed
  if (this.paymentStatus === 'paid') {
    return this.updateStatus(
      'confirmed',
      hostId,
      'Auto-confirmed after host approval and payment'
    );
  }

  return this.save();
};

// Method for check-in
bookingSchema.methods.performCheckIn = function (
  userId,
  verificationCode = null
) {
  if (this.status !== 'confirmed') {
    throw new Error('Booking must be confirmed before check-in');
  }

  if (
    verificationCode &&
    this.checkInCode &&
    this.checkInCode !== verificationCode
  ) {
    throw new Error('Invalid check-in verification code');
  }

  this.actualCheckIn = new Date();
  this.checkInStatus = 'completed';
  this.checkInVerifiedBy = userId;

  return this.updateStatus('checked-in', userId, 'Guest checked in');
};

// Method for check-out
bookingSchema.methods.performCheckOut = function (userId) {
  if (this.status !== 'checked-in') {
    throw new Error('Guest must be checked in before check-out');
  }

  this.actualCheckOut = new Date();
  this.checkOutStatus = 'completed';
  this.checkOutVerifiedBy = userId;

  return this.updateStatus('completed', userId, 'Guest checked out');
};

// Method to check if booking can be cancelled
bookingSchema.methods.canBeCancelled = function () {
  return ['pending', 'confirmed', 'checked-in'].includes(this.status);
};

// Method to get current booking phase
bookingSchema.methods.getCurrentPhase = function () {
  const now = new Date();
  const checkInDate = new Date(this.checkIn);
  const checkOutDate = new Date(this.checkOut);

  if (this.status === 'cancelled') return 'cancelled';
  if (this.status === 'completed') return 'completed';

  if (now < checkInDate) return 'pre-arrival';
  if (now >= checkInDate && now <= checkOutDate) return 'during-stay';
  if (now > checkOutDate) return 'post-departure';

  return 'unknown';
};

// Static method to find bookings needing attention
bookingSchema.statics.findOverdue = function () {
  const now = new Date();
  return this.find({
    $or: [
      // Late check-ins
      {
        status: 'confirmed',
        checkIn: { $lt: now },
        checkInStatus: 'not-started',
      },
      // Late check-outs
      {
        status: 'checked-in',
        checkOut: { $lt: now },
        checkOutStatus: 'not-started',
      },
    ],
  });
};

// Indexes for better performance
bookingSchema.index({ guest: 1, createdAt: -1 });
bookingSchema.index({ property: 1, status: 1 });
bookingSchema.index({ status: 1, checkIn: 1, checkOut: 1 });
bookingSchema.index({ hostApprovalStatus: 1, createdAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);
