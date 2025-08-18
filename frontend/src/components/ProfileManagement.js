import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const ProfileManagement = () => {
  const { user, logout } = useAuth();
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    bio: '',
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [activeTab, setActiveTab] = useState('profile');

  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phone: user.phone || '',
        bio: user.bio || '',
        currentPassword: '',
        newPassword: '',
        confirmNewPassword: '',
      });
    }
  }, [user]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    // Clear messages when user starts typing
    if (error) setError('');
    if (success) setSuccess('');
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const profileData = {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        bio: formData.bio,
      };

      const response = await axios.put('/api/auth/profile', profileData);

      setSuccess('Profile updated successfully!');
      setIsEditing(false);

      // Update user context if needed
      // You might want to add an updateUser method to your AuthContext
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (formData.newPassword !== formData.confirmNewPassword) {
      setError('New passwords do not match');
      return;
    }

    if (formData.newPassword.length < 6) {
      setError('New password must be at least 6 characters long');
      return;
    }

    setLoading(true);

    try {
      await axios.put('/api/auth/change-password', {
        currentPassword: formData.currentPassword,
        newPassword: formData.newPassword,
      });

      setSuccess('Password changed successfully!');
      setFormData({
        ...formData,
        currentPassword: '',
        newPassword: '',
        confirmNewPassword: '',
      });
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to change password');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (
      window.confirm(
        'Are you sure you want to delete your account? This action cannot be undone.'
      )
    ) {
      try {
        await axios.delete('/api/auth/account');
        logout();
      } catch (error) {
        setError('Failed to delete account');
      }
    }
  };

  if (!user) {
    return (
      <div className='profile-container'>
        <div className='error-message'>Please log in to view your profile.</div>
      </div>
    );
  }

  return (
    <div className='profile-container'>
      <div className='profile-header'>
        <h1>Profile Management</h1>
        <div className='profile-tabs'>
          <button
            className={`tab ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveTab('profile')}
          >
            Profile Info
          </button>
          <button
            className={`tab ${activeTab === 'security' ? 'active' : ''}`}
            onClick={() => setActiveTab('security')}
          >
            Security
          </button>
          <button
            className={`tab ${activeTab === 'account' ? 'active' : ''}`}
            onClick={() => setActiveTab('account')}
          >
            Account
          </button>
        </div>
      </div>

      {error && <div className='error-message'>{error}</div>}
      {success && <div className='success-message'>{success}</div>}

      {activeTab === 'profile' && (
        <div className='profile-section'>
          <div className='section-header'>
            <h2>Personal Information</h2>
            {!isEditing && (
              <button
                className='edit-button'
                onClick={() => setIsEditing(true)}
              >
                Edit Profile
              </button>
            )}
          </div>

          <form onSubmit={handleProfileUpdate}>
            <div className='form-row'>
              <div className='form-group'>
                <label htmlFor='firstName'>First Name</label>
                <input
                  type='text'
                  id='firstName'
                  name='firstName'
                  value={formData.firstName}
                  onChange={handleChange}
                  disabled={!isEditing}
                  required
                />
              </div>

              <div className='form-group'>
                <label htmlFor='lastName'>Last Name</label>
                <input
                  type='text'
                  id='lastName'
                  name='lastName'
                  value={formData.lastName}
                  onChange={handleChange}
                  disabled={!isEditing}
                  required
                />
              </div>
            </div>

            <div className='form-group'>
              <label htmlFor='email'>Email</label>
              <input
                type='email'
                id='email'
                name='email'
                value={formData.email}
                onChange={handleChange}
                disabled={!isEditing}
                required
              />
              {!user.isEmailConfirmed && (
                <span className='email-status'>Email not confirmed</span>
              )}
            </div>

            <div className='form-group'>
              <label htmlFor='phone'>Phone Number</label>
              <input
                type='tel'
                id='phone'
                name='phone'
                value={formData.phone}
                onChange={handleChange}
                disabled={!isEditing}
                placeholder='Optional'
              />
            </div>

            <div className='form-group'>
              <label htmlFor='bio'>Bio</label>
              <textarea
                id='bio'
                name='bio'
                value={formData.bio}
                onChange={handleChange}
                disabled={!isEditing}
                rows='4'
                placeholder='Tell us about yourself...'
              />
            </div>

            {isEditing && (
              <div className='form-actions'>
                <button
                  type='submit'
                  disabled={loading}
                  className='save-button'
                >
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
                <button
                  type='button'
                  onClick={() => {
                    setIsEditing(false);
                    setError('');
                    setSuccess('');
                  }}
                  className='cancel-button'
                >
                  Cancel
                </button>
              </div>
            )}
          </form>
        </div>
      )}

      {activeTab === 'security' && (
        <div className='profile-section'>
          <h2>Change Password</h2>

          <form onSubmit={handlePasswordChange}>
            <div className='form-group'>
              <label htmlFor='currentPassword'>Current Password</label>
              <input
                type='password'
                id='currentPassword'
                name='currentPassword'
                value={formData.currentPassword}
                onChange={handleChange}
                required
              />
            </div>

            <div className='form-group'>
              <label htmlFor='newPassword'>New Password</label>
              <input
                type='password'
                id='newPassword'
                name='newPassword'
                value={formData.newPassword}
                onChange={handleChange}
                required
              />
            </div>

            <div className='form-group'>
              <label htmlFor='confirmNewPassword'>Confirm New Password</label>
              <input
                type='password'
                id='confirmNewPassword'
                name='confirmNewPassword'
                value={formData.confirmNewPassword}
                onChange={handleChange}
                required
              />
            </div>

            <button type='submit' disabled={loading} className='auth-button'>
              {loading ? 'Changing Password...' : 'Change Password'}
            </button>
          </form>
        </div>
      )}

      {activeTab === 'account' && (
        <div className='profile-section'>
          <h2>Account Information</h2>

          <div className='account-info'>
            <div className='info-item'>
              <label>Account Type:</label>
              <span>{user.isHost ? 'Host' : 'Guest'}</span>
            </div>

            <div className='info-item'>
              <label>Email Status:</label>
              <span
                className={user.isEmailConfirmed ? 'confirmed' : 'unconfirmed'}
              >
                {user.isEmailConfirmed ? 'Confirmed' : 'Not Confirmed'}
              </span>
            </div>

            <div className='info-item'>
              <label>Member Since:</label>
              <span>{new Date(user.createdAt).toLocaleDateString()}</span>
            </div>
          </div>

          {!user.isEmailConfirmed && (
            <div className='email-confirmation'>
              <p>Please confirm your email to access all features.</p>
              <button className='resend-button'>
                Resend Confirmation Email
              </button>
            </div>
          )}

          <div className='danger-zone'>
            <h3>Danger Zone</h3>
            <p>
              Once you delete your account, there is no going back. Please be
              certain.
            </p>
            <button
              className='delete-account-button'
              onClick={handleDeleteAccount}
            >
              Delete Account
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileManagement;
