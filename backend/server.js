// backend/server.js - Complete version with ALL security features
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

// Import configurations and middleware
const { connectDB } = require('./config/database');
const { logger, requestLogger } = require('./config/logger');
const {
  globalErrorHandler,
  handleNotFound,
  handleUncaughtException,
  handleUnhandledRejection,
  handleGracefulShutdown,
} = require('./middleware/errorHandler');

const {
  generalLimiter,
  authLimiter,
  uploadLimiter,
  passwordResetLimiter,
  bookingLimiter,
} = require('./middleware/rateLimiting');

const {
  additionalSecurity,
  fileUploadSecurity,
  corsOptions,
} = require('./middleware/security');

const { sanitizeInput } = require('./middleware/validation');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const propertyRoutes = require('./routes/properties');
const bookingRoutes = require('./routes/bookings');

// Handle uncaught exceptions
handleUncaughtException();

const app = express();

// Trust proxy (important for rate limiting and IP detection)
app.set('trust proxy', 1);

// Security middleware
app.use(
  helmet({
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
  })
);

app.use(additionalSecurity);

// CORS configuration
app.use(cors(corsOptions));

// Body parsing middleware
app.use(
  express.json({
    limit: '10mb',
    verify: (req, res, buf) => {
      req.rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Compression middleware
app.use(
  compression({
    level: 6,
    threshold: 1024, // Only compress responses larger than 1KB
    filter: (req, res) => {
      // Don't compress if the request includes a cache-control: no-transform directive
      if (
        req.headers['cache-control'] &&
        req.headers['cache-control'].includes('no-transform')
      ) {
        return false;
      }

      // Compress JSON and text responses
      return compression.filter(req, res);
    },
  })
);

// Data sanitization
app.use(mongoSanitize()); // NoSQL injection prevention
app.use(hpp()); // Parameter pollution prevention
app.use(sanitizeInput); // XSS prevention

// ETag middleware for caching
app.use((req, res, next) => {
  const originalSend = res.json;

  res.json = function (data) {
    if (res.statusCode === 200 && data) {
      const crypto = require('crypto');
      const etag = crypto
        .createHash('md5')
        .update(JSON.stringify(data))
        .digest('hex');
      res.setHeader('ETag', `"${etag}"`);

      // Check if client has current version
      const clientETag = req.headers['if-none-match'];
      if (clientETag === `"${etag}"`) {
        return res.status(304).end();
      }
    }

    originalSend.call(this, data);
  };

  next();
});

// Request logging
app.use(requestLogger);

// Health check endpoint (before rate limiting)
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
    version: process.env.npm_package_version || '1.0.0',
  });
});

// Rate limiting middleware
app.use('/api/', generalLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);
app.use('/api/auth/forgot-password', passwordResetLimiter);
app.use('/api/auth/reset-password', passwordResetLimiter);
app.use('/api/bookings', bookingLimiter);
app.use('/api/users/upload-documents', uploadLimiter);
app.use('/api/properties/*/images', uploadLimiter);

// File upload security
app.use(fileUploadSecurity);

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/bookings', bookingRoutes);

// Try to load optional routes (only if they exist)
try {
  const reviewRoutes = require('./routes/reviews');
  app.use('/api/reviews', reviewRoutes);
  console.log('✅ Reviews routes loaded');
} catch (err) {
  console.log('⚠️  Reviews routes not found, skipping...');
}

try {
  const paymentRoutes = require('./routes/payments');
  app.use('/api/payments', paymentRoutes);
  console.log('✅ Payment routes loaded');
} catch (err) {
  console.log('⚠️  Payment routes not found, skipping...');
}

try {
  const adminRoutes = require('./routes/admin');
  app.use('/api/admin', adminRoutes);
  console.log('✅ Admin routes loaded');
} catch (err) {
  console.log('⚠️  Admin routes not found, skipping...');
}

// Catch unhandled routes
app.all('*', handleNotFound);

// Global error handling middleware (must be last)
app.use(globalErrorHandler);

// Database connection and server startup
// FIXED: Removed catchAsync wrapper that was causing the error
const startServer = async () => {
  try {
    // Connect to database
    await connectDB();

    const PORT = process.env.PORT || 5000;

    const server = app.listen(PORT, () => {
      logger.info(
        `🚀 Server running on port ${PORT} in ${
          process.env.NODE_ENV || 'development'
        } mode`
      );
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📊 Health check: http://localhost:${PORT}/health`);

      if (process.env.NODE_ENV !== 'production') {
        console.log(
          `🔒 Security: Rate limiting, input validation, XSS protection enabled`
        );
        console.log(`🛡️  Headers: Helmet security headers applied`);
      }
    });

    // Handle unhandled promise rejections
    handleUnhandledRejection(server);

    // Handle graceful shutdown
    handleGracefulShutdown(server);

    return server;
  } catch (error) {
    logger.error('Failed to start server', {
      error: error.message,
      stack: error.stack,
    });
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Start the server
if (require.main === module) {
  startServer().catch((err) => {
    logger.error('Failed to start server', {
      error: err.message,
      stack: err.stack,
    });
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = app;
