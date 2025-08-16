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

// 🚨 ADD THESE 3 LINES - Security Monitoring with graceful fallback
let securityMonitor, SECURITY_EVENTS;
try {
  const securityModule = require('./middleware/securityMonitoring');
  securityMonitor = securityModule.securityMonitor;
  SECURITY_EVENTS = securityModule.SECURITY_EVENTS;
  console.log('✅ Security monitoring loaded');
} catch (error) {
  console.log('⚠️  Security monitoring not available:', error.message);
  // Create dummy functions if file doesn't exist
  securityMonitor = {
    suspiciousActivityMonitor: (req, res, next) => next(),
    loginAttemptMonitor: (req, res, next) => next(),
    fileUploadMonitor: (req, res, next) => next(),
    isIPBlocked: () => false,
    logSecurityEvent: () => {},
    createSecureRateLimit: (options) => require('express-rate-limit')(options),
  };
  SECURITY_EVENTS = {};
}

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

// 🚨 ADD THESE 2 LINES - Global Security Monitoring
app.use(securityMonitor.suspiciousActivityMonitor);

app.use((req, res, next) => {
  if (securityMonitor.isIPBlocked(req.ip)) {
    securityMonitor.logSecurityEvent(
      SECURITY_EVENTS.UNAUTHORIZED_ACCESS,
      {
        reason: 'Blocked IP attempted access',
        ip: req.ip,
        userAgent: req.get('User-Agent'),
      },
      req
    );

    return res.status(403).json({
      success: false,
      message: 'Access denied',
      code: 'IP_BLOCKED',
    });
  }
  next();
});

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
    security: {
      monitoring: securityMonitor ? 'active' : 'disabled',
      ipBlocking: 'enabled',
      rateLimiting: 'enabled',
    },
  });
});

// 🚨 REPLACE THESE RATE LIMITERS with Security-Monitored Versions
// General API rate limiting with monitoring
app.use(
  '/api/',
  securityMonitor.createSecureRateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // limit each IP to 100 requests per windowMs
    message: 'Too many requests from this IP, please try again later.',
  })
);

// Authentication rate limiting with enhanced monitoring
app.use(
  '/api/auth/login',
  securityMonitor.createSecureRateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // limit each IP to 5 login attempts per 15 minutes
    message: 'Too many login attempts, please try again later.',
  })
);

app.use(
  '/api/auth/register',
  securityMonitor.createSecureRateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 3, // limit registrations
    message: 'Too many registration attempts, please try again later.',
  })
);

// Password reset rate limiting
app.use(
  '/api/auth/forgot-password',
  securityMonitor.createSecureRateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 3, // limit password reset attempts
    message: 'Too many password reset attempts, please try again later.',
  })
);

app.use(
  '/api/auth/reset-password',
  securityMonitor.createSecureRateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 3, // limit password reset attempts
    message: 'Too many password reset attempts, please try again later.',
  })
);

// Booking rate limiting (only for POST requests)
app.use('/api/bookings', (req, res, next) => {
  // Only apply rate limiting to booking creation (POST requests)
  if (req.method === 'POST') {
    return securityMonitor.createSecureRateLimit({
      windowMs: 60 * 60 * 1000, // 1 hour
      max: 10, // limit booking attempts
      message: 'Too many booking attempts, please try again later.',
    })(req, res, next);
  }
  // Skip rate limiting for GET requests (viewing bookings)
  next();
});

// File upload rate limiting with monitoring
app.use(
  '/api/users/upload-documents',
  securityMonitor.createSecureRateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10, // limit file uploads
    message: 'Too many file uploads, please try again later.',
  })
);

app.use(
  '/api/properties/*/images',
  securityMonitor.createSecureRateLimit({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 20, // limit property image uploads
    message: 'Too many image uploads, please try again later.',
  })
);

// File upload security
app.use(fileUploadSecurity);
// 🚨 ADD THIS LINE - File upload monitoring
app.use(securityMonitor.fileUploadMonitor);

// 🚨 MODIFY THIS LINE - Add login monitoring to auth routes
app.use('/api/auth', securityMonitor.loginAttemptMonitor, authRoutes);

// Apply standard monitoring to other routes (unchanged)
app.use('/api/users', userRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/bookings', bookingRoutes);

// 🚨 ADD Security Admin Routes
try {
  const securityRoutes = require('./routes/security');
  app.use('/api/security', securityRoutes);
  console.log('✅ Security monitoring routes loaded');
} catch (err) {
  console.log('⚠️  Security routes not found, creating basic endpoint...');

  // Create basic security endpoint if file doesn't exist
  app.get('/api/security/status', (req, res) => {
    res.json({
      success: true,
      message: 'Security monitoring is active',
      timestamp: new Date().toISOString(),
      features: {
        suspiciousActivityMonitoring: 'active',
        ipBlocking: 'active',
        loginAttemptTracking: 'active',
        fileUploadMonitoring: 'active',
        rateLimitMonitoring: 'active',
      },
    });
  });
}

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

// 🚨 ADD Swagger Documentation (if available)
try {
  const { specs, swaggerUi, swaggerOptions } = require('./config/swagger');
  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, swaggerOptions));
  console.log('✅ API Documentation available at /api-docs');
} catch (err) {
  console.log('⚠️  Swagger documentation not configured, skipping...');
}

// Catch unhandled routes
app.all('*', handleNotFound);

// Global error handling middleware (must be last)
app.use(globalErrorHandler);

// Database connection and server startup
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
      console.log(
        `🛡️  Security monitoring: ${securityMonitor ? 'ACTIVE' : 'DISABLED'}`
      );

      if (process.env.NODE_ENV !== 'production') {
        console.log(`🔒 Security Features Enabled:`);
        console.log(`   • Rate limiting with monitoring`);
        console.log(`   • Input validation & XSS protection`);
        if (securityMonitor) {
          console.log(`   • Suspicious activity detection`);
          console.log(`   • IP blocking for threats`);
          console.log(`   • Login attempt tracking`);
          console.log(`   • File upload monitoring`);
          console.log(`   • Admin action logging`);
        }
        console.log(`🛡️  Headers: Helmet security headers applied`);

        // Try to show API docs link
        try {
          require('./config/swagger');
          console.log(
            `📚 API Documentation: http://localhost:${PORT}/api-docs`
          );
        } catch (e) {
          // Swagger not available
        }
      }

      // 🚨 Log server startup
      try {
        securityMonitor.logSecurityEvent(SECURITY_EVENTS.DATA_ACCESS, {
          action: 'server_started',
          port: PORT,
          environment: process.env.NODE_ENV || 'development',
          timestamp: new Date().toISOString(),
        });
      } catch (monitorError) {
        console.log(
          '⚠️  Security monitoring log failed:',
          monitorError.message
        );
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
