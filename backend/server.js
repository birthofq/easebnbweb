// backend/server.js - Updated with Security Monitoring Integration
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

// 🚨 IMPORT SECURITY MONITORING
const {
  securityMonitor,
  SECURITY_EVENTS,
} = require('./middleware/securityMonitoring');

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const propertyRoutes = require('./routes/properties');
const bookingRoutes = require('./routes/bookings');
const securityRoutes = require('./routes/security'); // Security reporting routes

// Handle uncaught exceptions
handleUncaughtException();

const app = express();

// Connect to database
connectDB();

// Trust proxy (important for rate limiting and IP detection)
app.set('trust proxy', 1);

// 🚨 GLOBAL SECURITY MONITORING - Apply First
app.use(securityMonitor.suspiciousActivityMonitor);

// 🚨 IP BLOCKING MIDDLEWARE - Block suspicious IPs
app.use((req, res, next) => {
  if (securityMonitor.isIPBlocked(req.ip)) {
    securityMonitor.logSecurityEvent(
      SECURITY_EVENTS.UNAUTHORIZED_ACCESS,
      {
        reason: 'Blocked IP attempted access',
        ip: req.ip,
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
app.use(helmet());
app.use(cors(corsOptions));
app.use(compression());

// Data sanitization
app.use(mongoSanitize());
app.use(hpp());
app.use(sanitizeInput);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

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

// 🚨 RATE LIMITING WITH SECURITY MONITORING
app.use(
  '/api/',
  securityMonitor.createSecureRateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
  })
);

app.use(
  '/api/auth/login',
  securityMonitor.createSecureRateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
  })
);

app.use(
  '/api/auth/register',
  securityMonitor.createSecureRateLimit({
    windowMs: 15 * 60 * 1000,
    max: 3,
  })
);

app.use(
  '/api/auth/forgot-password',
  securityMonitor.createSecureRateLimit({
    windowMs: 60 * 60 * 1000,
    max: 3,
  })
);

app.use(
  '/api/auth/reset-password',
  securityMonitor.createSecureRateLimit({
    windowMs: 60 * 60 * 1000,
    max: 3,
  })
);

// File upload security
app.use(fileUploadSecurity);
app.use(securityMonitor.fileUploadMonitor);

// 🚨 API ROUTES WITH SECURITY MONITORING
app.use('/api/auth', securityMonitor.loginAttemptMonitor, authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/security', securityRoutes); // Security admin routes

// Swagger Documentation
const { specs, swaggerUi, swaggerOptions } = require('./config/swagger');
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs, swaggerOptions));

// 404 handler
app.use(handleNotFound);

// Global error handler
app.use(globalErrorHandler);

// Handle unhandled promise rejections
handleUnhandledRejection();

const PORT = process.env.PORT || 5000;
const server = app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📚 API Documentation: http://localhost:${PORT}/api-docs`);
  console.log(`🔒 Security monitoring active`);
});

// Graceful shutdown
handleGracefulShutdown(server);

module.exports = app;
