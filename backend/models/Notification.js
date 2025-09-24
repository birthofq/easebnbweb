const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  // Who receives this notification
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // Who/what triggered this notification
  sender: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false // System notifications don't have a sender
  },
  
  // Notification type for categorization and icons
  type: {
    type: String,
    enum: [
      // Booking related
      'booking_request',      // Host receives: New booking request
      'booking_approved',     // Guest receives: Booking approved by host
      'booking_rejected',     // Guest receives: Booking rejected by host  
      'booking_timeout',      // Guest receives: Booking request expired
      'booking_confirmed',    // Host receives: Booking payment completed
      'booking_cancelled',    // Both: Booking cancelled
      'booking_reminder',     // Both: Check-in/check-out reminders
      
      // Payment related
      'payment_received',     // Host receives: Payment completed
      'payment_failed',       // Guest receives: Payment failed
      'payout_processed',     // Host receives: Payout sent to bank
      
      // Host application related
      'host_application_submitted',  // Admin receives: New host application
      'host_application_approved',   // User receives: Host application approved
      'host_application_rejected',   // User receives: Host application rejected
      
      // Property related
      'property_approved',    // Host receives: Property listing approved
      'property_rejected',    // Host receives: Property listing rejected
      'property_suspended',   // Host receives: Property suspended
      
      // System notifications
      'welcome',             // User receives: Welcome to platform
      'email_verified',      // User receives: Email verified successfully
      'password_changed',    // User receives: Password changed
      'account_suspended',   // User receives: Account suspended
      
      // Admin notifications
      'new_user_registered', // Admin receives: New user registered
      'new_property_submitted', // Admin receives: New property needs review
      'dispute_created',     // Admin receives: New booking dispute
      'system_alert'         // Admin receives: System alerts
    ],
    required: true,
    index: true
  },
  
  // Notification title (short)
  title: {
    type: String,
    required: true,
    maxlength: 100
  },
  
  // Notification message (detailed)
  message: {
    type: String,
    required: true,
    maxlength: 500
  },
  
  // Related entities for context
  relatedBooking: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    required: false
  },
  
  relatedProperty: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Property', 
    required: false
  },
  
  relatedUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: false
  },
  
  // Additional data (flexible for different notification types)
  data: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  
  // Notification status
  read: {
    type: Boolean,
    default: false,
    index: true
  },
  
  readAt: {
    type: Date,
    required: false
  },
  
  // Priority level
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  
  // Action URL (where to navigate when clicked)
  actionUrl: {
    type: String,
    required: false
  },
  
  // Email sent flag
  emailSent: {
    type: Boolean,
    default: false
  },
  
  emailSentAt: {
    type: Date,
    required: false
  },
  
  // Expiry date (for temporary notifications)
  expiresAt: {
    type: Date,
    required: false
  }
}, {
  timestamps: true
});

// Indexes for performance
notificationSchema.index({ recipient: 1, read: 1, createdAt: -1 });
notificationSchema.index({ recipient: 1, type: 1 });
notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Virtual for time ago
notificationSchema.virtual('timeAgo').get(function() {
  const now = new Date();
  const diff = now - this.createdAt;
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) return `${days}d ago`;
  if (hours > 0) return `${hours}h ago`;
  if (minutes > 0) return `${minutes}m ago`;
  return 'Just now';
});

// Instance methods
notificationSchema.methods.markAsRead = async function() {
  this.read = true;
  this.readAt = new Date();
  return await this.save();
};

// Static methods
notificationSchema.statics.createNotification = async function(notificationData) {
  try {
    const notification = new this(notificationData);
    await notification.save();
    
    // Populate for return
    await notification.populate([
      { path: 'sender', select: 'firstName lastName avatar' },
      { path: 'relatedBooking', select: 'checkIn checkOut totalPrice' },
      { path: 'relatedProperty', select: 'title images' },
      { path: 'relatedUser', select: 'firstName lastName avatar' }
    ]);
    
    return notification;
  } catch (error) {
    throw new Error(`Failed to create notification: ${error.message}`);
  }
};

notificationSchema.statics.getUnreadCount = async function(userId) {
  return await this.countDocuments({ 
    recipient: userId, 
    read: false 
  });
};

notificationSchema.statics.markAllAsRead = async function(userId) {
  return await this.updateMany(
    { recipient: userId, read: false },
    { 
      read: true, 
      readAt: new Date() 
    }
  );
};

notificationSchema.statics.getUserNotifications = async function(userId, options = {}) {
  const {
    page = 1,
    limit = 20,
    type,
    unreadOnly = false
  } = options;
  
  const query = { recipient: userId };
  if (type) query.type = type;
  if (unreadOnly) query.read = false;
  
  return await this.find(query)
    .populate([
      { path: 'sender', select: 'firstName lastName avatar' },
      { path: 'relatedBooking', select: 'checkIn checkOut totalPrice status' },
      { path: 'relatedProperty', select: 'title images location' },
      { path: 'relatedUser', select: 'firstName lastName avatar' }
    ])
    .sort({ createdAt: -1 })
    .limit(limit * 1)
    .skip((page - 1) * limit);
};

// Helper function to get notification icon based on type
notificationSchema.statics.getNotificationIcon = function(type) {
  const icons = {
    // Booking related
    'booking_request': '📅',
    'booking_approved': '✅',
    'booking_rejected': '❌', 
    'booking_timeout': '⏰',
    'booking_confirmed': '🎉',
    'booking_cancelled': '🚫',
    'booking_reminder': '⏰',
    
    // Payment related
    'payment_received': '💰',
    'payment_failed': '💳',
    'payout_processed': '🏦',
    
    // Host application related
    'host_application_submitted': '🏠',
    'host_application_approved': '🎉',
    'host_application_rejected': '❌',
    
    // Property related
    'property_approved': '✅',
    'property_rejected': '❌',
    'property_suspended': '⚠️',
    
    // System notifications
    'welcome': '👋',
    'email_verified': '✅',
    'password_changed': '🔒',
    'account_suspended': '🚫',
    
    // Admin notifications
    'new_user_registered': '👤',
    'new_property_submitted': '🏠',
    'dispute_created': '⚖️',
    'system_alert': '🚨'
  };
  
  return icons[type] || '📢';
};

module.exports = mongoose.model('Notification', notificationSchema);