// backend/middleware/security.js
const helmet = require('helmet');
const csrf = require('csurf');
const cookieParser = require('cookie-parser');

// Security headers configuration
const securityHeaders = helmet({
  // Content Security Policy
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: [
        "'self'",
        "'unsafe-inline'", // Required for React inline styles
        'https://fonts.googleapis.com',
        'https://cdnjs.cloudflare.com',
      ],
      scriptSrc: [
        "'self'",
        'https://js.paystack.co', // Paystack payment integration
        'https://cdnjs.cloudflare.com',
      ],
      fontSrc: [
        "'self'",
        'https://fonts.gstatic.com',
        'https://cdnjs.cloudflare.com',
      ],
      imgSrc: [
        "'self'",
        'data:',
        'https://res.cloudinary.com', // Cloudinary images
        'https://images.unsplash.com', // If using Unsplash
        'https://via.placeholder.com', // Placeholder images
      ],
      connectSrc: [
        "'self'",
        'https://api.paystack.co', // Paystack API
        'https://api.cloudinary.com', // Cloudinary API
      ],
      frameSrc: [
        "'self'",
        'https://js.paystack.co', // Paystack iframe
      ],
      mediaSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
      upgradeInsecureRequests: [],
    },
    reportOnly: false, // Set to true for testing, false for enforcement
  },

  // HTTP Strict Transport Security
  hsts: {
    maxAge: 31536000, // 1 year
    includeSubDomains: true,
    preload: true,
  },

  // Prevent clickjacking
  frameguard: {
    action: 'deny',
  },

  // Prevent MIME type sniffing
  noSniff: true,

  // Cross-origin embedder policy
  crossOriginEmbedderPolicy: false, // Disable if using Cloudinary

  // Cross-origin opener policy
  crossOriginOpenerPolicy: {
    policy: 'same-origin',
  },

  // Cross-origin resource policy
  crossOriginResourcePolicy: {
    policy: 'cross-origin', // Allow cross-origin requests for API
  },

  // Referrer policy
  referrerPolicy: {
    policy: 'strict-origin-when-cross-origin',
  },
});

// CSRF protection configuration
const csrfProtection = csrf({
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production', // HTTPS only in production
    sameSite: 'strict',
    maxAge: 3600000, // 1 hour
  },
  ignoreMethods: ['GET', 'HEAD', 'OPTIONS'], // Don't require CSRF token for safe methods
  value: (req) => {
    // Check multiple locations for CSRF token
    return (
      req.body._csrf ||
      req.query._csrf ||
      req.headers['csrf-token'] ||
      req.headers['xsrf-token'] ||
      req.headers['x-csrf-token'] ||
      req.headers['x-xsrf-token']
    );
  },
});

// Custom security middleware
const additionalSecurity = (req, res, next) => {
  // Remove X-Powered-By header
  res.removeHeader('X-Powered-By');

  // Add custom security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  res.setHeader(
    'Strict-Transport-Security',
    'max-age=31536000; includeSubDomains; preload'
  );

  // Prevent caching of sensitive pages
  if (req.path.includes('/admin') || req.path.includes('/dashboard')) {
    res.setHeader(
      'Cache-Control',
      'no-store, no-cache, must-revalidate, proxy-revalidate'
    );
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.setHeader('Surrogate-Control', 'no-store');
  }

  next();
};

// File upload security
const fileUploadSecurity = (req, res, next) => {
  // Check if it's a file upload request
  if (req.files || req.file) {
    const allowedMimeTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'image/webp',
      'application/pdf', // For documents
      'image/gif',
    ];

    const files = req.files || [req.file];

    for (const file of files) {
      if (file && !allowedMimeTypes.includes(file.mimetype)) {
        return res.status(400).json({
          error: 'Invalid file type',
          message: 'Only JPEG, PNG, WebP, GIF, and PDF files are allowed',
        });
      }

      // Check file size (10MB max)
      if (file && file.size > 10 * 1024 * 1024) {
        return res.status(400).json({
          error: 'File too large',
          message: 'File size must be less than 10MB',
        });
      }
    }
  }

  next();
};

// API versioning security
const apiVersionSecurity = (req, res, next) => {
  const apiVersion = req.headers['api-version'] || '1.0';

  // Validate API version
  const supportedVersions = ['1.0'];
  if (!supportedVersions.includes(apiVersion)) {
    return res.status(400).json({
      error: 'Unsupported API version',
      message: `Supported versions: ${supportedVersions.join(', ')}`,
    });
  }

  req.apiVersion = apiVersion;
  next();
};

// Request size limiting
const requestSizeLimiter = (req, res, next) => {
  const maxSize = 10 * 1024 * 1024; // 10MB

  if (
    req.headers['content-length'] &&
    parseInt(req.headers['content-length']) > maxSize
  ) {
    return res.status(413).json({
      error: 'Request too large',
      message: 'Request size must be less than 10MB',
    });
  }

  next();
};

// CORS configuration for production
const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      process.env.FRONTEND_URL || 'http://localhost:3000',
      'https://yourdomain.com', // Replace with your production domain
      'https://www.yourdomain.com', // Replace with your production domain
    ];

    // Allow requests with no origin (mobile apps, etc.)
    if (!origin) return callback(null, true);

    if (allowedOrigins.indexOf(origin) !== -1) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: [
    'Origin',
    'X-Requested-With',
    'Content-Type',
    'Accept',
    'Authorization',
    'x-auth-token',
    'csrf-token',
    'x-csrf-token',
    'api-version',
  ],
  exposedHeaders: ['x-auth-token'],
};

module.exports = {
  securityHeaders,
  csrfProtection,
  additionalSecurity,
  fileUploadSecurity,
  apiVersionSecurity,
  requestSizeLimiter,
  corsOptions,
  cookieParser,
};
