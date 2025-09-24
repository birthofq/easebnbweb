const nodemailer = require('nodemailer');

// Email configuration - you can use different providers
const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_APP_USER,
      pass: process.env.EMAIL_APP_PASSWORD, // App-specific password
    },
  });
};

// Send email function
const sendEmail = async (options) => {
  try {
    // Create transporter
    const transporter = createTransporter();

    // Define email options
    const mailOptions = {
      from: `${process.env.EMAIL_FROM_NAME || 'Your App'} <${
        process.env.EMAIL_FROM
      }>`,
      to: options.to,
      subject: options.subject,
      text: options.text,
      html: options.html,
    };

    // Send email
    const info = await transporter.sendMail(mailOptions);

    console.log('Email sent successfully:', info.messageId);
    return {
      success: true,
      messageId: info.messageId,
    };
  } catch (error) {
    console.error('Email sending failed:', error);
    throw new Error(`Failed to send email: ${error.message}`);
  }
};

// Email templates
const emailTemplates = {
  // Email confirmation template
  confirmEmail: (name, confirmUrl) => ({
    subject: 'Confirm Your Email Address',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #333; margin-bottom: 10px;">Welcome to Our Platform!</h1>
        </div>
        
        <div style="background-color: #f8f9fa; padding: 30px; border-radius: 10px; margin-bottom: 30px;">
          <h2 style="color: #333; margin-bottom: 20px;">Hi ${name}! 👋</h2>
          <p style="color: #666; line-height: 1.6; margin-bottom: 25px;">
            Thank you for signing up! To complete your registration and access all features, 
            please confirm your email address by clicking the button below:
          </p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${confirmUrl}" 
               style="background-color: #ff5a5f; color: white; padding: 15px 35px; 
                      text-decoration: none; border-radius: 8px; display: inline-block;
                      font-weight: bold; font-size: 16px;">
              ✓ Confirm Email Address
            </a>
          </div>
          
          <p style="color: #999; font-size: 14px; text-align: center;">
            Or copy and paste this link in your browser:
          </p>
          <p style="word-break: break-all; color: #007bff; text-align: center; font-size: 14px;">
            ${confirmUrl}
          </p>
        </div>
        
        <div style="border-top: 1px solid #eee; padding-top: 20px;">
          <p style="color: #999; font-size: 12px; text-align: center;">
            ⏰ This link will expire in 24 hours.<br>
            If you didn't create an account, please ignore this email.
          </p>
        </div>
      </div>
    `,
    text: `Hi ${name}! Welcome to our platform. Please confirm your email by visiting: ${confirmUrl}`,
  }),

  // Password reset template
  resetPassword: (name, resetUrl) => ({
    subject: 'Password Reset Request',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #333; margin-bottom: 10px;">Password Reset</h1>
        </div>
        
        <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 30px; border-radius: 10px; margin-bottom: 30px;">
          <h2 style="color: #856404; margin-bottom: 20px;">Hi ${name},</h2>
          <p style="color: #856404; line-height: 1.6; margin-bottom: 25px;">
            We received a request to reset your password. If you made this request, 
            click the button below to set a new password:
          </p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${resetUrl}" 
               style="background-color: #dc3545; color: white; padding: 15px 35px; 
                      text-decoration: none; border-radius: 8px; display: inline-block;
                      font-weight: bold; font-size: 16px;">
              🔐 Reset Password
            </a>
          </div>
          
          <p style="color: #856404; font-size: 14px; text-align: center;">
            Or copy and paste this link in your browser:
          </p>
          <p style="word-break: break-all; color: #dc3545; text-align: center; font-size: 14px;">
            ${resetUrl}
          </p>
        </div>
        
        <div style="border-top: 1px solid #eee; padding-top: 20px;">
          <p style="color: #999; font-size: 12px; text-align: center;">
            ⚠️ <strong>This link will expire in 10 minutes.</strong><br>
            If you didn't request this password reset, please ignore this email.<br>
            Your password will remain unchanged.
          </p>
        </div>
      </div>
    `,
    text: `Hi ${name}! Reset your password by visiting: ${resetUrl} (expires in 10 minutes)`,
  }),

  // Welcome email after confirmation
  welcome: (name) => ({
    subject: '🎉 Welcome! Your email is confirmed',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #28a745; margin-bottom: 10px;">🎉 Welcome Aboard!</h1>
        </div>
        
        <div style="background-color: #d4edda; border: 1px solid #c3e6cb; padding: 30px; border-radius: 10px; margin-bottom: 30px;">
          <h2 style="color: #155724; margin-bottom: 20px;">Hi ${name}!</h2>
          <p style="color: #155724; line-height: 1.6; margin-bottom: 20px;">
            🎊 Congratulations! Your email address has been successfully confirmed. 
            You now have full access to all our features!
          </p>
          <p style="color: #155724; line-height: 1.6;">
            Thank you for joining our community. We're excited to have you on board!
          </p>
        </div>
        
        <div style="text-align: center;">
          <p style="color: #666; margin-bottom: 15px;">Ready to get started?</p>
          <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" 
             style="background-color: #28a745; color: white; padding: 12px 25px; 
                    text-decoration: none; border-radius: 6px; display: inline-block;">
            Go to Dashboard
          </a>
        </div>
      </div>
    `,
    text: `Hi ${name}! Your email is confirmed. Welcome to our platform!`,
  }),

  // Password reset success confirmation
  passwordResetSuccess: (name) => ({
    subject: '✅ Password Reset Successful',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #28a745; margin-bottom: 10px;">✅ Password Updated</h1>
        </div>
        
        <div style="background-color: #d4edda; border: 1px solid #c3e6cb; padding: 30px; border-radius: 10px; margin-bottom: 30px;">
          <h2 style="color: #155724; margin-bottom: 20px;">Hi ${name},</h2>
          <p style="color: #155724; line-height: 1.6; margin-bottom: 20px;">
            Your password has been successfully reset. You can now log in with your new password.
          </p>
        </div>
        
        <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 20px; border-radius: 8px;">
          <p style="color: #856404; font-size: 14px; margin: 0;">
            🔒 <strong>Security Note:</strong> If you didn't make this change, 
            please contact our support team immediately.
          </p>
        </div>
      </div>
    `,
    text: `Hi ${name}! Your password has been successfully reset.`,
  }),

  // Password change success confirmation
  passwordChangeSuccess: (name) => ({
    subject: '✅ Password Changed Successful',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #28a745; margin-bottom: 10px;">✅ Password Updated</h1>
        </div>
        
        <div style="background-color: #d4edda; border: 1px solid #c3e6cb; padding: 30px; border-radius: 10px; margin-bottom: 30px;">
          <h2 style="color: #155724; margin-bottom: 20px;">Hi ${name},</h2>
          <p style="color: #155724; line-height: 1.6; margin-bottom: 20px;">
            Your password has been successfully updated. You can now log in with your new password.
          </p>
        </div>
        
        <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 20px; border-radius: 8px;">
          <p style="color: #856404; font-size: 14px; margin: 0;">
            🔒 <strong>Security Note:</strong> If you didn't make this change, 
            please contact our support team immediately.
          </p>
        </div>
      </div>
    `,
    text: `Hi ${name}! Your password has been successfully updated.`,
  }),

  // Booking confirmation template
  bookingConfirmation: (name, bookingDetails) => ({
    subject: '🏠 Your Booking is Confirmed!',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #28a745;">🎉 Booking Confirmed!</h1>
        </div>
        
        <div style="background-color: #d4edda; padding: 30px; border-radius: 10px;">
          <h2 style="color: #155724;">Hi ${name}!</h2>
          <div style="background-color: white; padding: 20px; border-radius: 8px;">
            <h3 style="color: #333;">Your Booking Details:</h3>
            <p><strong>Property:</strong> ${bookingDetails.propertyName}</p>
            <p><strong>Check-in:</strong> ${bookingDetails.checkIn}</p>
            <p><strong>Check-out:</strong> ${bookingDetails.checkOut}</p>
            <p><strong>Total Amount:</strong> ₦${bookingDetails.amount}</p>
          </div>
        </div>
      </div>
    `,
    text: `Hi ${name}! Your booking for ${bookingDetails.propertyName} is confirmed.`,
  }),

  // Host booking request notification (30 minutes to approve)
  hostBookingRequest: (name, bookingDetails, approvalLink, expiryTime) => ({
    subject: '⏰ New Booking Request - Action Required',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #ff5a5f;">🏠 New Booking Request!</h1>
          <p style="color: #dc3545; font-weight: bold; font-size: 18px;">⏰ ${expiryTime} to respond</p>
        </div>
        
        <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 30px; border-radius: 10px; margin-bottom: 20px;">
          <h2 style="color: #856404; margin-bottom: 20px;">Hi ${name}!</h2>
          <p style="color: #856404; line-height: 1.6; margin-bottom: 20px;">
            You have a new booking request for your property. Please review and respond within ${expiryTime}.
          </p>
          
          <div style="background-color: white; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-bottom: 15px;">Booking Details:</h3>
            <p style="margin: 8px 0;"><strong>Property:</strong> ${bookingDetails.propertyName}</p>
            <p style="margin: 8px 0;"><strong>Guest:</strong> ${bookingDetails.guestName}</p>
            <p style="margin: 8px 0;"><strong>Check-in:</strong> ${bookingDetails.checkIn}</p>
            <p style="margin: 8px 0;"><strong>Check-out:</strong> ${bookingDetails.checkOut}</p>
            <p style="margin: 8px 0;"><strong>Guests:</strong> ${bookingDetails.guests}</p>
            <p style="margin: 8px 0;"><strong>Total Amount:</strong> ₦${bookingDetails.amount}</p>
            <p style="margin: 8px 0;"><strong>Booking ID:</strong> ${bookingDetails.bookingId}</p>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${approvalLink}" 
               style="background-color: #28a745; color: white; padding: 15px 30px; 
                      text-decoration: none; border-radius: 8px; display: inline-block;
                      font-weight: bold; font-size: 16px; margin-right: 10px;">
              ✅ Review & Approve
            </a>
          </div>
          
          <p style="color: #856404; font-size: 14px; text-align: center; margin: 15px 0;">
            Or copy and paste this link: <br>
            <span style="word-break: break-all;">${approvalLink}</span>
          </p>
        </div>
        
        <div style="background-color: #f8d7da; border: 1px solid #f5c6cb; padding: 20px; border-radius: 8px;">
          <p style="color: #721c24; font-size: 14px; margin: 0; text-align: center;">
            ⚠️ <strong>Important:</strong> If you don't respond within ${expiryTime}, 
            the booking request will be automatically rejected.
          </p>
        </div>
      </div>
    `,
    text: `Hi ${name}! New booking request from ${bookingDetails.guestName} for ${bookingDetails.propertyName}. You have ${expiryTime} to respond. Visit: ${approvalLink}`,
  }),

  // Host booking notification (confirmed booking)
  hostBookingNotification: (name, bookingDetails) => ({
    subject: '✅ Booking Confirmed for Your Property',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #28a745;">✅ Booking Confirmed!</h1>
        </div>
        
        <div style="background-color: #d4edda; border: 1px solid #c3e6cb; padding: 30px; border-radius: 10px;">
          <h2 style="color: #155724; margin-bottom: 20px;">Hi ${name}!</h2>
          <p style="color: #155724; line-height: 1.6; margin-bottom: 20px;">
            Great news! A booking for your property has been confirmed and paid for.
          </p>
          
          <div style="background-color: white; padding: 20px; border-radius: 8px;">
            <h3 style="color: #333; margin-bottom: 15px;">Confirmed Booking Details:</h3>
            <p style="margin: 8px 0;"><strong>Property:</strong> ${bookingDetails.propertyName}</p>
            <p style="margin: 8px 0;"><strong>Guest:</strong> ${bookingDetails.guestName}</p>
            <p style="margin: 8px 0;"><strong>Check-in:</strong> ${bookingDetails.checkIn}</p>
            <p style="margin: 8px 0;"><strong>Check-out:</strong> ${bookingDetails.checkOut}</p>
            <p style="margin: 8px 0;"><strong>Total Amount:</strong> ₦${bookingDetails.amount}</p>
            <p style="margin: 8px 0;"><strong>Your Earnings (96%):</strong> ₦${Math.round(bookingDetails.amount * 0.96)}</p>
          </div>
        </div>
      </div>
    `,
    text: `Hi ${name}! Booking confirmed for ${bookingDetails.propertyName} by ${bookingDetails.guestName}. You'll earn ₦${Math.round(bookingDetails.amount * 0.96)}.`,
  }),

  // Booking approved by host notification (to guest)
  bookingApproved: (name, bookingDetails, paymentLink) => ({
    subject: '🎉 Your Booking Request Approved!',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #28a745;">🎉 Booking Approved!</h1>
        </div>
        
        <div style="background-color: #d4edda; border: 1px solid #c3e6cb; padding: 30px; border-radius: 10px; margin-bottom: 20px;">
          <h2 style="color: #155724; margin-bottom: 20px;">Hi ${name}!</h2>
          <p style="color: #155724; line-height: 1.6; margin-bottom: 20px;">
            Great news! The host has approved your booking request. Now you can complete your payment to confirm your stay.
          </p>
          
          <div style="background-color: white; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-bottom: 15px;">Approved Booking Details:</h3>
            <p style="margin: 8px 0;"><strong>Property:</strong> ${bookingDetails.propertyName}</p>
            <p style="margin: 8px 0;"><strong>Check-in:</strong> ${bookingDetails.checkIn}</p>
            <p style="margin: 8px 0;"><strong>Check-out:</strong> ${bookingDetails.checkOut}</p>
            <p style="margin: 8px 0;"><strong>Total Amount:</strong> ₦${bookingDetails.amount}</p>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${paymentLink}" 
               style="background-color: #ff5a5f; color: white; padding: 15px 30px; 
                      text-decoration: none; border-radius: 8px; display: inline-block;
                      font-weight: bold; font-size: 16px;">
              💳 Complete Payment
            </a>
          </div>
        </div>
        
        <div style="background-color: #cce5ff; border: 1px solid #b3d9ff; padding: 20px; border-radius: 8px;">
          <p style="color: #004085; font-size: 14px; margin: 0; text-align: center;">
            📱 You'll receive your booking confirmation and check-in details after payment.
          </p>
        </div>
      </div>
    `,
    text: `Hi ${name}! Your booking request for ${bookingDetails.propertyName} has been approved! Complete payment: ${paymentLink}`,
  }),

  // Booking rejected by host notification (to guest)  
  bookingRejected: (name, bookingDetails, reason) => ({
    subject: '❌ Booking Request Not Approved',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #dc3545;">❌ Booking Request Update</h1>
        </div>
        
        <div style="background-color: #f8d7da; border: 1px solid #f5c6cb; padding: 30px; border-radius: 10px;">
          <h2 style="color: #721c24; margin-bottom: 20px;">Hi ${name},</h2>
          <p style="color: #721c24; line-height: 1.6; margin-bottom: 20px;">
            Unfortunately, your booking request was not approved by the host.
          </p>
          
          <div style="background-color: white; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="color: #333; margin-bottom: 15px;">Booking Details:</h3>
            <p style="margin: 8px 0;"><strong>Property:</strong> ${bookingDetails.propertyName}</p>
            <p style="margin: 8px 0;"><strong>Check-in:</strong> ${bookingDetails.checkIn}</p>
            <p style="margin: 8px 0;"><strong>Check-out:</strong> ${bookingDetails.checkOut}</p>
            ${reason ? `<p style="margin: 8px 0;"><strong>Reason:</strong> ${reason}</p>` : ''}
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" 
               style="background-color: #ff5a5f; color: white; padding: 12px 25px; 
                      text-decoration: none; border-radius: 8px; display: inline-block;
                      font-weight: bold;">
              🔍 Find Other Properties
            </a>
          </div>
        </div>
      </div>
    `,
    text: `Hi ${name}, your booking request for ${bookingDetails.propertyName} was not approved. ${reason ? 'Reason: ' + reason : ''}`,
  }),

  // Booking timeout notification (to guest)
  bookingTimeout: (name, propertyName, bookingId) => ({
    subject: '⏰ Booking Request Expired',
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="color: #ffc107;">⏰ Booking Request Expired</h1>
        </div>
        
        <div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 30px; border-radius: 10px;">
          <h2 style="color: #856404; margin-bottom: 20px;">Hi ${name},</h2>
          <p style="color: #856404; line-height: 1.6; margin-bottom: 20px;">
            Your booking request for <strong>${propertyName}</strong> has expired as the host didn't respond within the 30-minute window.
          </p>
          <p style="color: #856404; line-height: 1.6;">
            Don't worry! You can make a new booking request for this or other properties.
          </p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="${process.env.FRONTEND_URL || 'http://localhost:3000'}" 
               style="background-color: #ff5a5f; color: white; padding: 12px 25px; 
                      text-decoration: none; border-radius: 8px; display: inline-block;
                      font-weight: bold;">
              🔍 Browse Properties
            </a>
          </div>
        </div>
      </div>
    `,
    text: `Hi ${name}, your booking request for ${propertyName} has expired. The host didn't respond within 30 minutes.`,
  }),
};

