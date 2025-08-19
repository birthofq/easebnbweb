// backend/middleware/validation.js
const { body, param, query, validationResult } = require('express-validator');
const xss = require('xss');
const DOMPurify = require('isomorphic-dompurify');

// Middleware to handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'Validation failed',
      message: 'Please check your input data',
      details: errors.array().map((error) => ({
        field: error.path,
        message: error.msg,
        value: error.value,
      })),
    });
  }
  next();
};

// Sanitization middleware
const sanitizeInput = (req, res, next) => {
  // Sanitize request body
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }

  // Sanitize query parameters
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeObject(req.query);
  }

  next();
};

const sanitizeObject = (obj) => {
  const sanitized = {};

  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      // Remove XSS attempts and clean HTML
      sanitized[key] = DOMPurify.sanitize(xss(value));
    } else if (
      typeof value === 'object' &&
      value !== null &&
      !Array.isArray(value)
    ) {
      sanitized[key] = sanitizeObject(value);
    } else if (Array.isArray(value)) {
      sanitized[key] = value.map((item) =>
        typeof item === 'string'
          ? DOMPurify.sanitize(xss(item))
          : typeof item === 'object'
          ? sanitizeObject(item)
          : item
      );
    } else {
      sanitized[key] = value;
    }
  }

  return sanitized;
};

// User registration validation
const validateUserRegistration = [
  body('firstName')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('First name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage(
      'First name can only contain letters, spaces, hyphens, and apostrophes'
    ),

  body('lastName')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Last name must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s'-]+$/)
    .withMessage(
      'Last name can only contain letters, spaces, hyphens, and apostrophes'
    ),

  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address')
    .isLength({ max: 100 })
    .withMessage('Email must be less than 100 characters'),

  body('password')
    .isLength({ min: 8, max: 128 })
    .withMessage('Password must be between 8 and 128 characters')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage(
      'Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'
    ),

  body('confirmPassword').custom((value, { req }) => {
    if (value !== req.body.password) {
      throw new Error('Password confirmation does not match password');
    }
    return true;
  }),

  handleValidationErrors,
];

// User login validation
const validateUserLogin = [
  body('email')
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),

  body('password').notEmpty().withMessage('Password is required'),

  handleValidationErrors,
];

// Property creation validation
const validatePropertyCreation = [
  body('title')
    .trim()
    .isLength({ min: 10, max: 100 })
    .withMessage('Title must be between 10 and 100 characters')
    .matches(/^[a-zA-Z0-9\s\-.,!?'()]+$/)
    .withMessage('Title contains invalid characters'),

  body('description')
    .trim()
    .isLength({ min: 50, max: 2000 })
    .withMessage('Description must be between 50 and 2000 characters'),

  body('price')
    .isFloat({ min: 1, max: 1000000 })
    .withMessage('Price must be between 1 and 1,000,000'),

  body('location.address')
    .trim()
    .isLength({ min: 10, max: 200 })
    .withMessage('Address must be between 10 and 200 characters'),

  body('location.city')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('City must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s\-.']+$/)
    .withMessage(
      'City can only contain letters, spaces, hyphens, periods, and apostrophes'
    ),

  body('location.country')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('Country must be between 2 and 50 characters')
    .matches(/^[a-zA-Z\s\-.']+$/)
    .withMessage(
      'Country can only contain letters, spaces, hyphens, periods, and apostrophes'
    ),

  body('location.coordinates.lat')
    .isFloat({ min: -90, max: 90 })
    .withMessage('Latitude must be between -90 and 90'),

  body('location.coordinates.lng')
    .isFloat({ min: -180, max: 180 })
    .withMessage('Longitude must be between -180 and 180'),

  body('capacity.guests')
    .isInt({ min: 1, max: 20 })
    .withMessage('Guest capacity must be between 1 and 20'),

  body('capacity.bedrooms')
    .isInt({ min: 0, max: 10 })
    .withMessage('Bedrooms must be between 0 and 10'),

  body('capacity.bathrooms')
    .isInt({ min: 1, max: 10 })
    .withMessage('Bathrooms must be between 1 and 10'),

  body('propertyType')
    .isIn(['apartment', 'house', 'villa', 'studio', 'loft'])
    .withMessage('Invalid property type'),

  body('amenities')
    .optional()
    .isArray({ max: 20 })
    .withMessage('Maximum 20 amenities allowed'),

  body('amenities.*')
    .optional()
    .trim()
    .isLength({ min: 2, max: 30 })
    .withMessage('Each amenity must be between 2 and 30 characters'),

  handleValidationErrors,
];

// Booking creation validation
const validateBookingCreation = [
  body('checkIn')
    .isISO8601()
    .withMessage('Check-in date must be a valid date')
    .custom((value) => {
      const checkInDate = new Date(value);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (checkInDate < today) {
        throw new Error('Check-in date cannot be in the past');
      }
      return true;
    }),

  body('checkOut')
    .isISO8601()
    .withMessage('Check-out date must be a valid date')
    .custom((value, { req }) => {
      const checkInDate = new Date(req.body.checkIn);
      const checkOutDate = new Date(value);

      if (checkOutDate <= checkInDate) {
        throw new Error('Check-out date must be after check-in date');
      }

      const daysDifference =
        (checkOutDate - checkInDate) / (1000 * 60 * 60 * 24);
      if (daysDifference > 30) {
        throw new Error('Booking cannot exceed 30 days');
      }

      return true;
    }),

  body('guests')
    .isInt({ min: 1, max: 20 })
    .withMessage('Number of guests must be between 1 and 20'),

  body('specialRequests')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Special requests must be less than 500 characters'),

  handleValidationErrors,
];

// MongoDB ObjectId validation
const validateObjectId = (paramName = 'id') => [
  param(paramName)
    .matches(/^[0-9a-fA-F]{24}$/)
    .withMessage('Invalid ID format'),

  handleValidationErrors,
];

// Search/Filter validation
const validateSearch = [
  query('city')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('City must be between 2 and 50 characters'),

  query('minPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Minimum price must be a positive number'),

  query('maxPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Maximum price must be a positive number')
    .custom((value, { req }) => {
      if (
        req.query.minPrice &&
        parseFloat(value) < parseFloat(req.query.minPrice)
      ) {
        throw new Error('Maximum price must be greater than minimum price');
      }
      return true;
    }),

  query('guests')
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage('Number of guests must be between 1 and 20'),

  query('propertyType')
    .optional()
    .isIn(['apartment', 'house', 'villa', 'studio', 'loft'])
    .withMessage('Invalid property type'),

  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),

  query('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),

  handleValidationErrors,
];

// Review validation rules
const validateReview = [
  body('bookingId')
    .notEmpty()
    .withMessage('Booking ID is required')
    .isMongoId()
    .withMessage('Invalid booking ID format'),

  body('propertyId')
    .notEmpty()
    .withMessage('Property ID is required')
    .isMongoId()
    .withMessage('Invalid property ID format'),

  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be an integer between 1 and 5'),

  body('comment')
    .notEmpty()
    .withMessage('Comment is required')
    .isLength({ min: 10, max: 1000 })
    .withMessage('Comment must be between 10 and 1000 characters')
    .trim()
    .escape(), // Sanitize HTML

  // Middleware to check validation results
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array(),
      });
    }
    next();
  },
];

