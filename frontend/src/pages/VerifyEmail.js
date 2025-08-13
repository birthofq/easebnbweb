import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';

const VerifyEmail = () => {
  const { user, resendVerificationEmail } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const navigate = useNavigate();

  const handleResend = async () => {
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const result = await resendVerificationEmail(user.email);
      if (result.success) {
        setSuccess('Verification email sent! Please check your inbox.');
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Failed to resend verification email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='auth-container'>
      <div className='auth-form'>
        <h2>Email Verification Required</h2>

        <div className='auth-description'>
          To access all features, please verify your email address. We sent a
          verification link to:
          <div className='user-email'>{user?.email}</div>
        </div>

        {error && <div className='error-message'>{error}</div>}
        {success && <div className='success-message'>{success}</div>}

        <button
          onClick={handleResend}
          disabled={loading}
          className='auth-button'
        >
          {loading ? 'Sending...' : 'Resend Verification Email'}
        </button>

        <div className='auth-links'>
          <p className='auth-switch'>
            <Link to='/'>Return to Home</Link>
            <span className='separator'> | </span>
            <Link to='/login'>Login with different account</Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default VerifyEmail;
