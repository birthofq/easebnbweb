import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const Notifications = () => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // all, unread, booking, system
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  useEffect(() => {
    if (user) {
      fetchNotifications();
    }
  }, [user, filter, page]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit: 20,
        ...(filter !== 'all' && { type: filter }),
        ...(filter === 'unread' && { unreadOnly: 'true' }),
      };

      const response = await axios.get('/api/notifications', { params });

      if (page === 1) {
        setNotifications(response.data.notifications);
      } else {
        setNotifications((prev) => [...prev, ...response.data.notifications]);
      }

      setHasMore(response.data.pagination.hasMore);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      setError('Failed to load notifications');
    } finally {
      setLoading(false);
    }
  };

  const markAsRead = async (notificationId) => {
    try {
      await axios.put(`/api/notifications/${notificationId}/read`);

      setNotifications((prev) =>
        prev.map((notif) =>
          notif._id === notificationId ? { ...notif, read: true } : notif
        )
      );
    } catch (error) {
      console.error('Error marking notification as read:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      await axios.put('/api/notifications/mark-all-read');

      setNotifications((prev) =>
        prev.map((notif) => ({ ...notif, read: true }))
      );
    } catch (error) {
      console.error('Error marking all as read:', error);
    }
  };

  const handleNotificationClick = (notification) => {
    if (!notification.read) {
      markAsRead(notification._id);
    }

    if (notification.actionUrl) {
      window.location.href = notification.actionUrl;
    }
  };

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

  const getNotificationIcon = (type) => {
    const icons = {
      booking_request: '📅',
      booking_approved: '✅',
      booking_rejected: '❌',
      booking_timeout: '⏰',
      booking_confirmed: '🎉',
      payment_received: '💰',
      welcome: '👋',
      email_verified: '✅',
    };
    return icons[type] || '📢';
  };

  const getPriorityColor = (priority) => {
    const colors = {
      urgent: '#e74c3c',
      high: '#f39c12',
      medium: '#3498db',
      low: '#95a5a6',
    };
    return colors[priority] || colors.medium;
  };

  const loadMore = () => {
    if (hasMore && !loading) {
      setPage((prev) => prev + 1);
    }
  };

  if (!user) {
    return (
      <div className='application'>
        <div className='error-message'>Please log in to view notifications</div>
      </div>
    );
  }

  return (
    <div className='booking-history'>
      <div className='page-header'>
        <div className='header-content'>
          <h1>Notifications</h1>
          <div className='header-actions'></div>
        </div>
      </div>

      <div className='booking-history-filter-buttons'>
        <button
          className={filter === 'all' ? 'active' : ''}
          onClick={() => {
            setFilter('all');
            setPage(1);
          }}
        >
          All
        </button>
        <button
          className={filter === 'unread' ? 'active' : ''}
          onClick={() => {
            setFilter('unread');
            setPage(1);
          }}
        >
          Unread
        </button>
        <button
          className={filter === 'booking_request' ? 'active' : ''}
          onClick={() => {
            setFilter('booking_request');
            setPage(1);
          }}
        >
          Bookings
        </button>
        <button
          className={filter === 'system' ? 'active' : ''}
          onClick={() => {
            setFilter('system');
            setPage(1);
          }}
        >
          System
        </button>
      </div>

      <button
        onClick={markAllAsRead}
        className='mark-all-read-btn'
        disabled={loading}
      >
        Mark all as read
      </button>

      {error && <div className='error-message'>{error}</div>}

      <div className='bookings-grid'>
        {loading && page === 1 ? (
          <div className='application'>
            <div className='loading-container'>
              <div className='loading-spinner'>
                <div className='spinner'></div>
              </div>
              <p>Loading notifications ...</p>
            </div>
          </div>
        ) : notifications.length > 0 ? (
          <>
            {notifications.map((notification) => (
              <div
                key={notification._id}
                className={`notification-card ${
                  !notification.read ? 'unread' : ''
                }`}
                onClick={() => handleNotificationClick(notification)}
              >
                <div
                  className='notification-priority-indicator'
                  style={{
                    backgroundColor: getPriorityColor(notification.priority),
                  }}
                ></div>

                <div className='notification-icon'>
                  {getNotificationIcon(notification.type)}
                </div>

                <div className='notification-content'>
                  <div className='notification-header-row'>
                    <h3 className='notification-title'>{notification.title}</h3>
                    <span className='notification-time'>
                      {formatTimeAgo(notification.createdAt)}
                    </span>
                  </div>

                  <p className='notification-message'>{notification.message}</p>

                  {(notification.priority === 'urgent' ||
                    notification.priority === 'high') && (
                    <span className={`priority-badge ${notification.priority}`}>
                      {notification.priority.charAt(0).toUpperCase() +
                        notification.priority.slice(1)}
                    </span>
                  )}
                </div>

                {!notification.read && <div className='unread-indicator'></div>}
              </div>
            ))}

            {/* Load More Button */}
            {hasMore && (
              <div className='load-more-section'>
                <button
                  onClick={loadMore}
                  disabled={loading}
                  className='load-more-btn'
                >
                  {loading ? 'Loading...' : 'Load More'}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className='empty-state'>
            <div className='empty-icon'>🔔</div>
            <h3>No notifications yet</h3>
            <p>
              {filter === 'unread'
                ? 'All caught up! No unread notifications.'
                : "When you have notifications, they'll appear here."}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
