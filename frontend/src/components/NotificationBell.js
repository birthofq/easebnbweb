import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const NotificationBell = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);

  // Fetch notifications when component mounts or user changes
  useEffect(() => {
    if (user) {
      fetchUnreadCount();
    }
  }, [user]);

  // Fetch unread notification count
  const fetchUnreadCount = async () => {
    try {
      const response = await axios.get('/api/notifications/unread-count');
      setUnreadCount(response.data.unreadCount);
    } catch (error) {
      console.error('Error fetching unread count:', error);
    }
  };

  // Fetch notifications for dropdown
  const fetchNotifications = async () => {
    if (loading) return;
    
    setLoading(true);
    try {
      const response = await axios.get('/api/notifications?limit=10');
      setNotifications(response.data.notifications);
    } catch (error) {
      console.error('Error fetching notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  // Handle bell click
  const handleBellClick = () => {
    if (!showDropdown) {
      fetchNotifications();
    }
    setShowDropdown(!showDropdown);
  };

  // Mark notification as read
  const markAsRead = async (notificationId) => {
    try {
      await axios.put(`/api/notifications/${notificationId}/read`);
      
      // Update local state
      setNotifications(prev => 
        prev.map(notif => 
          notif._id === notificationId 
            ? { ...notif, read: true } 
            : notif
        )
      );
      
      // Update unread count
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  // Mark all as read
  const markAllAsRead = async () => {
    try {
      await axios.put('/api/notifications/mark-all-read');
      
      // Update local state
      setNotifications(prev => 
        prev.map(notif => ({ ...notif, read: true }))
      );
      setUnreadCount(0);
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  // Handle notification click
  const handleNotificationClick = (notification) => {
    if (!notification.read) {
      markAsRead(notification._id);
    }
    
    if (notification.actionUrl) {
      window.location.href = notification.actionUrl;
    }
    
    setShowDropdown(false);
  };

  // Format time ago
  const formatTimeAgo = (dateString) => {
    const now = new Date();
    const date = new Date(dateString);
    const diff = now - date;
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);
    
    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return 'Just now';
  };

  // Get notification icon based on type
  const getNotificationIcon = (type) => {
    const icons = {
      booking_request: '📅',
      booking_approved: '✅',
      booking_rejected: '❌',
      booking_timeout: '⏰',
      booking_confirmed: '🎉',
      payment_received: '💰',
      welcome: '👋',
      email_verified: '✅'
    };
    return icons[type] || '📢';
  };

  if (!user) return null;

  return (
    <div className='notification-bell-container'>
      <button 
        className='notification-bell' 
        onClick={handleBellClick}
        aria-label='Notifications'
      >
        🔔
        {unreadCount > 0 && (
          <span className='notification-badge'>{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {showDropdown && (
        <div className='notification-dropdown'>
          <div className='notification-header'>
            <h4>Notifications</h4>
            {unreadCount > 0 && (
              <button 
                className='mark-all-read-btn'
                onClick={markAllAsRead}
              >
                Mark all as read
              </button>
            )}
          </div>

          <div className='notification-list'>
            {loading ? (
              <div className='notification-loading'>Loading...</div>
            ) : notifications.length > 0 ? (
              notifications.map((notification) => (
                <div
                  key={notification._id}
                  className={`notification-item ${!notification.read ? 'unread' : ''}`}
                  onClick={() => handleNotificationClick(notification)}
                >
                  <div className='notification-icon'>
                    {getNotificationIcon(notification.type)}
                  </div>
                  <div className='notification-content'>
                    <div className='notification-title'>{notification.title}</div>
                    <div className='notification-message'>{notification.message}</div>
                    <div className='notification-time'>
                      {formatTimeAgo(notification.createdAt)}
                    </div>
                  </div>
                  {!notification.read && <div className='unread-dot'></div>}
                </div>
              ))
            ) : (
              <div className='no-notifications'>
                No notifications yet
              </div>
            )}
          </div>

          {notifications.length > 0 && (
            <div className='notification-footer'>
              <a href='/notifications' onClick={() => setShowDropdown(false)}>
                View all notifications
              </a>
            </div>
          )}
        </div>
      )}

      {/* Overlay to close dropdown */}
      {showDropdown && (
        <div 
          className='notification-overlay'
          onClick={() => setShowDropdown(false)}
        />
      )}
    </div>
  );
};

export default NotificationBell;