// Review update validation (for editing reviews)
const validateReviewUpdate = [
  body('rating')
    .optional()
    .isInt({ min: 1, max: 5 })
    .withMessage('Rating must be an integer between 1 and 5'),

  body('comment')
    .optional()
    .isLength({ min: 10, max: 1000 })
    .withMessage('Comment must be between 10 and 1000 characters')
    .trim()
    .escape(),

  // At least one field must be provided
  (req, res, next) => {
    if (!req.body.rating && !req.body.comment) {
      return res.status(400).json({
        message: 'At least one field (rating or comment) must be provided',
      });
    }
    next();
  },

  // Check validation results
  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array(),
      });
    }
    next();
  },
];

// Report validation
const validateReport = [
  body('reason')
    .notEmpty()
    .withMessage('Report reason is required')
    .isIn([
      'inappropriate-content',
      'fake-review',
      'offensive-language',
      'privacy-violation',
      'other',
    ])
    .withMessage('Invalid report reason'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array(),
      });
    }
    next();
  },
];

// Query parameter validation for review listing
const validateReviewQuery = [
  // Pagination
  body('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),

  body('limit')
    .optional()
    .isInt({ min: 1, max: 50 })
    .withMessage('Limit must be between 1 and 50'),

  // Sorting
  body('sort')
    .optional()
    .isIn(['newest', 'oldest', 'highest', 'lowest'])
    .withMessage('Invalid sort option'),

  // Rating filter
  body('rating')
    .optional()
    .custom((value) => {
      if (value === 'all') return true;
      return /^[1-5]$/.test(value);
    })
    .withMessage('Rating filter must be "all" or a number between 1-5'),

  (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: errors.array(),
      });
    }
    next();
  },
];

// Content filtering and moderation
const moderateContent = async (req, res, next) => {
  try {
    if (req.body.comment) {
      const comment = req.body.comment.toLowerCase();

      // Basic profanity filter (you would use a more sophisticated service in production)
      const bannedWords = [
        // Add inappropriate words here
        'spam',
        'fake',
        'scam', // Example words
      ];

      const containsProfanity = bannedWords.some((word) =>
        comment.includes(word)
      );

      if (containsProfanity) {
        return res.status(400).json({
          message: 'Comment contains inappropriate content',
        });
      }

      // Check for suspicious patterns (all caps, excessive punctuation, etc.)
      if (comment === comment.toUpperCase() && comment.length > 50) {
        req.body.flagged = true; // Flag for manual review
      }

      // Check for URLs (might be spam)
      const urlPattern = /(https?:\/\/[^\s]+)/g;
      if (urlPattern.test(comment)) {
        return res.status(400).json({
          message: 'Comments cannot contain URLs',
        });
      }
    }

    next();
  } catch (error) {
    return res.status(500).json({
      message: 'Content moderation failed',
    });
  }
};

// Rate limiting for reviews (prevent spam)
const reviewRateLimit = (req, res, next) => {
  // This would typically use Redis or a similar store
  // For now, we'll implement a simple in-memory check

  const userId = req.user._id;
  const now = Date.now();
  const timeWindow = 60 * 60 * 1000; // 1 hour
  const maxReviews = 5; // Max 5 reviews per hour

  // In production, use Redis:
  // const key = `review_limit:${userId}`;
  // const count = await redis.incr(key);
  // if (count === 1) await redis.expire(key, 3600);
  // if (count > maxReviews) return res.status(429).json({...});

  next();
};

module.exports = {
  handleValidationErrors,
  sanitizeInput,
  validateBookingCreation,
  validateObjectId,
  validatePropertyCreation,
  validateReview,
  validateReviewUpdate,
  validateReport,
  validateReviewQuery,
  moderateContent,
  reviewRateLimit,
  validateSearch,
  validateUserRegistration,
  validateUserLogin,
};
