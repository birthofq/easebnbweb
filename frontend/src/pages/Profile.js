import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import axios from 'axios';

const Profile = () => {
  const { user, logout, resendVerificationEmail } = useAuth();
  const [stats, setStats] = useState({
    totalBookings: 0,
    totalListings: 0,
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
      const [statsResponse, activityResponse] = await Promise.all([
        axios.get('/api/user/stats'),
        axios.get('/api/user/recent-activity'),
      ]);

      setStats({
        totalBookings: statsResponse.data.totalBookings || 0,
        totalListings: statsResponse.data.totalListings || 0,
        totalReviews: statsResponse.data.totalReviews || 0,
        memberSince: user.createdAt,
      });

      setRecentActivity(activityResponse.data.activities || []);
    } catch (error) {
      console.error('Error fetching profile data:', error);
      setError('Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user?.email) return;

    setResendingEmail(true);
    setError('');
    setSuccess('');

    const result = await resendVerificationEmail(user.email);

    if (result.success) {
      setSuccess(result.message);
    } else {
      setError(result.error);
    }

    setResendingEmail(false);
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

  const getActivityIcon = (type) => {
    switch (type) {
      case 'booking':
        return '🏠';
      case 'review':
        return '⭐';
      case 'listing':
        return '📝';
      case 'payment':
        return '💳';
      default:
        return '📋';
    }
  };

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

          {user.bio && <p className='profile-bio'>{user.bio}</p>}
        </div>

        <div className='profile-actions'>
          <Link to='/profile/manage' className='edit-profile-btn'>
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
              <p>
                Please verify your email to access all features including
                booking and hosting.
              </p>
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

      {/* Messages */}
      {error && <div className='error-message'>{error}</div>}
      {success && <div className='success-message'>{success}</div>}

      <div className='profile-content'>
        {/* Stats Section */}
        <div className='stats-section'>
          <h2>Your Stats</h2>
          <div className='stats-grid'>
            <div className='stat-card'>
              <div className='stat-number'>{stats.totalBookings}</div>
              <div className='stat-label'>Total Bookings</div>
            </div>

            {user.isHost && (
              <div className='stat-card'>
                <div className='stat-number'>{stats.totalListings}</div>
                <div className='stat-label'>Active Listings</div>
              </div>
            )}

            <div className='stat-card'>
              <div className='stat-number'>{stats.totalReviews}</div>
              <div className='stat-label'>Reviews</div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className='quick-actions-section'>
          <h2>Quick Actions</h2>
          <div className='actions-grid'>
            {user.isHost ? (
              <>
                <Link to='/listings/create' className='action-card'>
                  <div className='action-icon'>🏠</div>
                  <div className='action-text'>
                    <h3>Create Listing</h3>
                    <p>Add a new property</p>
                  </div>
                </Link>

                <Link to='/host/listings' className='action-card'>
                  <div className='action-icon'>📋</div>
                  <div className='action-text'>
                    <h3>Manage Listings</h3>
                    <p>View and edit your properties</p>
                  </div>
                </Link>

                <Link to='/host/bookings' className='action-card'>
                  <div className='action-icon'>📅</div>
                  <div className='action-text'>
                    <h3>Manage Bookings</h3>
                    <p>View guest reservations</p>
                  </div>
                </Link>
              </>
            ) : (
              <>
                <Link to='/search' className='action-card'>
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

                <Link to='/become-host' className='action-card'>
                  <div className='action-icon'>🏡</div>
                  <div className='action-text'>
                    <h3>Become a Host</h3>
                    <p>Start hosting your property</p>
                  </div>
                </Link>
              </>
            )}

            <Link to='/profile/manage' className='action-card'>
              <div className='action-icon'>⚙️</div>
              <div className='action-text'>
                <h3>Account Settings</h3>
                <p>Manage your account</p>
              </div>
            </Link>
          </div>
        </div>

        {/* Recent Activity */}
        <div className='activity-section'>
          <h2>Recent Activity</h2>
          {loading ? (
            <div className='loading-spinner'>Loading activities...</div>
          ) : recentActivity.length > 0 ? (
            <div className='activity-list'>
              {recentActivity.slice(0, 5).map((activity, index) => (
                <div key={index} className='activity-item'>
                  <div className='activity-icon'>
                    {getActivityIcon(activity.type)}
                  </div>
                  <div className='activity-content'>
                    <div className='activity-title'>{activity.title}</div>
                    <div className='activity-description'>
                      {activity.description}
                    </div>
                    <div className='activity-date'>
                      {formatDate(activity.createdAt)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className='no-activity'>
              <p>No recent activity to show.</p>
              <p>
                Start by{' '}
                {user.isHost ? 'creating a listing' : 'making a booking'}!
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Profile;
