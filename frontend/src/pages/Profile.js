import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useProperty } from '../context/PropertyContext';
import { Link } from 'react-router-dom';
import axios from 'axios';

const Profile = () => {
  const { user, logout, resendVerificationEmail, isHost } = useAuth();
  const { fetchProperties, properties } = useProperty();
  const [stats, setStats] = useState({
    totalBookings: 0,
    totalListings: 0,
    totalRevenue: 0,
    totalReviews: 0,
    memberSince: null,
  });
  const [recentActivity, setRecentActivity] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [resendingEmail, setResendingEmail] = useState(false);

  useEffect(() => {
    if (user) {
      fetchProfileData();
    }
  }, [user]);

  const fetchProfileData = async () => {
    try {
      setLoading(true);

      console.log('=== PROFILE DATA FETCH START ===');
      console.log('User:', user);
      console.log('User isHost flag:', user?.isHost);
      console.log('User role:', user?.role);
      console.log('isHost() function result:', isHost());

      // Always fetch user bookings first
      const bookingsResponse = await axios.get('/api/bookings/my-bookings');
      console.log('User bookings loaded:', bookingsResponse.data.length);

      let totalRevenue = 0;
      let totalListings = 0;

      // If user is a host, fetch host-specific data
      const userIsHost = isHost();
      console.log('Checking if user is host:', userIsHost);

      if (userIsHost) {
        console.log('User is host, fetching host data...');

        try {
          // Fetch host bookings and properties in parallel
          const [hostBookingsResponse, propertiesResponse] = await Promise.all([
            axios.get('/api/bookings/host-bookings'),
            axios.get('/api/properties'),
          ]);

          console.log(
            'Host bookings response:',
            hostBookingsResponse.data.length
          );
          console.log('Properties response:', propertiesResponse.data);

          // Calculate total revenue from host bookings - only count paid/completed bookings
          totalRevenue = hostBookingsResponse.data
            .filter(booking => 
              booking.paymentStatus === 'paid' && 
              ['confirmed', 'checked-in', 'checked-out', 'completed'].includes(booking.status)
            )
            .reduce((sum, booking) => {
              // Host gets 96% (minus 4% platform fee)
              const hostEarnings = Math.round((booking.totalPrice || 0) * 0.96);
              return sum + hostEarnings;
            }, 0);
          console.log('Total revenue calculated:', totalRevenue);

          // Calculate total properties owned by this host
          const allProperties =
            propertiesResponse.data.properties || propertiesResponse.data;
          console.log('All properties:', allProperties.length);
          console.log(
            'Looking for properties with host._id or host.id:',
            user._id || user.id
          );

          const userId = user._id || user.id; // Handle both _id and id formats
          const hostProperties = allProperties.filter((p) => {
            const matches =
              p.host._id === userId ||
              p.host === userId ||
              p.host.id === userId;
            console.log(
              `Property "${p.title}" host: ${
                p.host._id || p.host || p.host.id
              }, matches: ${matches}`
            );
            return matches;
          });

          totalListings = hostProperties.length;
          console.log('Host properties found:', totalListings);
        } catch (hostError) {
          console.error('Error fetching host data:', hostError);
        }
      } else {
        console.log('User is not a host, skipping host data...');
      }

      // Set all stats at once
      const newStats = {
        totalBookings: bookingsResponse.data.length,
        totalListings: totalListings,
        totalRevenue: totalRevenue,
        totalReviews: 0,
        memberSince: user.createdAt,
      };

      console.log('Setting stats:', newStats);
      setStats(newStats);

      // Set recent activity using bookings
      const recentBookings = bookingsResponse.data
        .slice(0, 5)
        .map((booking) => ({
          type: 'booking',
          title: booking.property.title,
          description: `${new Date(
            booking.checkIn
          ).toLocaleDateString()} - ${new Date(
            booking.checkOut
          ).toLocaleDateString()}`,
          createdAt: booking.createdAt,
          status: booking.status,
        }));

      setRecentActivity(recentBookings);
      console.log('=== PROFILE DATA FETCH COMPLETE ===');
    } catch (error) {
      console.error('Error fetching profile data:', error);
      setError('Failed to load profile data');
    } finally {
      // Only clear loading after ALL operations complete
      setLoading(false);
    }
  };

  console.log(loading);

  const handleResendVerification = async () => {
    if (!user?.email) return;

    setResendingEmail(true);
    setError('');
    setSuccess('');

    try {
      const result = await resendVerificationEmail(user.email);
      if (result.success) {
        setSuccess(result.message);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Failed to resend verification email');
    } finally {
      setResendingEmail(false);
    }
  };

  const getInitials = (firstName, lastName) => {
    return `${firstName?.charAt(0) || ''}${
      lastName?.charAt(0) || ''
    }`.toUpperCase();
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
    }).format(amount);
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#f39c12',
      confirmed: '#3498db',
      completed: '#2ecc71',
      cancelled: '#e74c3c',
    };
    return colors[status] || '#95a5a6';
  };

  if (loading) {
    return (
      <div className='application'>
        <div className='loading-container'>
          <div className='loading-spinner'>
            <div className='spinner'></div>
          </div>
          <p>Loading dashboard data ...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className='profile-container'>
        <div className='error-message'>
          Please <Link to='/login'>log in</Link> to view your profile.
        </div>
      </div>
    );
  }

  return (
    <div className='profile-container'>
      {/* Profile Header */}
      <div className='profile-header-section'>
        <div className='profile-avatar'>
          {user.profileImage ? (
            <img
              src={user.profileImage}
              alt='Profile'
              className='avatar-image'
            />
          ) : (
            <div className='avatar-placeholder'>
              {getInitials(user.firstName, user.lastName)}
            </div>
          )}
        </div>

        <div className='profile-info'>
          <h1 className='profile-name'>
            {user.firstName} {user.lastName}
          </h1>

          <div className='profile-details'>
            <span className='user-role'>
              {user.isHost ? '🏡 Host' : '👤 Guest'}
            </span>

            <div className='email-status'>
              <span className='email'>{user.email}</span>
              {user.isEmailConfirmed ? (
                <span className='status confirmed'>✓ Verified</span>
              ) : (
                <span className='status unconfirmed'>⚠ Unverified</span>
              )}
            </div>

            {stats.memberSince && (
              <span className='member-since'>
                Member since {formatDate(stats.memberSince)}
              </span>
            )}
          </div>
        </div>

        <div className='profile-actions'>
          <Link to='/profile/edit' className='edit-profile-btn'>
            Edit Profile
          </Link>
          <button onClick={logout} className='logout-btn'>
            Logout
          </button>
        </div>
      </div>

      {/* Email Verification Alert */}
      {!user.isEmailConfirmed && (
        <div className='verification-alert'>
          <div className='alert-content'>
            <span className='alert-icon'>⚠️</span>
            <div className='alert-text'>
              <strong>Email verification required</strong>
              <p>Please verify your email to access all features.</p>
            </div>
            <button
              onClick={handleResendVerification}
              disabled={resendingEmail}
              className='resend-btn'
            >
              {resendingEmail ? 'Sending...' : 'Resend Email'}
            </button>
          </div>
        </div>
      )}

      {error && <div className='error-message'>{error}</div>}
      {success && <div className='success-message'>{success}</div>}

      {/* Stats Section */}
      <div className='stats-section'>
        <h2>Your Stats</h2>
        <div className='stats-grid'>
          <div className='stat-card'>
            <div className='stat-number'>{stats.totalBookings}</div>
            <div className='stat-label'>Total Bookings</div>
          </div>

          {isHost() && (
            <>
              <div className='stat-card'>
                <div className='stat-number'>{stats.totalListings}</div>
                <div className='stat-label'>Properties Listed</div>
              </div>

              <div className='stat-card'>
                <div className='stat-number'>
                  {formatCurrency(stats.totalRevenue)}
                </div>
                <div className='stat-label'>Total Revenue</div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Quick Actions */}
      <div className='quick-actions-section'>
        <h2>Quick Actions</h2>
        <div className='actions-grid'>
          {user.isHost ? (
            <>
              <Link to='/add-property' className='action-card'>
                <div className='action-icon'>🏠</div>
                <div className='action-text'>
                  <h3>Create Listing</h3>
                  <p>Add a new property</p>
                </div>
              </Link>

              <Link to='/my-properties' className='action-card'>
                <div className='action-icon'>📋</div>
                <div className='action-text'>
                  <h3>Manage Listings</h3>
                  <p>View and edit your properties</p>
                </div>
              </Link>
            </>
          ) : (
            <>
              <Link to='/become-host' className='action-card'>
                <div className='action-icon'>🏡</div>
                <div className='action-text'>
                  <h3>Become a Host</h3>
                  <p>Start hosting your property</p>
                </div>
              </Link>
            </>
          )}

          <Link to='/' className='action-card'>
            <div className='action-icon'>🔍</div>
            <div className='action-text'>
              <h3>Find Places</h3>
              <p>Search for accommodations</p>
            </div>
          </Link>

          <Link to='/bookings' className='action-card'>
            <div className='action-icon'>📅</div>
            <div className='action-text'>
              <h3>My Bookings</h3>
              <p>View your reservations</p>
            </div>
          </Link>
        </div>
      </div>

      {/* Recent Activity */}
      <div className='activity-section'>
        <h2>Recent Bookings</h2>
        {loading ? (
          <div className='loading-spinner'>Loading activities...</div>
        ) : recentActivity.length > 0 ? (
          <div className='activity-list'>
            {recentActivity.map((activity, index) => (
              <div key={index} className='activity-item'>
                <div className='activity-icon'>🏠</div>
                <div className='activity-content'>
                  <div className='activity-title'>{activity.title}</div>
                  <div className='activity-description'>
                    {activity.description}
                  </div>
                  <div className='activity-meta'>
                    <span className='activity-date'>
                      {formatDate(activity.createdAt)}
                    </span>
                    <span
                      className='activity-status'
                      style={{
                        backgroundColor: getStatusColor(activity.status),
                        color: 'white',
                        padding: '2px 8px',
                        borderRadius: '12px',
                        fontSize: '12px',
                        marginLeft: '10px',
                      }}
                    >
                      {activity.status}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className='no-activity'>
            <p>No recent bookings to show.</p>
            <p>
              {user.isHost
                ? 'Start by creating your first listing!'
                : 'Start by booking your first stay!'}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Profile;
