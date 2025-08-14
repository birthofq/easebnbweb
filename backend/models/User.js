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

  // NEW: Additional phone number for host applications
  phoneNumber: { type: String, default: '', trim: true },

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

  // NEW: Host Application Status
  hostApplicationStatus: {
    type: String,
    enum: ['not_applied', 'pending', 'approved', 'rejected', 'under_review'],
    default: 'not_applied',
  },
  hostApplicationDate: { type: Date },
  hostApprovedDate: { type: Date },
  hostApprovedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  hostRejectionReason: { type: String },

  // Email Confirmation
  isEmailConfirmed: { type: Boolean, default: false },
  emailConfirmationToken: { type: String },
  emailConfirmationExpires: { type: Date },

  // Password Reset
  passwordResetToken: { type: String },
  passwordResetExpires: { type: Date },

  // Profile Information
  bio: { type: String, maxlength: 500, default: '' },

  // NEW: Extended about section for hosts
  about: { type: String, maxlength: 1000, default: '' },

  dateOfBirth: { type: Date },

  // Enhanced Address Information
  address: {
    street: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    country: { type: String, default: 'Nigeria' },
    zipCode: { type: String, default: '' },
  },

  // NEW: Emergency Contact Information
  emergencyContact: {
    name: { type: String, default: '' },
    phone: { type: String, default: '' },
    relationship: {
      type: String,
      enum: ['spouse', 'parent', 'sibling', 'child', 'friend', 'other', ''],
      default: '',
    },
    email: { type: String, default: '' },
  },

  // NEW: Identity Verification Documents
  verificationDocuments: [
    {
      type: {
        type: String,
        enum: [
          'government_id',
          'passport',
          'drivers_license',
          'proof_of_address',
          'business_license',
          'utility_bill',
        ],
        required: true,
      },
      documentName: { type: String, required: true },
      cloudinaryUrl: { type: String, required: true },
      cloudinaryPublicId: { type: String, required: true },
      fileFormat: { type: String, required: true }, // pdf, jpg, png
      uploadDate: { type: Date, default: Date.now },
      verificationStatus: {
        type: String,
        enum: ['pending', 'approved', 'rejected'],
        default: 'pending',
      },
      rejectionReason: { type: String },
      verifiedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      verifiedDate: { type: Date },
    },
  ],

  // Enhanced Payout Bank Details (for hosts only)
  bankDetails: {
    accountHolderName: { type: String, default: '' },
    bankName: { type: String, default: '' },
    accountNumber: { type: String, default: '' },
    routingNumber: { type: String, default: '' },
    swiftCode: { type: String, default: '' }, // For international transfers
    iban: { type: String, default: '' }, // International Bank Account Number
    bankCode: { type: String, default: '' }, // Nigerian bank code for Paystack
    accountType: {
      type: String,
      enum: ['checking', 'savings', 'business'],
      default: 'checking',
    },
    isVerified: { type: Boolean, default: false },
    // Encrypted bank details (for security)
    encryptedDetails: { type: String }, // Store encrypted sensitive info
  },

  // Tax Information (for hosts)
  taxInfo: {
    taxId: { type: String, default: '' }, // SSN, TIN, or Tax ID
    businessName: { type: String, default: '' }, // If business account
    businessType: {
      type: String,
      enum: [
        'individual',
        'sole_proprietorship',
        'partnership',
        'corporation',
        'llc',
        '',
      ],
      default: '',
    },
    w9OnFile: { type: Boolean, default: false },
    taxDocuments: [
      {
        documentType: { type: String, required: true },
        cloudinaryUrl: { type: String, required: true },
        cloudinaryPublicId: { type: String, required: true },
        uploadDate: { type: Date, default: Date.now },
      },
    ],
  },

  // NEW: Host Profile Settings
  hostProfile: {
    languages: [{ type: String }], // Languages spoken
    responseTime: {
      type: String,
      enum: ['within_hour', 'few_hours', 'day', ''],
      default: '',
    },
    hostingExperience: {
      type: String,
      enum: ['new', 'experienced', 'superhost', ''],
      default: 'new',
    },
    specializations: [{ type: String }], // Business travel, families, etc.
    hostingStyle: { type: String, maxlength: 500, default: '' },
  },

  // NEW: Security and Compliance
  backgroundCheck: {
    status: {
      type: String,
      enum: ['not_requested', 'pending', 'approved', 'failed'],
      default: 'not_requested',
    },
    requestedDate: { type: Date },
    completedDate: { type: Date },
    provider: { type: String }, // Background check provider
    referenceId: { type: String },
  },

  // Activity Tracking
  lastLogin: { type: Date },
  loginAttempts: { type: Number, default: 0 },
  lockUntil: { type: Date },

  // NEW: Host Application Tracking
  applicationSteps: {
    personalInfo: {
      completed: { type: Boolean, default: false },
      completedDate: { type: Date },
    },
    bankDetails: {
      completed: { type: Boolean, default: false },
      completedDate: { type: Date },
    },
    emergencyContact: {
      completed: { type: Boolean, default: false },
      completedDate: { type: Date },
    },
    documentVerification: {
      completed: { type: Boolean, default: false },
      completedDate: { type: Date },
    },
    agreementSigned: {
      completed: { type: Boolean, default: false },
      completedDate: { type: Date },
      ipAddress: { type: String },
      userAgent: { type: String },
    },
  },

  // Timestamps
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Indexes for better performance
userSchema.index({ email: 1 });
userSchema.index({ emailConfirmationToken: 1 });
userSchema.index({ passwordResetToken: 1 });
userSchema.index({ hostApplicationStatus: 1 });
userSchema.index({ 'verificationDocuments.verificationStatus': 1 });

