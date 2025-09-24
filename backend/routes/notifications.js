const express = require('express');
const { auth } = require('../middleware/auth');
const {
  getUserNotifications,
  getUnreadCount,
  markAsRead,
  markAllAsRead
} = require('../utils/notificationService');

const router = express.Router();

// Get user notifications with pagination and filtering
router.get('/', auth, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      type,
      unreadOnly = 'false'
    } = req.query;

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      type,
      unreadOnly: unreadOnly === 'true'
    };

    const notifications = await getUserNotifications(req.user._id, options);
    
    res.json({
      notifications,
      pagination: {
        page: options.page,
        limit: options.limit,
        hasMore: notifications.length === options.limit
      }
    });
  } catch (error) {
    console.error('❌ Get notifications error:', error);
    res.status(500).json({ 
      message: 'Failed to fetch notifications', 
      error: error.message 
    });
  }
});

// Get unread notification count
router.get('/unread-count', auth, async (req, res) => {
  try {
    const count = await getUnreadCount(req.user._id);
    res.json({ unreadCount: count });
  } catch (error) {
    console.error('❌ Get unread count error:', error);
    res.status(500).json({ 
      message: 'Failed to get unread count', 
      error: error.message 
    });
  }
});

// Mark specific notification as read
router.put('/:id/read', auth, async (req, res) => {
  try {
    const notification = await markAsRead(req.params.id, req.user._id);
    res.json({ 
      message: 'Notification marked as read',
      notification 
    });
  } catch (error) {
    console.error('❌ Mark as read error:', error);
    if (error.message === 'Notification not found') {
      return res.status(404).json({ message: error.message });
    }
    res.status(500).json({ 
      message: 'Failed to mark notification as read', 
      error: error.message 
    });
  }
});

// Mark all notifications as read
router.put('/mark-all-read', auth, async (req, res) => {
  try {
    const result = await markAllAsRead(req.user._id);
    res.json({ 
      message: 'All notifications marked as read',
      modifiedCount: result.modifiedCount 
    });
  } catch (error) {
    console.error('❌ Mark all as read error:', error);
    res.status(500).json({ 
      message: 'Failed to mark all notifications as read', 
      error: error.message 
    });
  }
});

// Get notifications by type
router.get('/type/:type', auth, async (req, res) => {
  try {
    const { type } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      type
    };

    const notifications = await getUserNotifications(req.user._id, options);
    
    res.json({
      notifications,
      type,
      pagination: {
        page: options.page,
        limit: options.limit,
        hasMore: notifications.length === options.limit
      }
    });
  } catch (error) {
    console.error('❌ Get notifications by type error:', error);
    res.status(500).json({ 
      message: 'Failed to fetch notifications', 
      error: error.message 
    });
  }
});

module.exports = router;