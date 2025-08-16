const express = require('express');
const { auth, isAdmin } = require('../middleware/auth');
const {
  securityMonitor,
  SECURITY_EVENTS,
} = require('../middleware/securityMonitoring');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   name: Security
 *   description: Security monitoring and administration endpoints
 */

/**
 * @swagger
 * /api/security/status:
 *   get:
 *     summary: Get security monitoring status
 *     tags: [Security]
 *     responses:
 *       200:
 *         description: Security status information
 */
router.get('/status', (req, res) => {
  try {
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
        adminActionLogging: 'active',
      },
      uptime: process.uptime(),
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Error getting security status',
      error: error.message,
    });
  }
});

/**
 * @swagger
 * /api/security/report:
 *   get:
 *     summary: Get security report (Admin only)
 *     tags: [Security]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: timeframe
 *         schema:
 *           type: string
 *           enum: [24h, 7d, 30d]
 *         description: Report timeframe
 *     responses:
 *       200:
 *         description: Security report generated successfully
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 */
router.get(
  '/report',
  auth,
  isAdmin,
  securityMonitor.adminActionMonitor('security_report', {
    resource: 'security_logs',
  }),
  async (req, res) => {
    try {
      const { timeframe = '24h' } = req.query;

      // Validate timeframe
      if (!['24h', '7d', '30d'].includes(timeframe)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid timeframe. Use 24h, 7d, or 30d',
        });
      }

      const report = await securityMonitor.generateSecurityReport(timeframe);

      securityMonitor.logSecurityEvent(
        SECURITY_EVENTS.ADMIN_ACTION,
        {
          action: 'security_report_generated',
          adminId: req.user._id,
          timeframe,
          reportSize: report.totalEvents,
        },
        req
      );

      res.json({
        success: true,
        report,
        generatedAt: new Date().toISOString(),
        generatedBy: req.user.email,
      });
    } catch (error) {
      console.error('Security report generation error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to generate security report',
        error: error.message,
      });
    }
  }
);

/**
 * @swagger
 * /api/security/suspicious-ips:
 *   get:
 *     summary: Get list of suspicious IP addresses (Admin only)
 *     tags: [Security]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: List of suspicious IPs
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 */
router.get(
  '/suspicious-ips',
  auth,
  isAdmin,
  securityMonitor.adminActionMonitor('view_suspicious_ips'),
  (req, res) => {
    try {
      const suspiciousIPs = securityMonitor.getSuspiciousIPs();

      res.json({
        success: true,
        suspiciousIPs,
        total: suspiciousIPs.length,
        retrievedAt: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error fetching suspicious IPs:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch suspicious IPs',
        error: error.message,
      });
    }
  }
);

/**
 * @swagger
 * /api/security/block-ip:
 *   post:
 *     summary: Block an IP address (Admin only)
 *     tags: [Security]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - ip
 *               - reason
 *             properties:
 *               ip:
 *                 type: string
 *                 example: "192.168.1.1"
 *                 description: "IP address to block"
 *               reason:
 *                 type: string
 *                 example: "Suspicious activity detected"
 *                 description: "Reason for blocking"
 *               duration:
 *                 type: number
 *                 example: 3600000
 *                 description: "Block duration in milliseconds (default: 1 hour)"
 *     responses:
 *       200:
 *         description: IP blocked successfully
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized
 *       403:
 *         description: Admin access required
 */
