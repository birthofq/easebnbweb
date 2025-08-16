// backend/middleware/securityMonitoring.js - Fixed Version
const winston = require('winston');
const rateLimit = require('express-rate-limit');
const { createHash } = require('crypto');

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
      filename: 'logs/security.log',
      maxsize: 10485760, // 10MB
      maxFiles: 10,
      tailable: true,
    }),
    new winston.transports.File({
      filename: 'logs/security-alerts.log',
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

// Define suspicious patterns with proper escaping
const suspiciousPatterns = [
  // SQL injection patterns
  {
    name: 'SQL_INJECTION',
    pattern: new RegExp("('|\\\\')|(;|%3B)|(--|/\\*)|(\\||%7C)", 'i'),
    severity: 'high',
  },
  // XSS patterns
  {
    name: 'XSS_ATTEMPT',
    pattern: new RegExp(
      '(<script|javascript:|onload=|onerror=|onclick=|onmouseover=)',
      'i'
    ),
    severity: 'high',
  },
  // Path traversal
  {
    name: 'PATH_TRAVERSAL',
    pattern: new RegExp('(\\.\\./|\\.\\.|%2e%2e%2f|%2e%2e%5c)', 'i'),
    severity: 'medium',
  },
  // Command injection
  {
    name: 'COMMAND_INJECTION',
    pattern: new RegExp('(\\||;|&|`|\\$\\(|\\$\\{)', 'i'),
    severity: 'high',
  },
  // NoSQL injection
  {
    name: 'NOSQL_INJECTION',
    pattern: new RegExp('(\\$where|\\$ne|\\$gt|\\$lt|\\$regex|\\$or)', 'i'),
    severity: 'medium',
  },
  // File inclusion
  {
    name: 'FILE_INCLUSION',
    pattern: new RegExp('(/etc/passwd|/etc/shadow|boot\\.ini|win\\.ini)', 'i'),
    severity: 'high',
  },
  // Additional security patterns
  {
    name: 'LDAP_INJECTION',
    pattern: new RegExp('(\\(\\||\\)\\(|\\*\\)|\\(cn=)', 'i'),
    severity: 'medium',
  },
  {
    name: 'XXE_ATTEMPT',
    pattern: new RegExp('(<!ENTITY|<!DOCTYPE.*ENTITY|SYSTEM.*file://)', 'i'),
    severity: 'high',
  },
];

// Security monitoring middleware
const securityMonitor = {
  // Log security events
  logSecurityEvent: (eventType, details = {}, req = null) => {
    const logData = {
      eventType,
      timestamp: new Date().toISOString(),
      ip: req?.ip || req?.connection?.remoteAddress,
      userAgent: req?.get('User-Agent'),
      userId: req?.user?._id,
      sessionId: req?.sessionID,
      url: req?.originalUrl,
      method: req?.method,
      ...details,
    };

    // Determine log level based on event severity
    const level = getSeverityLevel(eventType);
    securityLogger.log(level, 'Security Event', logData);

    // Update IP tracking
    if (req?.ip) {
      updateIPTracking(req.ip, eventType);
    }

    // Check for suspicious patterns
    if (level === 'warn' || level === 'error') {
      checkSuspiciousActivity(logData);
    }
  },

  // Monitor failed login attempts
  loginAttemptMonitor: (req, res, next) => {
    const originalSend = res.send;

    res.send = function (data) {
      try {
        const responseData = typeof data === 'string' ? JSON.parse(data) : data;

        if (
          res.statusCode === 400 &&
          responseData.message?.includes('Invalid credentials')
        ) {
          securityMonitor.logSecurityEvent(
            SECURITY_EVENTS.FAILED_LOGIN,
            {
              email: req.body?.email,
              attemptNumber: getIPAttemptCount(req.ip),
              fingerprint: generateFingerprint(req),
            },
            req
          );
        } else if (res.statusCode === 200 && responseData.token) {
          securityMonitor.logSecurityEvent(
            SECURITY_EVENTS.SUCCESSFUL_LOGIN,
            {
              userId: responseData.user?._id,
              email: responseData.user?.email,
              role: responseData.user?.role,
            },
            req
          );
        }
      } catch (error) {
        console.error('Login monitor error:', error);
      }

      originalSend.call(this, data);
    };

    next();
  },

  // Monitor suspicious request patterns
  suspiciousActivityMonitor: (req, res, next) => {
    try {
      const requestString = `${req.url} ${JSON.stringify(
        req.body || {}
      )} ${JSON.stringify(req.query || {})}`;

      for (const patternObj of suspiciousPatterns) {
        if (patternObj.pattern.test(requestString)) {
          securityMonitor.logSecurityEvent(
            SECURITY_EVENTS.SUSPICIOUS_ACTIVITY,
            {
              patternName: patternObj.name,
              pattern: patternObj.pattern.toString(),
              severity: patternObj.severity,
              requestData: {
                url: req.url,
                method: req.method,
                body: sanitizeLogData(req.body),
                query: req.query,
              },
            },
            req
          );

          // Block obviously malicious requests to URL
          if (
            patternObj.pattern.test(req.url) &&
            patternObj.severity === 'high'
          ) {
            return res.status(403).json({
              success: false,
              message: 'Request blocked for security reasons',
              code: 'SECURITY_VIOLATION',
            });
          }
          break;
        }
      }
    } catch (error) {
      console.error('Suspicious activity monitor error:', error);
    }

    next();
  },

  // Monitor admin actions
  adminActionMonitor: (action, details = {}) => {
    return (req, res, next) => {
      if (req.user && req.user.role === 'admin') {
        securityMonitor.logSecurityEvent(
          SECURITY_EVENTS.ADMIN_ACTION,
          {
            action,
            adminId: req.user._id,
            adminEmail: req.user.email,
            targetResource: details.targetResource,
            ...details,
          },
          req
        );
      }
      next();
    };
  },

  // Monitor file uploads
  fileUploadMonitor: (req, res, next) => {
    if (req.files || req.file) {
      const files = req.files || [req.file];

      files.forEach((file) => {
        if (file) {
          securityMonitor.logSecurityEvent(
            SECURITY_EVENTS.FILE_UPLOAD,
            {
              fileName: file.originalname,
              fileSize: file.size,
              mimeType: file.mimetype,
              uploadPath: file.path,
              userId: req.user?._id,
            },
            req
          );
        }
      });
    }
    next();
  },

  // Monitor payment activities
  paymentMonitor: (activityType, details = {}) => {
    return (req, res, next) => {
      securityMonitor.logSecurityEvent(
        SECURITY_EVENTS.PAYMENT_ACTIVITY,
        {
          activityType,
          userId: req.user?._id,
          amount: details.amount,
          currency: details.currency,
          paymentMethod: details.paymentMethod,
          ...details,
        },
        req
      );
      next();
    };
  },

  // Rate limiting with security logging
  createSecureRateLimit: (options = {}) => {
    return rateLimit({
      ...options,
      handler: (req, res) => {
        securityMonitor.logSecurityEvent(
          SECURITY_EVENTS.RATE_LIMIT_EXCEEDED,
          {
            limit: options.max,
            windowMs: options.windowMs,
            endpoint: req.path,
          },
          req
        );

        res.status(429).json({
          success: false,
          message: 'Too many requests. Please try again later.',
          retryAfter: Math.round(options.windowMs / 1000),
        });
      },
    });
  },

  // Generate security report
  generateSecurityReport: async (timeframe = '24h') => {
    const hours = timeframe === '24h' ? 24 : timeframe === '7d' ? 168 : 1;
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);

    try {
      const fs = require('fs').promises;
      const path = require('path');
      const logPath = path.join(__dirname, '../logs/security.log');

      // Check if log file exists
      try {
        await fs.access(logPath);
      } catch (error) {
        return {
          timeframe,
          totalEvents: 0,
          eventsByType: {},
          topIPs: {},
          suspiciousActivity: [],
          recommendations: [],
          error: 'No security log file found',
        };
      }

      const logContent = await fs.readFile(logPath, 'utf8');
      const lines = logContent.split('\n').filter((line) => line.trim());

      const events = [];
      for (const line of lines) {
        try {
          const event = JSON.parse(line);
          if (new Date(event.timestamp) > since) {
            events.push(event);
          }
        } catch (parseError) {
          // Skip invalid JSON lines
          continue;
        }
      }

      const report = {
        timeframe,
        totalEvents: events.length,
        eventsByType: {},
        topIPs: {},
        suspiciousActivity: [],
        recommendations: [],
      };

      // Analyze events
      events.forEach((event) => {
        // Count by event type
        report.eventsByType[event.eventType] =
          (report.eventsByType[event.eventType] || 0) + 1;

        // Count by IP
        if (event.ip) {
          report.topIPs[event.ip] = (report.topIPs[event.ip] || 0) + 1;
        }

        // Collect suspicious activities
        if (event.level === 'warn' || event.level === 'error') {
          report.suspiciousActivity.push(event);
        }
      });

      // Generate recommendations
      report.recommendations = generateSecurityRecommendations(report);

      return report;
    } catch (error) {
      securityLogger.error('Failed to generate security report', {
        error: error.message,
      });
      throw error;
    }
  },

  // Get suspicious IPs
  getSuspiciousIPs: () => {
    const result = [];
    for (const [ip, data] of suspiciousIPs.entries()) {
      result.push({
        ip,
        reason: data.reason,
        timestamp: data.timestamp,
        attempts: data.attempts,
      });
    }
    return result;
  },

  // Block IP temporarily
  blockIP: (ip, reason, duration = 3600000) => {
    // 1 hour default
    suspiciousIPs.set(ip, {
      reason,
      timestamp: Date.now(),
      blocked: true,
      blockUntil: Date.now() + duration,
    });

    securityLogger.warn('IP blocked', { ip, reason, duration });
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

function updateIPTracking(ip, eventType) {
  const now = Date.now();
  const attempts = ipAttempts.get(ip) || [];

  // Clean old attempts (older than 1 hour)
  const recentAttempts = attempts.filter(
    (attempt) => now - attempt.timestamp < 3600000
  );

  recentAttempts.push({ eventType, timestamp: now });
  ipAttempts.set(ip, recentAttempts);

  // Mark as suspicious if too many failed attempts
  if (eventType === SECURITY_EVENTS.FAILED_LOGIN) {
    const failedAttempts = recentAttempts.filter(
      (attempt) => attempt.eventType === SECURITY_EVENTS.FAILED_LOGIN
    );

    if (failedAttempts.length >= 5) {
      suspiciousIPs.set(ip, {
        reason: 'Multiple failed login attempts',
        timestamp: now,
        attempts: failedAttempts.length,
      });

      securityLogger.warn('Suspicious IP detected', {
        ip,
        failedAttempts: failedAttempts.length,
        timeWindow: '1 hour',
      });
    }
  }
}

function getIPAttemptCount(ip) {
  const attempts = ipAttempts.get(ip) || [];
  return attempts.filter((attempt) => Date.now() - attempt.timestamp < 3600000)
    .length;
}

function generateFingerprint(req) {
  const data = `${req.get('User-Agent') || ''}${
    req.get('Accept-Language') || ''
  }${req.ip || ''}`;
  return createHash('md5').update(data).digest('hex');
}

function sanitizeLogData(data) {
  if (!data || typeof data !== 'object') return data;

  const sanitized = { ...data };
  const sensitiveFields = [
    'password',
    'token',
    'secret',
    'key',
    'authorization',
  ];

  sensitiveFields.forEach((field) => {
    if (sanitized[field]) {
      sanitized[field] = '[REDACTED]';
    }
  });

  return sanitized;
}

function checkSuspiciousActivity(logData) {
  // Real-time alerting logic
  if (logData.eventType === SECURITY_EVENTS.BRUTE_FORCE_ATTEMPT) {
    console.warn(`🚨 SECURITY ALERT: Brute force attempt from ${logData.ip}`);

    // Could integrate with external alerting systems here
    // Example: Send to Slack, Discord, email, etc.
  }

  if (
    logData.eventType === SECURITY_EVENTS.SUSPICIOUS_ACTIVITY &&
    logData.severity === 'high'
  ) {
    console.warn(
      `🚨 HIGH SEVERITY: ${logData.patternName} detected from ${logData.ip}`
    );
  }
}

function generateSecurityRecommendations(report) {
  const recommendations = [];

  // High number of failed logins
  if (report.eventsByType[SECURITY_EVENTS.FAILED_LOGIN] > 100) {
    recommendations.push({
      priority: 'high',
      category: 'authentication',
      message:
        'High number of failed login attempts detected. Consider implementing CAPTCHA or account lockout policies.',
      action: 'Implement progressive authentication delays',
    });
  }

  // Suspicious activity detected
  if (report.suspiciousActivity.length > 10) {
    recommendations.push({
      priority: 'high',
      category: 'security',
      message:
        'Multiple suspicious activities detected. Review security logs and consider blocking suspicious IPs.',
      action: 'Review and potentially block suspicious IP addresses',
    });
  }

  // Rate limiting triggered frequently
  if (report.eventsByType[SECURITY_EVENTS.RATE_LIMIT_EXCEEDED] > 50) {
    recommendations.push({
      priority: 'medium',
      category: 'performance',
      message:
        'Rate limits frequently exceeded. Consider adjusting limits or implementing progressive rate limiting.',
      action: 'Review rate limiting configuration',
    });
  }

  // Admin actions without MFA
  if (report.eventsByType[SECURITY_EVENTS.ADMIN_ACTION] > 0) {
    recommendations.push({
      priority: 'medium',
      category: 'access_control',
      message:
        'Admin actions detected. Ensure multi-factor authentication is enabled for admin accounts.',
      action: 'Implement MFA for admin accounts',
    });
  }

  return recommendations;
}

module.exports = {
  securityMonitor,
  SECURITY_EVENTS,
};
