const { auth } = require('./auth'); // Import your existing auth middleware

/**
 * Admin middleware - ensures only users with 'admin' role can access protected routes
 * Must be used after the base auth middleware
 */
const requireAdmin = async (req, res, next) => {
  try {
    // Check if user is authenticated (should be set by auth middleware)
    if (!req.user) {
      return res.status(401).json({
        message: 'Authentication required',
        error: 'AUTHENTICATION_REQUIRED',
      });
    }

    // Check if user has admin role
    if (req.user.role !== 'admin') {
      return res.status(403).json({
        message: 'Access denied. Admin privileges required.',
        error: 'INSUFFICIENT_PRIVILEGES',
      });
    }

    // User is authenticated and has admin role
    next();
  } catch (error) {
    console.error('Admin middleware error:', error);
    res.status(500).json({
      message: 'Server error during authorization check',
      error: 'AUTHORIZATION_ERROR',
    });
  }
};

/**
 * Combined middleware that handles both authentication and admin authorization
 * Use this for routes that need admin access
 */
const adminAuth = [auth, requireAdmin];

/**
 * Middleware specifically for user management operations
 * Includes additional logging for audit purposes
 */
const adminUserManagement = async (req, res, next) => {
  try {
    // Ensure admin authentication first
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({
        message: 'Admin access required for user management operations',
        error: 'ADMIN_REQUIRED',
      });
    }

    // Log admin action for audit trail
    console.log(
      `Admin ${req.user.email} accessing user management: ${req.method} ${req.originalUrl}`,
      {
        adminId: req.user._id,
        action: req.method,
        endpoint: req.originalUrl,
        timestamp: new Date().toISOString(),
        targetUserId: req.params.userId || req.params.id || null,
      }
    );

    next();
  } catch (error) {
    console.error('Admin user management middleware error:', error);
    res.status(500).json({
      message: 'Server error during admin authorization',
      error: 'ADMIN_AUTH_ERROR',
    });
  }
};

/**
 * Middleware for property management operations
 * Allows admins to manage any property regardless of ownership
 */
const adminPropertyManagement = async (req, res, next) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({
        message: 'Admin access required for property management operations',
        error: 'ADMIN_REQUIRED',
      });
    }

    // Log admin property action
    console.log(
      `Admin ${req.user.email} accessing property management: ${req.method} ${req.originalUrl}`,
      {
        adminId: req.user._id,
        action: req.method,
        endpoint: req.originalUrl,
        timestamp: new Date().toISOString(),
        targetPropertyId: req.params.propertyId || req.params.id || null,
      }
    );

    next();
  } catch (error) {
    console.error('Admin property management middleware error:', error);
    res.status(500).json({
      message: 'Server error during admin property authorization',
      error: 'ADMIN_PROPERTY_AUTH_ERROR',
    });
  }
};

/**
 * Middleware for booking management operations
 * Allows admins to view and manage all bookings
 */
const adminBookingManagement = async (req, res, next) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({
        message: 'Admin access required for booking management operations',
        error: 'ADMIN_REQUIRED',
      });
    }

    // Log admin booking action
    console.log(
      `Admin ${req.user.email} accessing booking management: ${req.method} ${req.originalUrl}`,
      {
        adminId: req.user._id,
        action: req.method,
        endpoint: req.originalUrl,
        timestamp: new Date().toISOString(),
        targetBookingId: req.params.bookingId || req.params.id || null,
      }
    );

    next();
  } catch (error) {
    console.error('Admin booking management middleware error:', error);
    res.status(500).json({
      message: 'Server error during admin booking authorization',
      error: 'ADMIN_BOOKING_AUTH_ERROR',
    });
  }
};

/**
 * Middleware for payout operations
 * High-security operations that require admin privileges
 */
const adminPayoutManagement = async (req, res, next) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({
        message: 'Admin access required for payout operations',
        error: 'ADMIN_REQUIRED',
      });
    }

    // Enhanced logging for financial operations
    console.log(
      `PAYOUT OPERATION - Admin ${req.user.email}: ${req.method} ${req.originalUrl}`,
      {
        adminId: req.user._id,
        adminEmail: req.user.email,
        action: req.method,
        endpoint: req.originalUrl,
        timestamp: new Date().toISOString(),
        payoutId: req.params.payoutId || req.params.id || null,
        requestBody:
          req.method === 'POST' || req.method === 'PUT' ? req.body : null,
      }
    );

    next();
  } catch (error) {
    console.error('Admin payout management middleware error:', error);
    res.status(500).json({
      message: 'Server error during admin payout authorization',
      error: 'ADMIN_PAYOUT_AUTH_ERROR',
    });
  }
};

/**
 * Middleware for platform settings operations
 * For managing commission rates and other platform-wide settings
 */
const adminPlatformSettings = async (req, res, next) => {
  try {
    if (!req.user || req.user.role !== 'admin') {
      return res.status(403).json({
        message: 'Admin access required for platform settings operations',
        error: 'ADMIN_REQUIRED',
      });
    }

    // Enhanced logging for platform configuration changes
    console.log(
      `PLATFORM SETTINGS - Admin ${req.user.email}: ${req.method} ${req.originalUrl}`,
      {
        adminId: req.user._id,
        adminEmail: req.user.email,
        action: req.method,
        endpoint: req.originalUrl,
        timestamp: new Date().toISOString(),
        settingsData:
          req.method === 'POST' || req.method === 'PUT' ? req.body : null,
      }
    );

    next();
  } catch (error) {
    console.error('Admin platform settings middleware error:', error);
    res.status(500).json({
      message: 'Server error during admin platform settings authorization',
      error: 'ADMIN_PLATFORM_AUTH_ERROR',
    });
  }
};

/**
 * Utility function to check if current user is admin
 * Can be used in route handlers for additional checks
 */
const isAdmin = (user) => {
  return user && user.role === 'admin';
};

module.exports = {
  requireAdmin,
  adminAuth,
  adminUserManagement,
  adminPropertyManagement,
  adminBookingManagement,
  adminPayoutManagement,
  adminPlatformSettings,
  isAdmin,
};