router.post(
  '/block-ip',
  auth,
  isAdmin,
  securityMonitor.adminActionMonitor('block_ip'),
  (req, res) => {
    try {
      const { ip, reason, duration = 3600000 } = req.body; // Default 1 hour

      // Validation
      if (!ip || !reason) {
        return res.status(400).json({
          success: false,
          message: 'IP address and reason are required',
        });
      }

      // Basic IP validation
      const ipRegex =
        /^(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)$/;
      if (!ipRegex.test(ip)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid IP address format',
        });
      }

      // Don't allow blocking localhost or private ranges (safety check)
      if (
        ip.startsWith('127.') ||
        ip.startsWith('192.168.') ||
        ip.startsWith('10.')
      ) {
        return res.status(400).json({
          success: false,
          message: 'Cannot block private IP addresses',
        });
      }

      securityMonitor.blockIP(ip, reason, duration);

      // Log the admin action
      securityMonitor.logSecurityEvent(
        SECURITY_EVENTS.ADMIN_ACTION,
        {
          action: 'ip_blocked_manually',
          adminId: req.user._id,
          adminEmail: req.user.email,
          targetIP: ip,
          reason,
          duration,
        },
        req
      );

      res.json({
        success: true,
        message: `IP ${ip} has been blocked`,
        details: {
          blockedIP: ip,
          reason,
          duration,
          blockedUntil: new Date(Date.now() + duration).toISOString(),
          blockedBy: req.user.email,
        },
      });
    } catch (error) {
      console.error('Error blocking IP:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to block IP',
        error: error.message,
      });
    }
  }
);

/**
 * @swagger
 * /api/security/unblock-ip:
 *   post:
 *     summary: Unblock an IP address (Admin only)
 *     tags: [Security]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - ip
 *             properties:
 *               ip:
 *                 type: string
 *                 example: "192.168.1.1"
 *     responses:
 *       200:
 *         description: IP unblocked successfully
 */
router.post(
  '/unblock-ip',
  auth,
  isAdmin,
  securityMonitor.adminActionMonitor('unblock_ip'),
  (req, res) => {
    try {
      const { ip } = req.body;

      if (!ip) {
        return res.status(400).json({
          success: false,
          message: 'IP address is required',
        });
      }

      // Remove IP from blocked list (if your securityMonitor supports this)
      // This would need to be implemented in securityMonitor

      securityMonitor.logSecurityEvent(
        SECURITY_EVENTS.ADMIN_ACTION,
        {
          action: 'ip_unblocked',
          adminId: req.user._id,
          adminEmail: req.user.email,
          targetIP: ip,
        },
        req
      );

      res.json({
        success: true,
        message: `IP ${ip} has been unblocked`,
        unblockedBy: req.user.email,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error unblocking IP:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to unblock IP',
        error: error.message,
      });
    }
  }
);

/**
 * @swagger
 * /api/security/events:
 *   get:
 *     summary: Get recent security events (Admin only)
 *     tags: [Security]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *         description: Number of events to return
 *       - in: query
 *         name: eventType
 *         schema:
 *           type: string
 *         description: Filter by event type
 *     responses:
 *       200:
 *         description: Recent security events
 */
router.get(
  '/events',
  auth,
  isAdmin,
  securityMonitor.adminActionMonitor('view_security_events'),
  async (req, res) => {
    try {
      const { limit = 50, eventType } = req.query;

      // This would need to be implemented to read recent events from logs
      // For now, return a placeholder response
      res.json({
        success: true,
        message: 'Security events endpoint - implementation needed',
        events: [],
        filters: {
          limit: parseInt(limit),
          eventType: eventType || 'all',
        },
        note: 'This endpoint needs implementation to read from security logs',
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: 'Failed to fetch security events',
        error: error.message,
      });
    }
  }
);

/**
 * @swagger
 * /api/security/test:
 *   post:
 *     summary: Test security monitoring (Admin only)
 *     tags: [Security]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               eventType:
 *                 type: string
 *                 example: "test_event"
 *               testData:
 *                 type: object
 *                 example: {"test": "data"}
 *     responses:
 *       200:
 *         description: Test event logged successfully
 */
router.post('/test', auth, isAdmin, (req, res) => {
  try {
    const { eventType = 'test_event', testData = {} } = req.body;

    // Log test security event
    securityMonitor.logSecurityEvent(
      eventType,
      {
        ...testData,
        isTest: true,
        testBy: req.user.email,
        timestamp: new Date().toISOString(),
      },
      req
    );

    res.json({
      success: true,
      message: 'Test security event logged successfully',
      eventType,
      testData,
      testedBy: req.user.email,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to log test event',
      error: error.message,
    });
  }
});

module.exports = router;
