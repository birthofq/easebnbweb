const Notification = require('../models/Notification');
const { sendTemplatedEmail } = require('./emailService');

// Helper function to create a notification with optional email
const createNotification = async (notificationData, sendEmail = true) => {
  try {
    // Create the notification in database
    const notification = await Notification.createNotification(notificationData);
    
    // Send email if requested and recipient has email
    if (sendEmail && notification.recipient) {
      try {
        const User = require('../models/User');
        const recipient = await User.findById(notification.recipient);
        
        if (recipient && recipient.email) {
          const emailData = await prepareEmailData(notification, recipient);
          if (emailData) {
            await sendTemplatedEmail(recipient.email, emailData.template, emailData.data);
            
            // Update notification to mark email as sent
            notification.emailSent = true;
            notification.emailSentAt = new Date();
            await notification.save();
          }
        }
      } catch (emailError) {
        console.error('Failed to send notification email:', emailError);
        // Don't throw error - notification is still created
      }
    }
    
    return notification;
  } catch (error) {
    console.error('Failed to create notification:', error);
    throw error;
  }
};

// Prepare email data based on notification type
const prepareEmailData = async (notification, recipient) => {
  const { type, data, relatedBooking, relatedProperty, sender } = notification;
  
  switch (type) {
    case 'booking_request':
      return {
        template: 'hostBookingRequest',
        data: {
          name: recipient.firstName,
          bookingDetails: data.bookingDetails,
          approvalLink: data.approvalLink,
          expiryTime: data.expiryTime
        }
      };
      
    case 'booking_approved':
      return {
        template: 'bookingApproved',
        data: {
          name: recipient.firstName,
          bookingDetails: data.bookingDetails,
          paymentLink: data.paymentLink
        }
      };
      
    case 'booking_rejected':
      return {
        template: 'bookingRejected',
        data: {
          name: recipient.firstName,
          bookingDetails: data.bookingDetails,
          reason: data.reason
        }
      };
      
    case 'booking_timeout':
      return {
        template: 'bookingTimeout',
        data: {
          name: recipient.firstName,
          propertyName: data.propertyName,
          bookingId: data.bookingId
        }
      };
      
    case 'booking_confirmed':
      return {
        template: 'hostBookingNotification',
        data: {
          name: recipient.firstName,
          bookingDetails: data.bookingDetails
        }
      };
      
    case 'payment_received':
      return {
        template: 'bookingConfirmation',
        data: {
          name: recipient.firstName,
          bookingDetails: data.bookingDetails
        }
      };
      
    default:
      // For other notification types, don't send email (in-app only)
      return null;
  }
};

