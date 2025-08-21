const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { sendTemplatedEmail } = require('../utils/emailService');
const router = express.Router();
const mongoose = require('mongoose');
const Property = require('../models/Property');
const Booking = require('../models/Booking');
const Review = require('../models/Review');

/**
 * @swagger
 * components:
 *   schemas:
 *     LoginRequest:
 *       type: object
 *       required:
 *         - email
 *         - password
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *           description: User's email address
 *           example: john.doe@example.com
 *         password:
 *           type: string
 *           minLength: 8
 *           description: User's password
 *           example: SecurePass123!
 *
 *     RegisterRequest:
 *       type: object
 *       required:
 *         - firstName
 *         - lastName
 *         - email
 *         - password
 *         - confirmPassword
 *       properties:
 *         firstName:
 *           type: string
 *           minLength: 2
 *           maxLength: 50
 *           description: User's first name
 *           example: John
 *         lastName:
 *           type: string
 *           minLength: 2
 *           maxLength: 50
 *           description: User's last name
 *           example: Doe
 *         email:
 *           type: string
 *           format: email
 *           description: User's email address
 *           example: john.doe@example.com
 *         password:
 *           type: string
 *           minLength: 8
 *           description: User's password (must contain uppercase, lowercase, number, and special character)
 *           example: SecurePass123!
 *         confirmPassword:
 *           type: string
 *           description: Password confirmation (must match password)
 *           example: SecurePass123!
 *         phone:
 *           type: string
 *           description: User's phone number (optional)
 *           example: +1234567890
 *
 *     AuthResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         message:
 *           type: string
 *           example: Login successful
 *         token:
 *           type: string
 *           description: JWT authentication token
 *           example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *         user:
 *           $ref: '#/components/schemas/User'
 *
 *     ForgotPasswordRequest:
 *       type: object
 *       required:
 *         - email
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *           description: Email address to send reset link
 *           example: john.doe@example.com
 *
 *     ResetPasswordRequest:
 *       type: object
 *       required:
 *         - token
 *         - password
 *         - confirmPassword
 *       properties:
 *         token:
 *           type: string
 *           description: Password reset token from email
 *           example: abc123def456
 *         password:
 *           type: string
 *           minLength: 8
 *           description: New password
 *           example: NewSecurePass123!
 *         confirmPassword:
 *           type: string
 *           description: Password confirmation
 *           example: NewSecurePass123!
 */

/**
 * @swagger
 * tags:
 *   name: Authentication
 *   description: User authentication and authorization endpoints
 */

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RegisterRequest'
 *     responses:
 *       201:
 *         description: User registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *             example:
 *               success: true
 *               message: User registered successfully! Please check your email to verify your account.
 *               token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *               user:
 *                 _id: 507f1f77bcf86cd799439011
 *                 firstName: John
 *                 lastName: Doe
 *                 email: john.doe@example.com
 *                 role: guest
 *                 isVerified: false
 *                 createdAt: 2023-12-01T10:00:00.000Z
 *       400:
 *         description: Validation error or email already exists
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             example:
 *               success: false
 *               message: Validation failed
 *               errors:
 *                 - field: email
 *                   message: Email already exists
 *       500:
 *         description: Internal server error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/AuthResponse'
 *             example:
 *               success: true
 *               message: Login successful
 *               token: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
 *               user:
 *                 _id: 507f1f77bcf86cd799439011
 *                 firstName: John
 *                 lastName: Doe
 *                 email: john.doe@example.com
 *                 role: guest
 *                 isVerified: true
 *                 lastLogin: 2023-12-01T10:00:00.000Z
 *       400:
 *         description: Invalid credentials or unverified email
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             example:
 *               success: false
 *               message: Invalid credentials
 *       429:
 *         description: Too many login attempts
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             example:
 *               success: false
 *               message: Too many authentication attempts. Account temporarily locked.
 *               retryAfter: 900
 */

/**
 * @swagger
 * /api/auth/forgot-password:
 *   post:
 *     summary: Request password reset
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ForgotPasswordRequest'
 *     responses:
 *       200:
 *         description: Reset link sent (always returns success for security)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 *             example:
 *               success: true
 *               message: If an account with that email exists, a password reset link has been sent.
 *       400:
 *         description: Validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *       429:
 *         description: Too many reset attempts
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 */

/**
 * @swagger
 * /api/auth/reset-password:
 *   post:
 *     summary: Reset password with token
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ResetPasswordRequest'
 *     responses:
 *       200:
 *         description: Password reset successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 *             example:
 *               success: true
 *               message: Password reset successfully
 *       400:
 *         description: Invalid or expired token, or validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             example:
 *               success: false
 *               message: Invalid or expired reset token
 */

