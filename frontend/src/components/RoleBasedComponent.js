import React from 'react';
import { useAuth } from '../context/AuthContext';
import {
  hasUserPermission,
  getUnauthorizedMessage,
} from '../utils/roleHelpers';

const RoleBasedComponent = ({
  children,
  action,
  resource = null,
  fallback = null,
  showUnauthorizedMessage = false,
  requireAll = false,
  className = '',
  ...props
}) => {
  const { user } = useAuth();

  // Handle multiple actions
  const actions = Array.isArray(action) ? action : [action];

  // Check permissions based on requireAll flag
  const hasPermission = requireAll
    ? actions.every((act) => hasUserPermission(user, act, resource))
    : actions.some((act) => hasUserPermission(user, act, resource));

  // If user doesn't have permission
  if (!hasPermission) {
    // Show unauthorized message if requested
    if (showUnauthorizedMessage) {
      const message = getUnauthorizedMessage(actions[0], user);
      return (
        <div className={`unauthorized-message ${className}`} {...props}>
          <p className='text-red-600 text-sm'>{message}</p>
        </div>
      );
    }

    // Return fallback component or null
    return fallback;
  }

  // User has permission, render children
  return (
    <div className={className} {...props}>
      {children}
    </div>
  );
};

// Higher-order component version for wrapping components
export const withRolePermission = (
  WrappedComponent,
  action,
  resource = null
) => {
  return function RolePermissionWrapper(props) {
    const { user } = useAuth();

    if (!hasUserPermission(user, action, resource)) {
      return null;
    }

    return <WrappedComponent {...props} />;
  };
};

// Hook version for conditional logic in components
export const usePermission = (action, resource = null) => {
  const { user } = useAuth();

  return {
    hasPermission: hasUserPermission(user, action, resource),
    user,
    errorMessage: hasUserPermission(user, action, resource)
      ? null
      : getUnauthorizedMessage(action, user),
  };
};

// Specialized components for common use cases
export const HostOnlyComponent = ({ children, fallback = null, ...props }) => (
  <RoleBasedComponent
    action='view_host_dashboard'
    fallback={fallback}
    {...props}
  >
    {children}
  </RoleBasedComponent>
);

export const AdminOnlyComponent = ({ children, fallback = null, ...props }) => (
  <RoleBasedComponent action='manage_users' fallback={fallback} {...props}>
    {children}
  </RoleBasedComponent>
);

export const EmailVerifiedComponent = ({
  children,
  fallback = null,
  showMessage = true,
  ...props
}) => {
  const { user } = useAuth();

  if (!user?.isEmailConfirmed) {
    if (showMessage) {
      return (
        <div className='email-verification-notice bg-yellow-50 border border-yellow-200 rounded-md p-4'>
          <p className='text-yellow-800 text-sm'>
            Please verify your email address to access this feature.
          </p>
        </div>
      );
    }
    return fallback;
  }

  return <div {...props}>{children}</div>;
};

export const ListingOwnerComponent = ({
  listing,
  children,
  fallback = null,
  ...props
}) => (
  <RoleBasedComponent
    action='edit_listing'
    resource={listing}
    fallback={fallback}
    {...props}
  >
    {children}
  </RoleBasedComponent>
);

export default RoleBasedComponent;
