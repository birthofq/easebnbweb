import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const ProfileManagement = ({ defaultEditMode = false }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('profile');
  const [isEditing, setIsEditing] = useState(defaultEditMode);
  const [loading, setLoading] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');

  // Separate state for password form
  const [passwordData, setPasswordData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmNewPassword: '',
  });

  // Separate state for profile form
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    bio: '',
  });

  // Password strength indicator
  const [passwordStrength, setPasswordStrength] = useState({
    score: 0,
    message: '',
    color: '#dc3545',
  });

  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phone: user.phone || '',
        bio: user.bio || '',
      });
    }
  }, [user]);

  // Password strength checker
  const checkPasswordStrength = (password) => {
    let score = 0;
    let message = '';
    let color = '#dc3545';

    if (password.length === 0) {
      return { score: 0, message: '', color: '#dc3545' };
    }

    // Length check
    if (password.length >= 8) score += 1;
    else
      return {
        score: 0,
        message: 'At least 8 characters required',
        color: '#dc3545',
      };

    // Uppercase check
    if (/[A-Z]/.test(password)) score += 1;

    // Lowercase check
    if (/[a-z]/.test(password)) score += 1;

    // Number check
    if (/\d/.test(password)) score += 1;

    // Special character check
    if (/[@$!%*?&]/.test(password)) score += 1;

    switch (score) {
      case 1:
      case 2:
        message = 'Weak password';
        color = '#dc3545';
        break;
      case 3:
        message = 'Fair password';
        color = '#ffc107';
        break;
      case 4:
        message = 'Good password';
        color = '#fd7e14';
        break;
      case 5:
        message = 'Strong password';
        color = '#28a745';
        break;
      default:
        message = 'Very weak password';
        color = '#dc3545';
    }

    return { score, message, color };
  };

  const handleProfileChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handlePasswordChange = (e) => {
    const { name, value } = e.target;
    setPasswordData({
      ...passwordData,
      [name]: value,
    });

    // Check password strength for new password
    if (name === 'newPassword') {
      setPasswordStrength(checkPasswordStrength(value));
    }

    // Clear errors when user starts typing
    if (passwordError) setPasswordError('');
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const response = await axios.put('/api/users/profile', {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        bio: formData.bio,
      });

      setSuccess('Profile updated successfully!');
      setIsEditing(false);

      // Update user context if needed
      // You might want to call a context method to refresh user data
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordLoading(true);
    setPasswordError('');
    setPasswordSuccess('');

    // Client-side validation
    if (passwordData.newPassword !== passwordData.confirmNewPassword) {
      setPasswordError('New passwords do not match');
      setPasswordLoading(false);
      return;
    }

    if (passwordStrength.score < 4) {
      setPasswordError('Please choose a stronger password');
      setPasswordLoading(false);
      return;
    }

    if (passwordData.currentPassword === passwordData.newPassword) {
      setPasswordError('New password must be different from current password');
      setPasswordLoading(false);
      return;
    }

    try {
      const response = await axios.put('/api/auth/change-password', {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
        confirmPassword: passwordData.confirmNewPassword,
      });

      setPasswordSuccess(
        'Password changed successfully! Please log in with your new password.'
      );

      // Clear the password form
      setPasswordData({
        currentPassword: '',
        newPassword: '',
        confirmNewPassword: '',
      });

      setPasswordStrength({ score: 0, message: '', color: '#dc3545' });

      // Optional: Auto-logout user after password change for security
      setTimeout(() => {
        logout();
        navigate('/login', {
          state: {
            message:
              'Password changed successfully. Please log in with your new password.',
          },
        });
      }, 3000);
    } catch (error) {
      setPasswordError(
        error.response?.data?.message || 'Failed to change password'
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    // Enhanced confirmation dialog
    const confirmMessage = user.isHost
      ? 'WARNING: You are about to delete your host account. This will:\n\n• Delete all your bookings as a guest\n• Handle your listed properties (properties with active bookings cannot be deleted)\n• Remove all your reviews\n• Permanently delete your account data\n\nThis action CANNOT be undone!\n\nType "DELETE MY ACCOUNT" to confirm:'
      : 'WARNING: You are about to permanently delete your account. This will:\n\n• Delete all your bookings\n• Remove all your reviews\n• Permanently delete your account data\n\nThis action CANNOT be undone!\n\nType "DELETE MY ACCOUNT" to confirm:';

    const userConfirmation = prompt(confirmMessage);

    if (userConfirmation !== 'DELETE MY ACCOUNT') {
      return;
    }

    const finalConfirm = window.confirm(
      'This is your final confirmation. Are you absolutely sure you want to delete your account?'
    );

    if (!finalConfirm) {
      return;
    }

    setDeleteLoading(true);
    setError('');

    try {
      const response = await axios.delete('/api/auth/account');

      alert(
        `Account deleted successfully. ${
          response.data.deletedData
            ? `Deleted ${response.data.deletedData.guestBookings} bookings and handled ${response.data.deletedData.propertiesHandled} properties.`
            : ''
        }`
      );

      logout();
      navigate('/');
    } catch (error) {
      setDeleteLoading(false);
      if (error.response?.status === 400) {
        setError(error.response.data.message);
        setActiveTab('account');
      } else {
        setError(
          error.response?.data?.message ||
            'Failed to delete account. Please try again.'
        );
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

      {/* Profile Tab Errors */}
      {activeTab === 'profile' && error && (
        <div className='error-message'>{error}</div>
      )}
      {activeTab === 'profile' && success && (
        <div className='success-message'>{success}</div>
      )}

      {/* Security Tab Errors */}
      {activeTab === 'security' && passwordError && (
        <div className='error-message'>{passwordError}</div>
      )}
      {activeTab === 'security' && passwordSuccess && (
        <div className='success-message'>{passwordSuccess}</div>
      )}

      {/* Account Tab Errors */}
      {activeTab === 'account' && error && (
        <div className='error-message'>{error}</div>
      )}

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
                  onChange={handleProfileChange}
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
                  onChange={handleProfileChange}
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
                onChange={handleProfileChange}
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
                onChange={handleProfileChange}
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
                onChange={handleProfileChange}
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
          <p className='section-description'>
            Choose a strong password to keep your account secure. Your password
            should be at least 8 characters long and include uppercase letters,
            lowercase letters, numbers, and special characters.
          </p>

          <form onSubmit={handlePasswordSubmit} className='password-form'>
            <div className='form-group'>
              <label htmlFor='currentPassword'>Current Password</label>
              <input
                type='password'
                id='currentPassword'
                name='currentPassword'
                value={passwordData.currentPassword}
                onChange={handlePasswordChange}
                required
                placeholder='Enter your current password'
              />
            </div>

            <div className='form-group'>
              <label htmlFor='newPassword'>New Password</label>
              <input
                type='password'
                id='newPassword'
                name='newPassword'
                value={passwordData.newPassword}
                onChange={handlePasswordChange}
                required
                placeholder='Enter your new password'
              />
              {passwordData.newPassword && (
                <div className='password-strength'>
                  <div className='strength-bar'>
                    <div
                      className='strength-fill'
                      style={{
                        width: `${(passwordStrength.score / 5) * 100}%`,
                        backgroundColor: passwordStrength.color,
                      }}
                    ></div>
                  </div>
                  <span
                    className='strength-text'
                    style={{ color: passwordStrength.color }}
                  >
                    {passwordStrength.message}
                  </span>
                </div>
              )}
              <div className='password-requirements'>
                <small>Password must contain:</small>
                <ul>
                  <li
                    className={
                      passwordData.newPassword.length >= 8 ? 'valid' : ''
                    }
                  >
                    At least 8 characters
                  </li>
                  <li
                    className={
                      /[A-Z]/.test(passwordData.newPassword) ? 'valid' : ''
                    }
                  >
                    One uppercase letter
                  </li>
                  <li
                    className={
                      /[a-z]/.test(passwordData.newPassword) ? 'valid' : ''
                    }
                  >
                    One lowercase letter
                  </li>
                  <li
                    className={
                      /\d/.test(passwordData.newPassword) ? 'valid' : ''
                    }
                  >
                    One number
                  </li>
                  <li
                    className={
                      /[@$!%*?&]/.test(passwordData.newPassword) ? 'valid' : ''
                    }
                  >
                    One special character (@$!%*?&)
                  </li>
                </ul>
              </div>
            </div>

            <div className='form-group'>
              <label htmlFor='confirmNewPassword'>Confirm New Password</label>
              <input
                type='password'
                id='confirmNewPassword'
                name='confirmNewPassword'
                value={passwordData.confirmNewPassword}
                onChange={handlePasswordChange}
                required
                placeholder='Confirm your new password'
              />
              {passwordData.confirmNewPassword &&
                passwordData.newPassword !==
                  passwordData.confirmNewPassword && (
                  <span className='password-mismatch'>
                    Passwords do not match
                  </span>
                )}
              {passwordData.confirmNewPassword &&
                passwordData.newPassword === passwordData.confirmNewPassword &&
                passwordData.newPassword && (
                  <span className='password-match'>Passwords match ✓</span>
                )}
            </div>

            <button
              type='submit'
              disabled={passwordLoading || passwordStrength.score < 4}
              className='change-password-button'
            >
              {passwordLoading ? 'Changing Password...' : 'Change Password'}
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
            <div className='danger-zone-content'>
              <div className='warning-info'>
                <p>
                  <strong>Account Deletion Warning:</strong>
                </p>
                <ul>
                  <li>
                    This action will permanently delete your account and all
                    associated data
                  </li>
                  <li>All your bookings will be deleted</li>
                  {user.isHost && (
                    <>
                      <li>
                        Your listed properties will be removed (properties with
                        active bookings cannot be deleted)
                      </li>
                      <li>
                        If you have active bookings for your properties,
                        deletion will be prevented
                      </li>
                    </>
                  )}
                  <li>All reviews you've written will be removed</li>
                  <li>This action cannot be undone</li>
                </ul>
              </div>

              <button
                className='delete-account-button'
                onClick={handleDeleteAccount}
                disabled={deleteLoading}
              >
                {deleteLoading ? 'Deleting Account...' : 'Delete Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ProfileManagement;