// Helper function to send templated emails
const sendTemplatedEmail = async (to, templateName, data) => {
  if (!emailTemplates[templateName]) {
    throw new Error(`Email template '${templateName}' not found`);
  }

  let template;
  switch (templateName) {
    case 'confirmEmail':
    case 'resetPassword':
      template = emailTemplates[templateName](data.name, data.url);
      break;
    case 'hostBookingRequest':
      template = emailTemplates[templateName](data.name, data.bookingDetails, data.approvalLink, data.expiryTime);
      break;
    case 'bookingApproved':
      template = emailTemplates[templateName](data.name, data.bookingDetails, data.paymentLink);
      break;
    case 'bookingRejected':
      template = emailTemplates[templateName](data.name, data.bookingDetails, data.reason);
      break;
    case 'bookingTimeout':
      template = emailTemplates[templateName](data.name, data.propertyName, data.bookingId);
      break;
    case 'bookingConfirmation':
    case 'hostBookingNotification':
      template = emailTemplates[templateName](data.name, data.bookingDetails);
      break;
    default:
      template = emailTemplates[templateName](data.name);
  }

  return await sendEmail({
    to,
    subject: template.subject,
    html: template.html,
    text: template.text,
  });
};

module.exports = {
  sendEmail,
  sendTemplatedEmail,
  emailTemplates,
};