// Virtual for account lock status
userSchema.virtual('isLocked').get(function () {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

// Virtual for application completion percentage
userSchema.virtual('applicationProgress').get(function () {
  const steps = this.applicationSteps;
  const completed = Object.values(steps).filter(
    (step) => step.completed
  ).length;
  const total = Object.keys(steps).length;
  return Math.round((completed / total) * 100);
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

// NEW: Host application methods
userSchema.methods.updateApplicationStep = function (
  stepName,
  additionalData = {}
) {
  if (this.applicationSteps[stepName]) {
    this.applicationSteps[stepName].completed = true;
    this.applicationSteps[stepName].completedDate = new Date();

    // Add any additional data (like IP address for agreement signing)
    Object.assign(this.applicationSteps[stepName], additionalData);
  }
  return this.save();
};

userSchema.methods.addVerificationDocument = function (documentData) {
  this.verificationDocuments.push({
    type: documentData.type,
    documentName: documentData.documentName,
    cloudinaryUrl: documentData.cloudinaryUrl,
    cloudinaryPublicId: documentData.cloudinaryPublicId,
    fileFormat: documentData.fileFormat,
  });
  return this.save();
};

userSchema.methods.canBecomeHost = function () {
  return (
    this.isEmailConfirmed &&
    !this.isHost &&
    this.hostApplicationStatus !== 'pending'
  );
};

userSchema.methods.submitHostApplication = function () {
  this.hostApplicationStatus = 'pending';
  this.hostApplicationDate = new Date();
  return this.save();
};

// Update profile method
userSchema.methods.updateProfile = function (profileData) {
  const allowedFields = [
    'firstName',
    'lastName',
    'phone',
    'phoneNumber',
    'avatar',
    'bio',
    'about',
    'dateOfBirth',
    'address',
    'emergencyContact',
    'hostProfile',
  ];

  allowedFields.forEach((field) => {
    if (profileData[field] !== undefined) {
      if (
        ['address', 'emergencyContact', 'hostProfile'].includes(field) &&
        typeof profileData[field] === 'object'
      ) {
        this[field] = { ...this[field].toObject(), ...profileData[field] };
      } else {
        this[field] = profileData[field];
      }
    }
  });

  return this.save();
};

// Update bank details (hosts only)
userSchema.methods.updateBankDetails = function (bankData) {
  if (!this.isHost && this.hostApplicationStatus !== 'pending') {
    throw new Error(
      'Only hosts or pending host applicants can update bank details'
    );
  }

  const allowedBankFields = [
    'accountHolderName',
    'bankName',
    'accountNumber',
    'routingNumber',
    'swiftCode',
    'iban',
    'bankCode',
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
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $unset: { lockUntil: 1 },
      $set: { loginAttempts: 1 },
    });
  }

  const updates = { $inc: { loginAttempts: 1 } };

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
