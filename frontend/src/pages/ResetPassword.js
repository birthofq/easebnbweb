import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const ResetPassword = () => {
  const { token } = useParams();

  console.log('ResetPassword token:', token);

  const [isResetForm, setIsResetForm] = useState(!!token);
  const [isResetComplete, setIsResetComplete] = useState(false);
  const [formData, setFormData] = useState({
    email: '',
    // email: email || '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  // Redirect if already logged in
  useEffect(() => {
    if (user) {
      navigate('/');
    }
  }, [user, navigate]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    // Clear errors when user starts typing
    if (error) setError('');
  };

  // Handle password reset request
  const handleResetRequest = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    if (!formData.email) {
      setError('Email is required');
      setLoading(false);
      return;
    }

    try {
      const response = await axios.post('/api/auth/forgot-password', {
        email: formData.email,
      });

      setSuccess(
        'Password reset instructions have been sent to your email address. Please check your inbox and follow the link to reset your password.'
      );
      setFormData({ ...formData, email: '' });
    } catch (error) {
      setError(
        error.response?.data?.message ||
          'Failed to send reset email. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Handle actual password reset with token
  const handlePasswordReset = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    // Validation
    if (!formData.password || !formData.confirmPassword) {
      setError('Please fill in all fields');
      setLoading(false);
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long');
      setLoading(false);
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    try {
      const response = await axios.post(`/api/auth/reset-password/${token}`, {
        newPassword: formData.password,
      });

      setIsResetComplete(true);
      setSuccess(
        'Password has been reset successfully! You can now login with your new password.'
      );

      // Clear form
      setFormData({
        email: '',
        password: '',
        confirmPassword: '',
      });

      // Redirect to login after 3 seconds
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    } catch (error) {
      setError(
        error.response?.data?.message ||
          'Failed to reset password. The reset link may have expired. Please request a new one.'
      );
    } finally {
      setLoading(false);
    }
  };

  // Verify token on component mount if present
  useEffect(() => {
    let mounted = true;

    if (token && !isResetComplete) {
      // Try to verify the token
      const verifyToken = async () => {
        try {
          const response = await axios.get(
            `/api/auth/verify-reset-token/${token}`
          );
          if (mounted) {
            if (response.data.email) {
              setFormData((prev) => ({ ...prev, email: response.data.email }));
            } else {
              setError('Invalid reset token');
              setIsResetForm(false);
            }
          }
        } catch (error) {
          setError(
            'Invalid or expired reset link. Please request a new password reset.'
          );
          setIsResetForm(false);
        }
      };
      verifyToken();
    }

    return () => {
      mounted = false;
    };
  }, [token, formData.email]);

  return (
    <div className='auth-container'>
      <div className='auth-form'>
        {!isResetForm ? (
          // Password Reset Request Form
          <>
            <h2>Reset Your Password</h2>
            <p className='auth-description'>
              Enter your email address and we'll send you a link to reset your
              password.
            </p>

            {error && <div className='error-message'>{error}</div>}
            {success && <div className='success-message'>{success}</div>}

            <form onSubmit={handleResetRequest}>
              <div className='form-group'>
                <label htmlFor='email'>Email Address</label>
                <input
                  type='email'
                  id='email'
                  name='email'
                  value={formData.email}
                  onChange={handleChange}
                  placeholder='Enter your email address'
                  required
                />
              </div>

              <button type='submit' disabled={loading} className='auth-button'>
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>
            </form>

            <div className='auth-links'>
              <p className='auth-switch'>
                Remember your password? <Link to='/login'>Login here</Link>
              </p>
              <p className='auth-switch'>
                Don't have an account? <Link to='/register'>Register here</Link>
              </p>
            </div>
          </>
        ) : (
          // New Password Form
          <>
            <h2>Set New Password</h2>
            <p className='auth-description'>Enter your new password below.</p>

            {error && <div className='error-message'>{error}</div>}
            {success && (
              <div className='success-message'>
                {success}
                <br />
                <small>Redirecting to login page...</small>
              </div>
            )}

            <form onSubmit={handlePasswordReset}>
              <div className='form-group'>
                <label htmlFor='email'>Email Address</label>
                <input
                  type='email'
                  id='email'
                  name='email'
                  value={formData.email}
                  onChange={handleChange}
                  disabled
                  className='disabled-input'
                />
              </div>

              <div className='form-group'>
                <label htmlFor='password'>New Password</label>
                <input
                  type='password'
                  id='password'
                  name='password'
                  value={formData.password}
                  onChange={handleChange}
                  placeholder='Enter new password'
                  minLength='6'
                  required
                />
                <small className='form-hint'>
                  Password must be at least 6 characters long
                </small>
              </div>

              <div className='form-group'>
                <label htmlFor='confirmPassword'>Confirm New Password</label>
                <input
                  type='password'
                  id='confirmPassword'
                  name='confirmPassword'
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder='Confirm new password'
                  minLength='6'
                  required
                />
              </div>

              <button
                type='submit'
                disabled={loading || success}
                className='auth-button'
              >
                {loading ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>

            <div className='auth-links'>
              <p className='auth-switch'>
                <Link to='/login'>Back to Login</Link>
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ResetPassword;
