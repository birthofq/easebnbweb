// backend/server.js - Updated with proper error handling and logging
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const rateLimit = require('express-rate-limit');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const requestId = require('express-request-id');

// Import configurations and middleware
const { connectDB } = require('./config/database');
const { logger, requestLogger } = require('./config/logger');
const {
  globalErrorHandler,
  handleNotFound,
  handleUncaughtException,
  handleUnhandledRejection,
  handleGracefulShutdown,
  catchAsync,
} = require('./middleware/errorHandler');

const {
  generalLimiter,
  authLimiter,
  uploadLimiter,
  passwordResetLimiter,
  bookingLimiter,
} = require('./middleware/rateLimiting');

const {
  securityHeaders,
  additionalSecurity,
  fileUploadSecurity,
  corsOptions,
} = require('./middleware/security');

const { sanitizeInput } = require('./middleware/validation');
// const { compressionMiddleware, etagMiddleware } = require('./middleware/cache');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const propertyRoutes = require('./routes/properties');
const bookingRoutes = require('./routes/bookings');
const reviewRoutes = require('./routes/reviews');
const paymentRoutes = require('./routes/payments');
const adminRoutes = require('./routes/admin');

// Handle uncaught exceptions
handleUncaughtException();

const app = express();

// Trust proxy (important for rate limiting and IP detection)
app.set('trust proxy', 1);

// Request ID middleware (for tracing requests)
app.use(requestId());

// Security middleware
app.use(helmet(securityHeaders));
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
app.use(compressionMiddleware);

// Data sanitization
app.use(mongoSanitize()); // NoSQL injection prevention
app.use(hpp()); // Parameter pollution prevention
app.use(sanitizeInput); // XSS prevention

// ETag middleware for caching
app.use(etagMiddleware);

// Request logging
app.use(requestLogger);

// Health check endpoint (before rate limiting)
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV,
    version: process.env.npm_package_version || '1.0.0',
  });
});

// API documentation (if enabled)
if (
  process.env.NODE_ENV !== 'production' ||
  process.env.ENABLE_DOCS === 'true'
) {
  const swaggerUi = require('swagger-ui-express');
  const swaggerSpec = require('./config/swagger');

  app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.get('/api-docs.json', (req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.send(swaggerSpec);
  });
}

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
app.use('/api/reviews', reviewRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);

// Catch unhandled routes
app.all('*', handleNotFound);

// Global error handling middleware (must be last)
app.use(globalErrorHandler);

// Database connection and server startup
const startServer = catchAsync(async () => {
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

    if (process.env.NODE_ENV !== 'production') {
      console.log(`📚 API Documentation: http://localhost:${PORT}/api-docs`);
    }
  });

  // Handle unhandled promise rejections
  handleUnhandledRejection(server);

  // Handle graceful shutdown
  handleGracefulShutdown(server);

  return server;
});

// Start the server
if (require.main === module) {
  startServer().catch((err) => {
    logger.error('Failed to start server', {
      error: err.message,
      stack: err.stack,
    });
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

module.exports = app;
