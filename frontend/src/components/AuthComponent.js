import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Protected Route Component
export const ProtectedRoute = ({
  children,
  requireAuth = true,
  redirectTo = '/login',
}) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <div className='loading-spinner'>Loading...</div>;
  }

  if (requireAuth && !user) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  if (!requireAuth && user) {
    return <Navigate to='/' replace />;
  }

  return children;
};

// Host-only Protected Route
export const HostRoute = ({ children, fallback = null }) => {
  const { user, loading, isHost } = useAuth();

  if (loading) {
    return <div className='loading-spinner'>Loading...</div>;
  }

  if (!user) {
    return <Navigate to='/login' replace />;
  }

  if (!isHost()) {
    return fallback || <Navigate to='/become-host' replace />;
  }

  return children;
};

// Admin-only Protected Route
export const AdminRoute = ({ children, fallback = null }) => {
  const { user, loading, isAdmin } = useAuth();

  if (loading) {
    return <div className='loading-spinner'>Loading...</div>;
  }

  if (!user) {
    return <Navigate to='/login' replace />;
  }

  if (!isAdmin()) {
    return fallback || <Navigate to='/' replace />;
  }

  return children;
};

// Email Confirmation Required Component
export const EmailConfirmationGuard = ({
  children,
  action,
  fallback = null,
}) => {
  const { requiresEmailConfirmation } = useAuth();

  if (requiresEmailConfirmation(action)) {
    return (
      fallback || (
        <div className='email-confirmation-required'>
          <h3>Email Confirmation Required</h3>
          <p>Please confirm your email address to continue.</p>
        </div>
      )
    );
  }

  return children;
};

// Conditional Auth Rendering
export const AuthGuard = ({
  children,
  fallback = null,
  requireAuth = true,
  requireHost = false,
  requireAdmin = false,
  requireEmailConfirmed = false,
}) => {
  const { user, isHost, isAdmin, isEmailConfirmed } = useAuth();

  // Check authentication requirement
  if (requireAuth && !user) {
    return fallback;
  }

  // Check host requirement
  if (requireHost && !isHost()) {
    return fallback;
  }

  // Check admin requirement
  if (requireAdmin && !isAdmin()) {
    return fallback;
  }

  // Check email confirmation requirement
  if (requireEmailConfirmed && !isEmailConfirmed()) {
    return fallback;
  }

  return children;
};

// User Profile Display Component
export const UserProfile = ({
  showRole = true,
  showEmail = false,
  className = '',
}) => {
  const { user, isHost, isAdmin, isEmailConfirmed } = useAuth();

  if (!user) {
    return null;
  }

  return (
    <div className={`user-profile ${className}`}>
      <div className='user-info'>
        <span className='user-name'>
          {user.firstName} {user.lastName}
        </span>
        {showEmail && (
          <span className='user-email'>
            {user.email}
            {!isEmailConfirmed() && (
              <span className='email-unconfirmed'> (Unconfirmed)</span>
            )}
          </span>
        )}
        {showRole && (
          <span className='user-role'>
            {isAdmin() ? 'Admin' : isHost() ? 'Host' : 'Guest'}
          </span>
        )}
      </div>
    </div>
  );
};

// Permission-based Button Component
export const PermissionButton = ({
  action,
  resource,
  children,
  fallback = null,
  disabled = false,
  className = '',
  ...props
}) => {
  const { hasPermission } = useAuth();

  if (!hasPermission(action, resource)) {
    return fallback;
  }

  return (
    <button className={className} disabled={disabled} {...props}>
      {children}
    </button>
  );
};

// Listing Owner Actions Component
export const ListingOwnerActions = ({ listing, children, fallback = null }) => {
  const { isOwner } = useAuth();

  if (!isOwner(listing)) {
    return fallback;
  }

  return children;
};

// Authentication Status Indicator
export const AuthStatus = () => {
  const { user, loading, isHost, isAdmin, isEmailConfirmed } = useAuth();

  if (loading) {
    return <div className='auth-status loading'>Authenticating...</div>;
  }

  if (!user) {
    return <div className='auth-status unauthenticated'>Not logged in</div>;
  }

  return (
    <div className='auth-status authenticated'>
      <span>Logged in as {user.firstName}</span>
      {!isEmailConfirmed() && (
        <span className='warning'> - Email not confirmed</span>
      )}
    </div>
  );
};

// Login/Logout Button Component
export const AuthButton = ({
  loginText = 'Login',
  logoutText = 'Logout',
  onLogin = () => {},
  onLogout = () => {},
  className = '',
}) => {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    onLogout();
  };

  if (user) {
    return (
      <button
        className={`auth-button logout ${className}`}
        onClick={handleLogout}
      >
        {logoutText}
      </button>
    );
  }

  return (
    <button className={`auth-button login ${className}`} onClick={onLogin}>
      {loginText}
    </button>
  );
};

// Role Badge Component
export const RoleBadge = ({ className = '' }) => {
  const { user, isHost, isAdmin } = useAuth();

  if (!user) {
    return null;
  }

  const roleClass = isAdmin() ? 'admin' : isHost() ? 'host' : 'guest';
  const roleText = isAdmin() ? 'Admin' : isHost() ? 'Host' : 'Guest';

  return (
    <span className={`role-badge ${roleClass} ${className}`}>{roleText}</span>
  );
};

// Email Confirmation Banner
export const EmailConfirmationBanner = ({
  message = 'Please confirm your email address to access all features.',
  className = '',
}) => {
  const { user, isEmailConfirmed } = useAuth();

  if (!user || isEmailConfirmed()) {
    return null;
  }

  return (
    <div className={`email-confirmation-banner ${className}`}>
      <p>{message}</p>
    </div>
  );
};

// Loading Wrapper for Auth Operations
export const AuthLoader = ({ children, fallback = <div>Loading...</div> }) => {
  const { loading } = useAuth();

  if (loading) {
    return fallback;
  }

  return children;
};
