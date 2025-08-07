import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const EmailVerification = () => {
  const [verificationStatus, setVerificationStatus] = useState('pending'); // pending, success, error
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);
  const [searchParams] = useSearchParams();
  const { user, verifyEmail, resendVerificationEmail } = useAuth();
  const navigate = useNavigate();

  // Get token from URL params
  const token = searchParams.get('token');
  const email = searchParams.get('email');

  useEffect(() => {
    // If user is already verified, redirect to home
    if (user && user.isEmailConfirmed) {
      navigate('/');
      return;
    }

    // If we have a token in the URL, automatically verify
    if (token) {
      handleVerification(token);
    }
  }, [token, user, navigate]);

  const handleVerification = async (verificationToken) => {
    setLoading(true);
    setError('');

    try {
      const result = await verifyEmail(verificationToken);

      if (result.success) {
        setVerificationStatus('success');
        // Redirect to home after 3 seconds
        setTimeout(() => {
          navigate('/');
        }, 3000);
      } else {
        setVerificationStatus('error');
        setError(result.error || 'Email verification failed');
      }
    } catch (err) {
      setVerificationStatus('error');
      setError('An unexpected error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleResendVerification = async () => {
    if (!user?.email) {
      setError('No email address found. Please log in again.');
      return;
    }

    setResendLoading(true);
    setError('');
    setResendSuccess(false);

    try {
      const result = await resendVerificationEmail(user.email);

      if (result.success) {
        setResendSuccess(true);
        setTimeout(() => setResendSuccess(false), 5000);
      } else {
        setError(result.error || 'Failed to resend verification email');
      }
    } catch (err) {
      setError('An unexpected error occurred');
    } finally {
      setResendLoading(false);
    }
  };

  // If no user and no token, show login prompt
  if (!user && !token) {
    return (
      <div className='auth-container'>
        <div className='auth-form'>
          <h2>Email Verification Required</h2>
          <p className='auth-message'>
            Please log in to verify your email address.
          </p>
          <Link to='/login' className='auth-button'>
            Go to Login
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className='auth-container'>
      <div className='auth-form'>
        {verificationStatus === 'pending' && !token && (
          <>
            <h2>Verify Your Email</h2>
            <div className='verification-content'>
              <div className='verification-icon'>
                <svg
                  width='64'
                  height='64'
                  viewBox='0 0 24 24'
                  fill='none'
                  stroke='currentColor'
                  strokeWidth='2'
                >
                  <path d='M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z' />
                  <polyline points='22,6 12,13 2,6' />
                </svg>
              </div>

              <p className='verification-message'>
                We've sent a verification link to <strong>{user?.email}</strong>
              </p>

              <p className='verification-instructions'>
                Please check your email and click the verification link to
                activate your account.
              </p>

              {error && <div className='error-message'>{error}</div>}
              {resendSuccess && (
                <div className='success-message'>
                  Verification email sent successfully!
                </div>
              )}

              <div className='verification-actions'>
                <button
                  onClick={handleResendVerification}
                  disabled={resendLoading}
                  className='auth-button secondary'
                >
                  {resendLoading ? 'Sending...' : 'Resend Verification Email'}
                </button>
              </div>

              <div className='auth-links'>
                <Link to='/'>Back to Home</Link>
                <span className='separator'>•</span>
                <Link to='/login'>Switch Account</Link>
              </div>
            </div>
          </>
        )}

        {verificationStatus === 'pending' && token && loading && (
          <>
            <h2>Verifying Your Email</h2>
            <div className='verification-content'>
              <div className='loading-spinner'>
                <div className='spinner'></div>
              </div>
              <p className='verification-message'>
                Please wait while we verify your email address...
              </p>
            </div>
          </>
        )}

        {verificationStatus === 'success' && (
          <>
            <h2>Email Verified Successfully!</h2>
            <div className='verification-content'>
              <div className='verification-icon success'>
                <svg
                  width='64'
                  height='64'
                  viewBox='0 0 24 24'
                  fill='none'
                  stroke='currentColor'
                  strokeWidth='2'
                >
                  <path d='M22 11.08V12a10 10 0 1 1-5.93-9.14' />
                  <polyline points='22,4 12,14.01 9,11.01' />
                </svg>
              </div>

              <p className='verification-message success'>
                Your email address has been verified successfully!
              </p>

              <p className='verification-instructions'>
                You now have full access to all Khomphy features. You'll be
                redirected to the homepage shortly.
              </p>

              <div className='verification-actions'>
                <Link to='/' className='auth-button'>
                  Continue to Khomphy
                </Link>
              </div>
            </div>
          </>
        )}

        {verificationStatus === 'error' && (
          <>
            <h2>Verification Failed</h2>
            <div className='verification-content'>
              <div className='verification-icon error'>
                <svg
                  width='64'
                  height='64'
                  viewBox='0 0 24 24'
                  fill='none'
                  stroke='currentColor'
                  strokeWidth='2'
                >
                  <circle cx='12' cy='12' r='10' />
                  <line x1='15' y1='9' x2='9' y2='15' />
                  <line x1='9' y1='9' x2='15' y2='15' />
                </svg>
              </div>

              {error && <div className='error-message'>{error}</div>}

              <p className='verification-instructions'>
                The verification link may have expired or is invalid. Please try
                requesting a new verification email.
              </p>

              <div className='verification-actions'>
                {user && (
                  <button
                    onClick={handleResendVerification}
                    disabled={resendLoading}
                    className='auth-button'
                  >
                    {resendLoading
                      ? 'Sending...'
                      : 'Send New Verification Email'}
                  </button>
                )}
              </div>

              <div className='auth-links'>
                <Link to='/'>Back to Home</Link>
                {!user && (
                  <>
                    <span className='separator'>•</span>
                    <Link to='/login'>Login</Link>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default EmailVerification;