/**
 * @swagger
 * /api/auth/verify-email/{token}:
 *   get:
 *     summary: Verify email address
 *     tags: [Authentication]
 *     parameters:
 *       - in: path
 *         name: token
 *         required: true
 *         schema:
 *           type: string
 *         description: Email verification token
 *         example: abc123def456ghi789
 *     responses:
 *       200:
 *         description: Email verified successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 *             example:
 *               success: true
 *               message: Email verified successfully
 *       400:
 *         description: Invalid or expired verification token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             example:
 *               success: false
 *               message: Invalid or expired verification token
 */

/**
 * @swagger
 * /api/auth/resend-verification:
 *   post:
 *     summary: Resend email verification
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *                 description: Email address to resend verification
 *                 example: john.doe@example.com
 *     responses:
 *       200:
 *         description: Verification email sent (always returns success for security)
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 *             example:
 *               success: true
 *               message: Verification email sent successfully
 *       400:
 *         description: User already verified or validation error
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             example:
 *               success: false
 *               message: User is already verified
 */

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get current user profile
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Current user profile
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                   example: true
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *             example:
 *               success: true
 *               user:
 *                 _id: 507f1f77bcf86cd799439011
 *                 firstName: John
 *                 lastName: Doe
 *                 email: john.doe@example.com
 *                 role: guest
 *                 isVerified: true
 *                 createdAt: 2023-12-01T10:00:00.000Z
 *       401:
 *         description: Unauthorized - Invalid or missing token
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Error'
 *             example:
 *               success: false
 *               message: Access denied. No token provided.
 */

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Logout user (client-side token removal)
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logout successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Success'
 *             example:
 *               success: true
 *               message: Logout successful
 */

const passwordRegex =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

// Rate limiting for password reset attempts
const resetAttempts = new Map();

// Helper function to check rate limiting
const checkRateLimit = (email, maxAttempts = 3, windowMs = 15 * 60 * 1000) => {
  const now = Date.now();
  const attempts = resetAttempts.get(email) || [];

  // Filter out attempts outside the time window
  const recentAttempts = attempts.filter(
    (timestamp) => now - timestamp < windowMs
  );

  if (recentAttempts.length >= maxAttempts) {
    return false;
  }

  recentAttempts.push(now);
  resetAttempts.set(email, recentAttempts);
  return true;
};

