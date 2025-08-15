// backend/config/logger.js
const winston = require('winston');
const path = require('path');
const fs = require('fs');

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Custom log format
const customFormat = winston.format.combine(
  winston.format.timestamp({
    format: 'YYYY-MM-DD HH:mm:ss',
  }),
  winston.format.errors({ stack: true }),
  winston.format.json(),
  winston.format.prettyPrint()
);

// Console format for development
const consoleFormat = winston.format.combine(
  winston.format.colorize(),
  winston.format.timestamp({
    format: 'HH:mm:ss',
  }),
  winston.format.printf(({ timestamp, level, message, ...meta }) => {
    let msg = `${timestamp} [${level}]: ${message}`;

    // Add metadata if present
    if (Object.keys(meta).length > 0) {
      msg += '\n' + JSON.stringify(meta, null, 2);
    }

    return msg;
  })
);

// Create different transports based on environment
const transports = [];

// Console transport (always enabled in development)
if (process.env.NODE_ENV !== 'production') {
  transports.push(
    new winston.transports.Console({
      format: consoleFormat,
      level: 'debug',
    })
  );
}

// File transports
transports.push(
  // Combined logs
  new winston.transports.File({
    filename: path.join(logsDir, 'combined.log'),
    format: customFormat,
    level: 'info',
    maxsize: 5242880, // 5MB
    maxFiles: 5,
    tailable: true,
  }),

  // Error logs
  new winston.transports.File({
    filename: path.join(logsDir, 'error.log'),
    format: customFormat,
    level: 'error',
    maxsize: 5242880, // 5MB
    maxFiles: 5,
    tailable: true,
  }),

  // Warning logs
  new winston.transports.File({
    filename: path.join(logsDir, 'warn.log'),
    format: customFormat,
    level: 'warn',
    maxsize: 5242880, // 5MB
    maxFiles: 3,
    tailable: true,
  })
);

// Add daily rotate transport for production
if (process.env.NODE_ENV === 'production') {
  const DailyRotateFile = require('winston-daily-rotate-file');

  transports.push(
    new DailyRotateFile({
      filename: path.join(logsDir, 'application-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      zippedArchive: true,
      maxSize: '20m',
      maxFiles: '14d',
      format: customFormat,
      level: 'info',
    }),

    new DailyRotateFile({
      filename: path.join(logsDir, 'error-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      zippedArchive: true,
      maxSize: '20m',
      maxFiles: '30d',
      format: customFormat,
      level: 'error',
    })
  );
}

// Create the logger
const logger = winston.createLogger({
  level:
    process.env.LOG_LEVEL ||
    (process.env.NODE_ENV === 'production' ? 'info' : 'debug'),
  format: customFormat,
  defaultMeta: {
    service: 'easebnb-api',
    environment: process.env.NODE_ENV || 'development',
    version: process.env.npm_package_version || '1.0.0',
  },
  transports,

  // Handle exceptions and rejections
  exceptionHandlers: [
    new winston.transports.File({
      filename: path.join(logsDir, 'exceptions.log'),
      format: customFormat,
    }),
  ],

  rejectionHandlers: [
    new winston.transports.File({
      filename: path.join(logsDir, 'rejections.log'),
      format: customFormat,
    }),
  ],

  // Exit on handled exceptions
  exitOnError: false,
});

// Create specialized loggers for different components
const createModuleLogger = (module) => {
  return logger.child({ module });
};

// Database logger
const dbLogger = createModuleLogger('database');

// Authentication logger
const authLogger = createModuleLogger('authentication');

// Payment logger
const paymentLogger = createModuleLogger('payment');

// Email logger
const emailLogger = createModuleLogger('email');

// API logger
const apiLogger = createModuleLogger('api');

// Security logger
const securityLogger = createModuleLogger('security');

// Performance logger
const performanceLogger = createModuleLogger('performance');

// Audit logger for sensitive operations
const auditLogger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  defaultMeta: {
    service: 'easebnb-audit',
    environment: process.env.NODE_ENV || 'development',
  },
  transports: [
    new winston.transports.File({
      filename: path.join(logsDir, 'audit.log'),
      maxsize: 10485760, // 10MB
      maxFiles: 10,
      tailable: true,
    }),
  ],
});

// Express middleware for request logging
const requestLogger = (req, res, next) => {
  const start = Date.now();

  // Log request
  apiLogger.info('Request started', {
    method: req.method,
    url: req.originalUrl,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    userId: req.user?._id,
    sessionId: req.sessionID,
    requestId: req.id, // Assuming you're using express-request-id
  });

  // Log response
  res.on('finish', () => {
    const duration = Date.now() - start;

    const logLevel = res.statusCode >= 400 ? 'warn' : 'info';

    apiLogger.log(logLevel, 'Request completed', {
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userId: req.user?._id,
      requestId: req.id,
    });

    // Log slow requests
    if (duration > 5000) {
      performanceLogger.warn('Slow request detected', {
        method: req.method,
        url: req.originalUrl,
        duration: `${duration}ms`,
        statusCode: res.statusCode,
        userId: req.user?._id,
      });
    }
  });

  next();
};

// Security event logging
const logSecurityEvent = (event, details = {}) => {
  securityLogger.warn('Security event', {
    event,
    timestamp: new Date().toISOString(),
    ...details,
  });
};

// Audit logging for sensitive operations
const logAuditEvent = (action, userId, details = {}) => {
  auditLogger.info('Audit event', {
    action,
    userId,
    timestamp: new Date().toISOString(),
    ...details,
  });
};

// Performance monitoring
const logPerformanceMetric = (metric, value, tags = {}) => {
  performanceLogger.info('Performance metric', {
    metric,
    value,
    tags,
    timestamp: new Date().toISOString(),
  });
};

// Database operation logging
const logDatabaseOperation = (
  operation,
  collection,
  duration,
  success = true
) => {
  dbLogger.info('Database operation', {
    operation,
    collection,
    duration: `${duration}ms`,
    success,
    timestamp: new Date().toISOString(),
  });
};

// Payment logging
const logPaymentEvent = (
  event,
  transactionId,
  amount,
  currency,
  userId,
  details = {}
) => {
  paymentLogger.info('Payment event', {
    event,
    transactionId,
    amount,
    currency,
    userId,
    timestamp: new Date().toISOString(),
    ...details,
  });
};

// Authentication logging
const logAuthEvent = (event, userId = null, ip, userAgent, details = {}) => {
  authLogger.info('Authentication event', {
    event,
    userId,
    ip,
    userAgent,
    timestamp: new Date().toISOString(),
    ...details,
  });
};

// Email logging
const logEmailEvent = (
  event,
  recipient,
  template,
  success = true,
  details = {}
) => {
  emailLogger.info('Email event', {
    event,
    recipient,
    template,
    success,
    timestamp: new Date().toISOString(),
    ...details,
  });
};

// Export logger and specialized functions
module.exports = {
  // Main logger
  logger,

  // Specialized loggers
  dbLogger,
  authLogger,
  paymentLogger,
  emailLogger,
  apiLogger,
  securityLogger,
  performanceLogger,
  auditLogger,

  // Middleware
  requestLogger,

  // Logging functions
  logSecurityEvent,
  logAuditEvent,
  logPerformanceMetric,
  logDatabaseOperation,
  logPaymentEvent,
  logAuthEvent,
  logEmailEvent,

  // Create module-specific logger
  createModuleLogger,
};
