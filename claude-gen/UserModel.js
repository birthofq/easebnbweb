const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');

const userSchema = new mongoose.Schema({
  // Basic Information
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  avatar: { type: String, default: '' },
  phone: { type: String, default: '', trim: true },

  // Role and Status
  isHost: { type: Boolean, default: false },
  role: {
    type: String,
    enum: ['user', 'host', 'admin'],
    default: 'user',
  },
  verificationStatus: {
    type: String,
    enum: ['pending', 'verified', 'rejected'],
    default: 'pending',
  },

  // Email Confirmation
  isEmailConfirmed: { type: Boolean, default: false },
  emailConfirmationToken: { type: String },
  emailConfirmationExpires: { type: Date },

  // Password Reset
  passwordResetToken: { type: String },
  passwordResetExpires: { type: Date },

  // Profile Information
  bio: { type: String, maxlength: 500, default: '' },
  dateOfBirth: { type: Date },
  address: {
    street: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    country: { type: String, default: '' },
    zipCode: { type: String, default: '' },
  },

  // Payout Bank Details (for hosts only)
  bankDetails: {
    accountHolderName: { type: String, default: '' },
    bankName: { type: String, default: '' },
    accountNumber: { type: String, default: '' },
    routingNumber: { type: String, default: '' },
    swiftCode: { type: String, default: '' }, // For international transfers
    iban: { type: String, default: '' }, // International Bank Account Number
    accountType: {
      type: String,
      enum: ['checking', 'savings', 'business'],
      default: 'checking',
    },
    isVerified: { type: Boolean, default: false },
  },

  // Tax Information (for hosts)
  taxInfo: {
    taxId: { type: String, default: '' }, // SSN or EIN
    businessName: { type: String, default: '' }, // If business account
    w9OnFile: { type: Boolean, default: false },
  },

  // Activity Tracking
  lastLogin: { type: Date },
  loginAttempts: { type: Number, default: 0 },
  lockUntil: { type: Date },

  // Timestamps
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Indexes for better performance
userSchema.index({ email: 1 });
userSchema.index({ emailConfirmationToken: 1 });
userSchema.index({ passwordResetToken: 1 });

// Virtual for account lock status
userSchema.virtual('isLocked').get(function () {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

// Pre-save middleware for password hashing
userSchema.pre('save', async function (next) {
  // Only hash password if it was modified
  if (!this.isModified('password')) return next();

  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Pre-save middleware to update timestamps
userSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

// Instance Methods
userSchema.methods.comparePassword = async function (candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Generate email confirmation token
userSchema.methods.createEmailConfirmationToken = function () {
  const confirmToken = crypto.randomBytes(32).toString('hex');

  this.emailConfirmationToken = crypto
    .createHash('sha256')
    .update(confirmToken)
    .digest('hex');

  this.emailConfirmationExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

  return confirmToken;
};

// Generate password reset token
userSchema.methods.createPasswordResetToken = function () {
  const resetToken = crypto.randomBytes(32).toString('hex');

  this.passwordResetToken = crypto
    .createHash('sha256')
    .update(resetToken)
    .digest('hex');

  this.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes

  return resetToken;
};

// Update profile method
userSchema.methods.updateProfile = function (profileData) {
  const allowedFields = [
    'firstName',
    'lastName',
    'phone',
    'avatar',
    'bio',
    'dateOfBirth',
    'address',
  ];

  allowedFields.forEach((field) => {
    if (profileData[field] !== undefined) {
      if (field === 'address' && typeof profileData[field] === 'object') {
        this.address = { ...this.address.toObject(), ...profileData[field] };
      } else {
        this[field] = profileData[field];
      }
    }
  });

  return this.save();
};

// Update email method (requires re-confirmation)
userSchema.methods.updateEmail = function (newEmail) {
  this.email = newEmail.toLowerCase();
  this.isEmailConfirmed = false;
  this.emailConfirmationToken = undefined;
  this.emailConfirmationExpires = undefined;

  return this.save();
};

// Update bank details (hosts only)
userSchema.methods.updateBankDetails = function (bankData) {
  if (!this.isHost) {
    throw new Error('Only hosts can update bank details');
  }

  const allowedBankFields = [
    'accountHolderName',
    'bankName',
    'accountNumber',
    'routingNumber',
    'swiftCode',
    'iban',
    'accountType',
  ];

  allowedBankFields.forEach((field) => {
    if (bankData[field] !== undefined) {
      this.bankDetails[field] = bankData[field];
    }
  });

  // Reset verification status when bank details are updated
  this.bankDetails.isVerified = false;

  return this.save();
};

// Handle failed login attempts
userSchema.methods.incLoginAttempts = function () {
  // If we have a previous lock that has expired, restart at 1
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $unset: { lockUntil: 1 },
      $set: { loginAttempts: 1 },
    });
  }

  const updates = { $inc: { loginAttempts: 1 } };

  // If we have reached max attempts and it's not locked, lock account
  if (this.loginAttempts + 1 >= 5 && !this.isLocked) {
    updates.$set = { lockUntil: Date.now() + 2 * 60 * 60 * 1000 }; // 2 hours
  }

  return this.updateOne(updates);
};

// Static Methods
userSchema.statics.findByEmail = function (email) {
  return this.findOne({ email: email.toLowerCase() });
};

userSchema.statics.findByEmailConfirmationToken = function (token) {
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  return this.findOne({
    emailConfirmationToken: hashedToken,
    emailConfirmationExpires: { $gt: Date.now() },
  });
};

userSchema.statics.findByPasswordResetToken = function (token) {
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  return this.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: Date.now() },
  });
};

module.exports = mongoose.model('User', userSchema);