// Specific notification creators for different scenarios
const notificationCreators = {
  
  // Booking request notification to host
  async bookingRequest(hostId, bookingData) {
    return await createNotification({
      recipient: hostId,
      sender: bookingData.guestId,
      type: 'booking_request',
      title: `New booking request from ${bookingData.guestName}`,
      message: `${bookingData.guestName} wants to book ${bookingData.propertyName} from ${bookingData.checkIn} to ${bookingData.checkOut}. You have 30 minutes to respond.`,
      relatedBooking: bookingData.bookingId,
      relatedProperty: bookingData.propertyId,
      relatedUser: bookingData.guestId,
      priority: 'high',
      actionUrl: `/host/reservations?booking=${bookingData.bookingId}`,
      data: {
        bookingDetails: {
          bookingId: bookingData.bookingId,
          propertyName: bookingData.propertyName,
          guestName: bookingData.guestName,
          checkIn: bookingData.checkIn,
          checkOut: bookingData.checkOut,
          guests: bookingData.guests,
          amount: bookingData.amount
        },
        approvalLink: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/host/reservations?booking=${bookingData.bookingId}`,
        expiryTime: '30 minutes'
      },
      expiresAt: new Date(Date.now() + 30 * 60 * 1000) // 30 minutes
    });
  },
  
  // Booking approved notification to guest
  async bookingApproved(guestId, bookingData) {
    return await createNotification({
      recipient: guestId,
      sender: bookingData.hostId,
      type: 'booking_approved',
      title: `Booking request approved!`,
      message: `Your booking request for ${bookingData.propertyName} has been approved. Complete your payment to confirm.`,
      relatedBooking: bookingData.bookingId,
      relatedProperty: bookingData.propertyId,
      priority: 'high',
      actionUrl: `/bookings/${bookingData.bookingId}/payment`,
      data: {
        bookingDetails: {
          bookingId: bookingData.bookingId,
          propertyName: bookingData.propertyName,
          checkIn: bookingData.checkIn,
          checkOut: bookingData.checkOut,
          amount: bookingData.amount
        },
        paymentLink: `${process.env.FRONTEND_URL || 'http://localhost:3000'}/bookings/${bookingData.bookingId}/payment`
      }
    });
  },
  
  // Booking rejected notification to guest
  async bookingRejected(guestId, bookingData) {
    return await createNotification({
      recipient: guestId,
      sender: bookingData.hostId,
      type: 'booking_rejected',
      title: `Booking request not approved`,
      message: `Unfortunately, your booking request for ${bookingData.propertyName} was not approved.${bookingData.reason ? ' Reason: ' + bookingData.reason : ''}`,
      relatedBooking: bookingData.bookingId,
      relatedProperty: bookingData.propertyId,
      priority: 'medium',
      actionUrl: `/property/${bookingData.propertyId}`,
      data: {
        bookingDetails: {
          propertyName: bookingData.propertyName,
          checkIn: bookingData.checkIn,
          checkOut: bookingData.checkOut
        },
        reason: bookingData.reason
      }
    });
  },
  
  // Booking timeout notification to guest
  async bookingTimeout(guestId, bookingData) {
    return await createNotification({
      recipient: guestId,
      type: 'booking_timeout',
      title: `Booking request expired`,
      message: `Your booking request for ${bookingData.propertyName} expired as the host didn't respond within 30 minutes.`,
      relatedBooking: bookingData.bookingId,
      relatedProperty: bookingData.propertyId,
      priority: 'medium',
      actionUrl: `/property/${bookingData.propertyId}`,
      data: {
        propertyName: bookingData.propertyName,
        bookingId: bookingData.bookingId
      }
    });
  },
  
  // Booking confirmed notification to host
  async bookingConfirmed(hostId, bookingData) {
    return await createNotification({
      recipient: hostId,
      sender: bookingData.guestId,
      type: 'booking_confirmed',
      title: `Booking confirmed and paid!`,
      message: `${bookingData.guestName} has completed payment for ${bookingData.propertyName}. You'll earn ₦${Math.round(bookingData.amount * 0.96)}.`,
      relatedBooking: bookingData.bookingId,
      relatedProperty: bookingData.propertyId,
      relatedUser: bookingData.guestId,
      priority: 'high',
      actionUrl: `/host/bookings/${bookingData.bookingId}`,
      data: {
        bookingDetails: {
          bookingId: bookingData.bookingId,
          propertyName: bookingData.propertyName,
          guestName: bookingData.guestName,
          checkIn: bookingData.checkIn,
          checkOut: bookingData.checkOut,
          amount: bookingData.amount
        }
      }
    });
  },
  
  // Payment received notification to guest
  async paymentReceived(guestId, bookingData) {
    return await createNotification({
      recipient: guestId,
      type: 'payment_received',
      title: `Payment confirmed!`,
      message: `Your payment for ${bookingData.propertyName} has been confirmed. Check-in details will be provided closer to your stay.`,
      relatedBooking: bookingData.bookingId,
      relatedProperty: bookingData.propertyId,
      priority: 'high',
      actionUrl: `/bookings/${bookingData.bookingId}`,
      data: {
        bookingDetails: {
          bookingId: bookingData.bookingId,
          propertyName: bookingData.propertyName,
          checkIn: bookingData.checkIn,
          checkOut: bookingData.checkOut,
          amount: bookingData.amount
        }
      }
    });
  },
  
  // Host application submitted notification to admin
  async hostApplicationSubmitted(adminId, applicationData) {
    return await createNotification({
      recipient: adminId,
      sender: applicationData.userId,
      type: 'host_application_submitted',
      title: `New host application`,
      message: `${applicationData.userName} has applied to become a host. Review required.`,
      relatedUser: applicationData.userId,
      priority: 'medium',
      actionUrl: `/admin/host-applications`,
      data: {
        userName: applicationData.userName,
        userId: applicationData.userId
      }
    }, false); // No email for admin notifications
  },
  
  // Welcome notification for new users
  async welcome(userId, userData) {
    return await createNotification({
      recipient: userId,
      type: 'welcome',
      title: `Welcome to Khomphy!`,
      message: `Welcome ${userData.firstName}! Your account has been created successfully. Start exploring amazing properties.`,
      priority: 'low',
      actionUrl: `/dashboard`,
      data: {
        firstName: userData.firstName
      }
    }, false); // Welcome email is sent separately
  },
  
  // Email verified notification
  async emailVerified(userId, userData) {
    return await createNotification({
      recipient: userId,
      type: 'email_verified',
      title: `Email verified successfully!`,
      message: `Your email address has been verified. You now have full access to all features.`,
      priority: 'medium',
      actionUrl: `/dashboard`,
      data: {
        firstName: userData.firstName
      }
    }, false); // Email verification confirmation is sent separately
  }
};

// Get notifications for a user
const getUserNotifications = async (userId, options = {}) => {
  return await Notification.getUserNotifications(userId, options);
};

// Get unread notification count
const getUnreadCount = async (userId) => {
  return await Notification.getUnreadCount(userId);
};

// Mark notification as read
const markAsRead = async (notificationId, userId) => {
  const notification = await Notification.findOne({
    _id: notificationId,
    recipient: userId
  });
  
  if (!notification) {
    throw new Error('Notification not found');
  }
  
  return await notification.markAsRead();
};

// Mark all notifications as read
const markAllAsRead = async (userId) => {
  return await Notification.markAllAsRead(userId);
};

// Delete old read notifications (cleanup job)
const cleanupOldNotifications = async (daysOld = 30) => {
  const cutoffDate = new Date(Date.now() - (daysOld * 24 * 60 * 60 * 1000));
  
  return await Notification.deleteMany({
    read: true,
    readAt: { $lt: cutoffDate }
  });
};

module.exports = {
  createNotification,
  notificationCreators,
  getUserNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead,
  cleanupOldNotifications
};