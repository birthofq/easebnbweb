const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Listing = require('../models/Listing'); // Assuming you have a Listing model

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

// Middleware to check if user is the owner of a listing
const isListingOwner = async (req, res, next) => {
  try {
    const listingId = req.params.id || req.params.listingId;
    const listing = await Listing.findById(listingId);
    
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }
    
    // Check if the authenticated user is the owner of the listing
    if (listing.owner.toString() !== req.user._id.toString()) {
      return res.status(403).json({ 
        message: 'Access denied. You can only edit/delete your own listings.' 
      });
    }
    
    // Store listing in request for use in route handler
    req.listing = listing;
    next();
  } catch (error) {
    res.status(500).json({ message: 'Server error checking listing ownership' });
  }
};

// Middleware to prevent hosts from booking their own listings
const preventSelfBooking = async (req, res, next) => {
  try {
    const listingId = req.body.listingId || req.params.listingId;
    const listing = await Listing.findById(listingId);
    
    if (!listing) {
      return res.status(404).json({ message: 'Listing not found' });
    }
    
    // Check if the user trying to book is the owner
    if (listing.owner.toString() === req.user._id.toString()) {
      return res.status(403).json({ 
        message: 'You cannot book your own listing.' 
      });
    }
    
    req.listing = listing;
    next();
  } catch (error) {
    res.status(500).json({ message: 'Server error checking booking permissions' });
  }
};

// Middleware to filter sensitive data based on user role
const filterSensitiveData = (req, res, next) => {
  // Store original json method
  const originalJson = res.json;
  
  // Override res.json to filter data before sending
  res.json = function(data) {
    if (data && typeof data === 'object') {
      // If this is listing data and user is not the owner, remove revenue info
      if (data.listings) {
        // Handle array of listings
        data.listings = data.listings.map(listing => {
          if (listing.owner && listing.owner.toString() !== req.user._id.toString()) {
            const { revenue, earnings, totalRevenue, ...filteredListing } = listing.toObject ? listing.toObject() : listing;
            return filteredListing;
          }
          return listing;
        });
      } else if (data.owner && data.owner.toString() !== req.user._id.toString()) {
        // Handle single listing
        const { revenue, earnings, totalRevenue, ...filteredData } = data.toObject ? data.toObject() : data;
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
    
    const userRoles = Array.isArray(req.user.roles) ? req.user.roles : [req.user.role];
    const hasRequiredRole = roles.some(role => userRoles.includes(role));
    
    if (!hasRequiredRole) {
      return res.status(403).json({ 
        message: `Access denied. Required role(s): ${roles.join(', ')}` 
      });
    }
    
    next();
  };
};

module.exports = {
  auth,
  isListingOwner,
  preventSelfBooking,
  filterSensitiveData,
  hasRole
};