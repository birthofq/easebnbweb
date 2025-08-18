const winston = require('winston');
const rateLimit = require('express-rate-limit');
const path = require('path');
const fs = require('fs');

// Create logs directory if it doesn't exist
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

// Security event logger
const securityLogger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  defaultMeta: {
    service: 'security-monitor',
    environment: process.env.NODE_ENV || 'development',
  },
  transports: [
    new winston.transports.File({
      filename: path.join(logsDir, 'security.log'),
      maxsize: 10485760, // 10MB
      maxFiles: 10,
      tailable: true,
    }),
    new winston.transports.File({
      filename: path.join(logsDir, 'security-alerts.log'),
      level: 'warn',
      maxsize: 5242880, // 5MB
      maxFiles: 5,
    }),
  ],
});

// Security event types
const SECURITY_EVENTS = {
  FAILED_LOGIN: 'failed_login',
  SUCCESSFUL_LOGIN: 'successful_login',
  ACCOUNT_LOCKOUT: 'account_lockout',
  PASSWORD_RESET: 'password_reset',
  EMAIL_VERIFICATION: 'email_verification',
  SUSPICIOUS_ACTIVITY: 'suspicious_activity',
  BRUTE_FORCE_ATTEMPT: 'brute_force_attempt',
  UNAUTHORIZED_ACCESS: 'unauthorized_access',
  DATA_ACCESS: 'data_access',
  ADMIN_ACTION: 'admin_action',
  FILE_UPLOAD: 'file_upload',
  PAYMENT_ACTIVITY: 'payment_activity',
  RATE_LIMIT_EXCEEDED: 'rate_limit_exceeded',
  SQL_INJECTION_ATTEMPT: 'sql_injection_attempt',
  XSS_ATTEMPT: 'xss_attempt',
  CSRF_VIOLATION: 'csrf_violation',
};

// IP reputation tracking
const suspiciousIPs = new Map();
const ipAttempts = new Map();