// Register (Updated to send confirmation email)
router.post('/register', async (req, res) => {
  try {
    const { firstName, lastName, email, password } = req.body;

    // Validate required fields
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({
        message: 'Please provide all required fields',
      });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Validate password strength
    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        message:
          'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
      });
    }

    // Create new user
    const user = new User({ firstName, lastName, email, password });

    // Generate email confirmation token
    const confirmToken = user.createEmailConfirmationToken();
    await user.save();

    // Send confirmation email
    try {
      const confirmURL = `${process.env.FRONTEND_URL}/auth/verify-email/${confirmToken}`;

      await sendTemplatedEmail(user.email, 'confirmEmail', {
        name: user.firstName,
        url: confirmURL,
      });

      // await sendEmail({
      //   to: user.email,
      //   subject: 'Confirm Your Email Address',
      //   html: `
      //     <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      //       <h2>Welcome to Our Platform!</h2>
      //       <p>Hi ${user.firstName},</p>
      //       <p>Thank you for signing up! Please confirm your email address by clicking the button below:</p>
      //       <div style="text-align: center; margin: 30px 0;">
      //         <a href="${confirmURL}"
      //            style="background-color: #007bff; color: white; padding: 12px 30px;
      //                   text-decoration: none; border-radius: 5px; display: inline-block;">
      //           Confirm Email Address
      //         </a>
      //       </div>
      //       <p>Or copy and paste this link in your browser:</p>
      //       <p style="word-break: break-all; color: #666;">${confirmURL}</p>
      //       <p>This link will expire in 24 hours.</p>
      //       <p>If you didn't create an account, please ignore this email.</p>
      //     </div>
      //   `,
      // });
    } catch (emailError) {
      console.error('Failed to send confirmation email:', emailError);
      // Don't fail registration if email fails
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '1d' }
    );

    res.status(201).json({
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        isHost: user.isHost,
        isEmailConfirmed: user.isEmailConfirmed,
      },
      message:
        'Registration successful! Please check your email to confirm your account.',
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Email Confirmation
router.get('/confirm-email/:token', async (req, res) => {
  try {
    const { token } = req.params;

    if (!token) {
      return res
        .status(400)
        .json({ message: 'Confirmation token is required' });
    }

    // Find user by confirmation token
    const user = await User.findByEmailConfirmationToken(token);

    if (!user) {
      return res.status(400).json({
        message: 'Invalid or expired confirmation token',
      });
    }

    // Confirm email and clear token
    user.isEmailConfirmed = true;
    user.emailConfirmationToken = undefined;
    user.emailConfirmationExpires = undefined;
    await user.save();

    // Send welcome email
    try {
      await sendTemplatedEmail(user.email, 'welcome', {
        name: user.firstName,
      });
      // await sendEmail({
      //   to: user.email,
      //   subject: 'Email Confirmed - Welcome to Khomphy!',
      //   html: `
      //     <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      //       <h2>Email Confirmed Successfully!</h2>
      //       <p>Hi ${user.firstName},</p>
      //       <p>Your email address has been confirmed. You now have full access to your account!</p>
      //       <p>Thank you for joining Khomphy.</p>
      //     </div>
      //   `,
      // });
    } catch (emailError) {
      console.error('Failed to send welcome email:', emailError);
    }

    res.json({
      message: 'Email confirmed successfully! You can now use all features.',
    });
  } catch (error) {
    console.error('Email confirmation error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Resend Email Confirmation
router.post('/resend-confirmation', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (user.isEmailConfirmed) {
      return res.status(400).json({ message: 'Email is already confirmed' });
    }

    // Check rate limiting
    if (!checkRateLimit(user.email, 3, 15 * 60 * 1000)) {
      return res.status(429).json({
        message: 'Too many confirmation emails sent. Please wait 15 minutes.',
      });
    }

    // Generate new confirmation token
    const confirmToken = user.createEmailConfirmationToken();
    await user.save();

    // Send confirmation email
    const confirmURL = `${process.env.FRONTEND_URL}/auth/verify-email/${confirmToken}`;

    await sendTemplatedEmail(user.email, 'confirmEmail', {
      name: user.firstName,
      url: confirmURL,
    });
    // await sendEmail({
    //   to: user.email,
    //   subject: 'Confirm Your Email Address',
    //   html: `
    //     <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
    //       <h2>Email Confirmation</h2>
    //       <p>Hi ${user.firstName},</p>
    //       <p>Please confirm your email address by clicking the button below:</p>
    //       <div style="text-align: center; margin: 30px 0;">
    //         <a href="${confirmURL}"
    //            style="background-color: #007bff; color: white; padding: 12px 30px;
    //                   text-decoration: none; border-radius: 5px; display: inline-block;">
    //           Confirm Email Address
    //         </a>
    //       </div>
    //       <p>This link will expire in 24 hours.</p>
    //     </div>
    //   `,
    // });

    res.json({ message: 'Confirmation email sent successfully!' });
  } catch (error) {
    console.error('Resend confirmation error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Login (Updated to check email confirmation)
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    console.log(`credentials: ${email}, ${password}`);

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: 'Please provide email and password' });
    }

    // Find user and check if account is locked
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Check if account is locked
    if (user.isLocked) {
      return res.status(423).json({
        message:
          'Account temporarily locked due to too many failed login attempts',
      });
    }

    // Compare password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      await user.incLoginAttempts();
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    // Reset login attempts on successful login
    if (user.loginAttempts > 0) {
      await user.updateOne({
        $unset: { loginAttempts: 1, lockUntil: 1 },
      });
    }

    // Update last login
    user.lastLogin = new Date();
    await user.save();

    // Generate JWT token
    const token = jwt.sign(
      { userId: user._id },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '1d' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        isHost: user.isHost,
        isEmailConfirmed: user.isEmailConfirmed,
        role: user.role,
        createdAt: user.createdAt,
      },
      // Warn if email not confirmed but allow login
      ...(user.isEmailConfirmed
        ? {}
        : {
            warning: 'Please confirm your email address to access all features',
          }),
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Forgot Password
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    if (!email) {
      return res.status(400).json({ message: 'Email is required' });
    }

    // Check rate limiting
    if (!checkRateLimit(email, 3, 15 * 60 * 1000)) {
      return res.status(429).json({
        message: 'Too many password reset attempts. Please wait 15 minutes.',
      });
    }

    // Find user
    const user = await User.findByEmail(email);

    // Always return success message to prevent email enumeration
    const successMessage =
      'If an account with that email exists, a password reset link has been sent.';

    if (!user) {
      return res.json({ message: successMessage });
    }

    // Generate reset token
    const resetToken = user.createPasswordResetToken();
    await user.save();

    // Send reset email
    try {
      const resetURL = `${process.env.FRONTEND_URL}/auth/reset-password/${resetToken}`;

      await sendTemplatedEmail(user.email, 'resetPassword', {
        name: user.firstName,
        url: resetURL,
      });
      // await sendEmail({
      //   to: user.email,
      //   subject: 'Password Reset Request',
      //   html: `
      //     <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      //       <h2>Password Reset Request</h2>
      //       <p>Hi ${user.firstName},</p>
      //       <p>You requested a password reset. Click the button below to reset your password:</p>
      //       <div style="text-align: center; margin: 30px 0;">
      //         <a href="${resetURL}"
      //            style="background-color: #ff5a5f; color: white; padding: 12px 30px;
      //                   text-decoration: none; border-radius: 5px; display: inline-block;">
      //           Reset Password
      //         </a>
      //       </div>
      //       <p>Or copy and paste this link in your browser:</p>
      //       <p style="word-break: break-all; color: #666;">${resetURL}</p>
      //       <p><strong>This link will expire in 10 minutes.</strong></p>
      //       <p>If you didn't request this password reset, please ignore this email.</p>
      //     </div>
      //   `,
      // });
    } catch (emailError) {
      console.error('Failed to send reset email:', emailError);
      return res.status(500).json({
        message: 'Failed to send reset email. Please try again.',
      });
    }

    res.json({ message: successMessage });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Verify Reset Token
router.get('/verify-reset-token/:token', async (req, res) => {
  try {
    const { token } = req.params;

    console.log('Reset token:', token);

    if (!token) {
      return res.status(400).json({
        message: 'Token is required',
      });
    }

    // Find user by reset token
    const user = await User.findByPasswordResetToken(token);

    if (!user) {
      return res.status(400).json({
        message: 'Invalid or expired reset token',
      });
    }

    // Return success with email (will be used to pre-fill the form)
    res.json({
      valid: true,
      email: user.email,
    });
  } catch (error) {
    console.error('Verify reset token error:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message,
    });
  }
});

// Reset Password
router.post('/reset-password/:token', async (req, res) => {
  try {
    const { token } = req.params;
    const { newPassword } = req.body;

    console.log('Reset token:', token);
    console.log('New password:', newPassword);

    if (!token || !newPassword) {
      return res.status(400).json({
        message: 'Token and new password are required',
      });
    }

    // Validate new password strength
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        message:
          'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character',
      });
    }

    // Find user by reset token
    const user = await User.findByPasswordResetToken(token);

    if (!user) {
      return res.status(400).json({
        message: 'Invalid or expired reset token',
      });
    }

    // Update password and clear reset token
    user.password = newPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;

    // Also clear any login attempts/locks
    user.loginAttempts = undefined;
    user.lockUntil = undefined;

    await user.save();

    // Send confirmation email
    try {
      await sendTemplatedEmail(user.email, 'passwordResetSuccess', {
        name: user.firstName,
      });
      // await sendEmail({
      //   to: user.email,
      //   subject: 'Password Reset Successful',
      //   html: `
      //     <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      //       <h2>Password Reset Successful</h2>
      //       <p>Hi ${user.firstName},</p>
      //       <p>Your password has been successfully reset.</p>
      //       <p>If you didn't make this change, please contact support immediately.</p>
      //       <p>For security, please log in with your new password.</p>
      //     </div>
      //   `,
      // });
    } catch (emailError) {
      console.error('Failed to send password reset confirmation:', emailError);
    }

    res.json({
      message:
        'Password reset successfully! You can now log in with your new password.',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get current user (existing route)
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete user account (CASCADE DELETE)
router.delete('/account', auth, async (req, res) => {
  try {
    const userId = req.user._id;

    // Get user to check if they are a host
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Start transaction for atomic operations
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      // 1. Delete all bookings where user is the guest
      const deletedGuestBookings = await Booking.deleteMany(
        { guest: userId },
        { session }
      );

      // 2. If user is a host, handle their properties
      if (user.isHost) {
        // Find all properties owned by this host
        const hostProperties = await Property.find({ host: userId }, null, {
          session,
        });

        for (const property of hostProperties) {
          // Check if any property has active bookings
          const activeBookings = await Booking.find(
            {
              property: property._id,
              status: { $in: ['pending', 'confirmed', 'checked-in'] },
            },
            null,
            { session }
          );

          if (activeBookings.length > 0) {
            // Cannot delete account - has active bookings
            await session.abortTransaction();
            return res.status(400).json({
              message:
                'Cannot delete account. You have active bookings for your properties. Please wait for all bookings to complete or be cancelled.',
              activeBookings: activeBookings.length,
            });
          }

          // Check for completed bookings (preserve data integrity)
          const completedBookings = await Booking.find(
            {
              property: property._id,
              status: 'completed',
            },
            null,
            { session }
          );

          if (completedBookings.length > 0) {
            // Archive the property instead of deleting to preserve booking history
            await Property.findByIdAndUpdate(
              property._id,
              {
                isActive: false,
                isArchived: true,
                archivedAt: new Date(),
                title: `[DELETED USER] ${property.title}`,
                description: 'Property owner account deleted',
              },
              { session }
            );
          } else {
            // No bookings - safe to delete property completely
            await Property.findByIdAndDelete(property._id, { session });
          }
        }

        // Delete reviews for host's properties
        await Review.deleteMany(
          {
            property: { $in: hostProperties.map((p) => p._id) },
          },
          { session }
        );
      }

      // 3. Delete reviews written by this user
      await Review.deleteMany({ guest: userId }, { session });

      // 4. Handle transactions (if Transaction model exists)
      try {
        const Transaction = require('../models/Transaction');
        await Transaction.deleteMany(
          {
            $or: [{ guest: userId }, { host: userId }],
          },
          { session }
        );
      } catch (error) {
        // Transaction model might not exist, continue
        console.log(
          'Transaction model not found, skipping transaction cleanup'
        );
      }

      // 5. Clean up any file uploads associated with the user
      if (user.verificationDocuments && user.verificationDocuments.length > 0) {
        // Delete files from cloud storage (if using Cloudinary)
        for (const doc of user.verificationDocuments) {
          try {
            if (doc.cloudinaryPublicId) {
              const cloudinary = require('cloudinary').v2;
              await cloudinary.uploader.destroy(doc.cloudinaryPublicId);
            }
          } catch (cloudinaryError) {
            console.error(
              'Error deleting file from Cloudinary:',
              cloudinaryError
            );
            // Continue with deletion even if file cleanup fails
          }
        }
      }

      // 6. Finally, delete the user account
      await User.findByIdAndDelete(userId, { session });

      // Commit the transaction
      await session.commitTransaction();

      // Log the account deletion for audit purposes
      console.log(
        `User account deleted: ${user.email} (ID: ${userId}) at ${new Date()}`
      );

      res.json({
        message: 'Account deleted successfully',
        deletedData: {
          guestBookings: deletedGuestBookings.deletedCount,
          propertiesHandled: user.isHost ? hostProperties.length : 0,
        },
      });
    } catch (transactionError) {
      await session.abortTransaction();
      throw transactionError;
    } finally {
      session.endSession();
    }
  } catch (error) {
    console.error('Delete account error:', error);
    res.status(500).json({
      message: 'Failed to delete account',
      error: error.message,
    });
  }
});

// Change Password (for authenticated users)
router.put('/change-password', auth, async (req, res) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    const userId = req.user._id;

    // Validate required fields
    if (!currentPassword || !newPassword || !confirmPassword) {
      return res.status(400).json({
        message:
          'Current password, new password, and confirmation are required',
      });
    }

    // Validate new password confirmation
    if (newPassword !== confirmPassword) {
      return res.status(400).json({
        message: 'New password and confirmation do not match',
      });
    }

    // Validate new password strength
    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(newPassword)) {
      return res.status(400).json({
        message:
          'New password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, one number, and one special character',
      });
    }

    // Check if new password is different from current password
    if (currentPassword === newPassword) {
      return res.status(400).json({
        message: 'New password must be different from current password',
      });
    }

    // Find user and verify current password
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Verify current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        message: 'Current password is incorrect',
      });
    }

    // Update password (the pre-save middleware will hash it automatically)
    user.password = newPassword;

    // Optional: Add password change tracking
    // user.passwordChangedAt = new Date();

    // Clear any existing password reset tokens (security measure)
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;

    // Clear any login attempts/locks
    user.loginAttempts = undefined;
    user.lockUntil = undefined;

    await user.save();

    // Send confirmation email (optional but recommended)
    try {
      await sendTemplatedEmail(user.email, 'passwordChangeSuccess', {
        name: user.firstName,
        timestamp: new Date().toLocaleString(),
      });
    } catch (emailError) {
      console.error(
        'Failed to send password change confirmation email:',
        emailError
      );
      // Don't fail the request if email sending fails
    }

    // Log the password change for security audit
    console.log(
      `Password changed for user: ${
        user.email
      } (ID: ${userId}) at ${new Date()}`
    );

    res.json({
      message: 'Password changed successfully',
      timestamp: new Date(),
    });
  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      message: 'Failed to change password',
      error: error.message,
    });
  }
});

module.exports = router;
