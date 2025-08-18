const helmet = require('helmet');
const cookieParser = require('cookie-parser');

// Security headers configuration - RELAXED for development
const securityHeaders = helmet({
  // Content Security Policy - RELAXED
  contentSecurityPolicy:
    process.env.NODE_ENV === 'production'
      ? {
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
              "'unsafe-eval'", // Required for development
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
          },
          reportOnly: false,
        }
      : false, // DISABLE CSP in development

  // HTTP Strict Transport Security - ONLY in production
  hsts:
    process.env.NODE_ENV === 'production'
      ? {
          maxAge: 31536000, // 1 year
          includeSubDomains: true,
          preload: true,
        }
      : false,

  // Prevent clickjacking
  frameguard: {
    action: 'deny',
  },

  // Prevent MIME type sniffing
  noSniff: true,

  // Cross-origin policies - RELAXED for development
  crossOriginEmbedderPolicy: false,
  crossOriginOpenerPolicy: false,
  crossOriginResourcePolicy: false,

  // Referrer policy
  referrerPolicy: {
    policy: 'strict-origin-when-cross-origin',
  },
});

// Custom security middleware - SIMPLIFIED
const additionalSecurity = (req, res, next) => {
  // Remove X-Powered-By header
  res.removeHeader('X-Powered-By');

  // Add basic security headers
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');

  // Only add HSTS in production
  if (process.env.NODE_ENV === 'production') {
    res.setHeader(
      'Strict-Transport-Security',
      'max-age=31536000; includeSubDomains; preload'
    );
  }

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

// CORS configuration - FIXED for development
const corsOptions = {
  origin: function (origin, callback) {
    // In development, allow all origins
    if (process.env.NODE_ENV !== 'production') {
      return callback(null, true);
    }

    // In production, be more restrictive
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
  optionsSuccessStatus: 200, // Some legacy browsers choke on 204
};

module.exports = {
  securityHeaders,
  additionalSecurity,
  fileUploadSecurity,
  requestSizeLimiter,
  corsOptions,
  cookieParser,
};