// Define REALISTIC suspicious patterns (not overly aggressive)
const suspiciousPatterns = [
  // SQL injection patterns - MORE SPECIFIC
  {
    name: 'SQL_INJECTION',
    pattern: /('.*'.*OR.*'.*'|UNION.*SELECT|DROP.*TABLE|INSERT.*INTO.*VALUES)/i,
    severity: 'high',
  },
  // XSS patterns - MORE SPECIFIC
  {
    name: 'XSS_ATTEMPT',
    pattern:
      /<script[^>]*>.*<\/script>|javascript:.*\(|onload\s*=|onerror\s*=/i,
    severity: 'high',
  },
  // Path traversal - MORE SPECIFIC
  {
    name: 'PATH_TRAVERSAL',
    pattern: /\.\.\/.*\.\.\/|\.\.\\.*\.\.\\|\/etc\/passwd|\/etc\/shadow/i,
    severity: 'medium',
  },
  // Command injection - MUCH MORE SPECIFIC (avoid false positives)
  {
    name: 'COMMAND_INJECTION',
    pattern: /;\s*(rm|del|format|shutdown|reboot)\s|`.*`|\$\(.*\).*\s*;/i,
    severity: 'high',
  },
  // NoSQL injection - MORE SPECIFIC
  {
    name: 'NOSQL_INJECTION',
    pattern: /\$where.*function|\$ne.*null|\{\s*\$gt\s*:\s*""/i,
    severity: 'medium',
  },
];

// Security monitoring object
const securityMonitor = {
  // Main suspicious activity monitor - LESS AGGRESSIVE
  suspiciousActivityMonitor: (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress;

    // Skip monitoring for localhost in development
    if (
      process.env.NODE_ENV === 'development' &&
      (ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1')
    ) {
      return next();
    }

    // Check if IP is blocked
    if (securityMonitor.isIPBlocked(ip)) {
      return res.status(403).json({
        error: 'Access denied',
        message:
          'Your IP address has been temporarily blocked due to suspicious activity.',
      });
    }

    // Only scan the URL path and query parameters, NOT the entire URL with protocols
    const urlToScan =
      req.path +
      (req.query ? '?' + new URLSearchParams(req.query).toString() : '');
    const bodyToScan =
      typeof req.body === 'string' ? req.body : JSON.stringify(req.body || {});

    // Check for suspicious patterns
    let suspiciousDetected = false;
    let detectedPattern = null;

    for (const pattern of suspiciousPatterns) {
      if (pattern.pattern.test(urlToScan) || pattern.pattern.test(bodyToScan)) {
        suspiciousDetected = true;
        detectedPattern = pattern;
        break;
      }
    }

    if (suspiciousDetected && detectedPattern) {
      securityMonitor.logSecurityEvent(SECURITY_EVENTS.SUSPICIOUS_ACTIVITY, {
        ip,
        userAgent: req.get('User-Agent'),
        url: req.originalUrl,
        method: req.method,
        pattern: detectedPattern.name,
        severity: detectedPattern.severity,
        suspicious_content: urlToScan.substring(0, 200), // Limit logged content
      });

      // Only block on high severity patterns
      if (detectedPattern.severity === 'high') {
        console.log(
          `🚨 ${detectedPattern.severity.toUpperCase()} SEVERITY: ${
            detectedPattern.name
          } detected from ${ip}`
        );

        // Track attempts
        const attempts = ipAttempts.get(ip) || 0;
        ipAttempts.set(ip, attempts + 1);

        // Block after 3 high-severity attempts
        if (attempts >= 2) {
          securityMonitor.blockIP(
            ip,
            `Multiple ${detectedPattern.name} attempts`,
            300000
          ); // 5 minutes
          return res.status(403).json({
            error: 'Security violation detected',
            message: 'Access denied due to suspicious activity.',
          });
        }
      }
    }

    next();
  },

  // Login attempt monitor
  loginAttemptMonitor: (req, res, next) => {
    const ip = req.ip || req.connection.remoteAddress;

    // Skip for development localhost
    if (
      process.env.NODE_ENV === 'development' &&
      (ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1')
    ) {
      return next();
    }

    const originalSend = res.json;
    res.json = function (data) {
      // Log failed login attempts
      if (
        res.statusCode === 401 ||
        (data && data.error && data.error.includes('Invalid'))
      ) {
        securityMonitor.logSecurityEvent(SECURITY_EVENTS.FAILED_LOGIN, {
          ip,
          userAgent: req.get('User-Agent'),
          email: req.body.email,
          timestamp: new Date().toISOString(),
        });
      }

      // Log successful logins
      if (res.statusCode === 200 && data && data.token) {
        securityMonitor.logSecurityEvent(SECURITY_EVENTS.SUCCESSFUL_LOGIN, {
          ip,
          userAgent: req.get('User-Agent'),
          email: req.body.email,
          timestamp: new Date().toISOString(),
        });
      }

      return originalSend.call(this, data);
    };

    next();
  },

  // File upload monitor
  fileUploadMonitor: (req, res, next) => {
    if (req.files || req.file) {
      const ip = req.ip || req.connection.remoteAddress;
      const files = req.files || [req.file];

      securityMonitor.logSecurityEvent(SECURITY_EVENTS.FILE_UPLOAD, {
        ip,
        userAgent: req.get('User-Agent'),
        fileCount: files.length,
        files: files.map((f) => ({
          filename: f.originalname || f.filename,
          mimetype: f.mimetype,
          size: f.size,
        })),
        userId: req.user?._id,
      });
    }

    next();
  },

  // Log security events
  logSecurityEvent: (eventType, details = {}) => {
    const severity = getSeverityLevel(eventType);

    const logData = {
      event: eventType,
      severity,
      timestamp: new Date().toISOString(),
      environment: process.env.NODE_ENV || 'development',
      ...details,
    };

    securityLogger.log(severity, `Security event: ${eventType}`, logData);

    // Also log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.log(
        `🔐 Security Event [${severity.toUpperCase()}]: ${eventType}`,
        details
      );
    }
  },

  // Check if IP is blocked
  isIPBlocked: (ip) => {
    const data = suspiciousIPs.get(ip);
    if (data && data.blocked && data.blockUntil > Date.now()) {
      return true;
    }

    // Clean up expired blocks
    if (data && data.blocked && data.blockUntil <= Date.now()) {
      suspiciousIPs.delete(ip);
    }

    return false;
  },

  // Block IP temporarily
  blockIP: (ip, reason, duration = 300000) => {
    // 5 minutes default
    suspiciousIPs.set(ip, {
      reason,
      timestamp: Date.now(),
      blocked: true,
      blockUntil: Date.now() + duration,
    });

    securityLogger.warn('IP blocked', { ip, reason, duration });
    console.log(
      `🚫 IP ${ip} blocked for ${Math.round(duration / 1000)}s: ${reason}`
    );
  },

  // Create secure rate limiter
  createSecureRateLimit: (options) => {
    return rateLimit({
      windowMs: options.windowMs || 15 * 60 * 1000,
      max: options.max || 100,
      standardHeaders: true,
      legacyHeaders: false,
      handler: (req, res) => {
        securityMonitor.logSecurityEvent(SECURITY_EVENTS.RATE_LIMIT_EXCEEDED, {
          ip: req.ip,
          userAgent: req.get('User-Agent'),
          url: req.originalUrl,
          method: req.method,
        });

        res.status(429).json({
          error: 'Too many requests',
          message:
            options.message || 'Rate limit exceeded. Please try again later.',
        });
      },
      ...options,
    });
  },
};

// Helper functions
function getSeverityLevel(eventType) {
  const highSeverity = [
    SECURITY_EVENTS.BRUTE_FORCE_ATTEMPT,
    SECURITY_EVENTS.UNAUTHORIZED_ACCESS,
    SECURITY_EVENTS.SUSPICIOUS_ACTIVITY,
    SECURITY_EVENTS.SQL_INJECTION_ATTEMPT,
    SECURITY_EVENTS.XSS_ATTEMPT,
    SECURITY_EVENTS.CSRF_VIOLATION,
  ];

  const mediumSeverity = [
    SECURITY_EVENTS.FAILED_LOGIN,
    SECURITY_EVENTS.ACCOUNT_LOCKOUT,
    SECURITY_EVENTS.RATE_LIMIT_EXCEEDED,
  ];

  if (highSeverity.includes(eventType)) return 'error';
  if (mediumSeverity.includes(eventType)) return 'warn';
  return 'info';
}

module.exports = {
  securityMonitor,
  SECURITY_EVENTS,
  securityLogger,
};
