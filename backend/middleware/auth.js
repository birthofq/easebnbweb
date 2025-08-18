const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Property = require('../models/Property');

// Base authentication middleware (your existing code with small fix)
const auth = async (req, res, next) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
      return res
        .status(401)
        .json({ message: 'No token, authorization denied' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    const user = await User.findById(decoded.userId).select('-password');

    if (!user) {
      return res.status(401).json({ message: 'Token is not valid' });
    }

    // Store the full user object instead of just decoded token
    req.user = user;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};

// Middleware to check if user is the host of a property
const isPropertyHost = async (req, res, next) => {
  try {
    const propertyId = req.params.id || req.params.propertyId;
    const property = await Property.findById(propertyId);

    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    // Check if the authenticated user is the host of the property
    if (property.host.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: 'Access denied. You can only edit/delete your own properties.',
      });
    }

    // Store property in request for use in route handler
    req.property = property;
    next();
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Server error checking property ownership' });
  }
};

// Middleware to prevent hosts from booking their own properties
const preventSelfBooking = async (req, res, next) => {
  try {
    const propertyId = req.body.propertyId || req.params.propertyId;
    const property = await Property.findById(propertyId);

    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    // Check if the user trying to book is the host
    if (property.host.toString() === req.user._id.toString()) {
      return res.status(403).json({
        message: 'You cannot book your own property.',
      });
    }

    req.property = property;
    next();
  } catch (error) {
    res
      .status(500)
      .json({ message: 'Server error checking booking permissions' });
  }
};

// Middleware to filter sensitive data based on user role
const filterSensitiveData = (req, res, next) => {
  // Store original json method
  const originalJson = res.json;
  // Override res.json to filter data before sending
  res.json = function (data) {
    if (data && typeof data === 'object') {
      // If this is property data and user is not the host, remove revenue info
      if (data.properties) {
        // Handle array of properties
        data.properties = data.properties.map((property) => {
          if (
            property.host &&
            property.host.toString() !== req.user._id.toString()
          ) {
            const { revenue, earnings, totalRevenue, ...filteredProperty } =
              property.toObject ? property.toObject() : property;
            return filteredProperty;
          }
          return property;
        });
      } else if (
        data.host &&
        data.host.toString() !== req.user._id.toString()
      ) {
        // Handle single property
        const { revenue, earnings, totalRevenue, ...filteredData } =
          data.toObject ? data.toObject() : data;
        return originalJson.call(this, filteredData);
      }
    }

    return originalJson.call(this, data);
  };

  next();
};

// Utility function to check if user has specific role
const hasRole = (roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    const userRoles = Array.isArray(req.user.roles)
      ? req.user.roles
      : [req.user.role];
    const hasRequiredRole = roles.some((role) => userRoles.includes(role));

    if (!hasRequiredRole) {
      return res.status(403).json({
        message: `Access denied. Required role(s): ${roles.join(', ')}`,
      });
    }

    next();
  };
};

const requireHost = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({
        message: 'Authentication required',
      });
    }

    // Check if user has host status
    if (
      !req.user.isHost &&
      req.user.role !== 'host' &&
      req.user.role !== 'admin'
    ) {
      return res.status(403).json({
        message: 'Access denied. Only verified hosts can create properties.',
        error: 'HOST_PRIVILEGES_REQUIRED',
        redirectTo: '/become-host',
      });
    }

    next();
  } catch (error) {
    console.error('Host validation error:', error);
    res.status(500).json({
      message: 'Server error during host validation',
      error: error.message,
    });
  }
};

module.exports = {
  auth,
  isPropertyHost,
  preventSelfBooking,
  filterSensitiveData,
  hasRole,
  requireHost,
};
