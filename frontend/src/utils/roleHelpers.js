/**
 * Role-based access control utilities
 * These functions work in conjunction with AuthContext to provide
 * consistent authorization checks throughout the application
 */

// Property/Listing Access Controls
export const canUserEditListing = (user, listing) => {
  if (!user || !listing) return false;

  return (
    user.id === listing.host ||
    user.id === listing.hostId ||
    user.id === listing.owner ||
    user.role === 'admin'
  );
};

export const canUserDeleteListing = (user, listing) => {
  if (!user || !listing) return false;

  // Only property owners and admins can delete listings
  return (
    user.id === listing.host ||
    user.id === listing.hostId ||
    user.id === listing.owner ||
    user.role === 'admin'
  );
};

export const canUserViewRevenue = (user, listing) => {
  if (!user || !listing) return false;

  // Only property owners and admins can view revenue
  return (
    user.id === listing.host ||
    user.id === listing.hostId ||
    user.id === listing.owner ||
    user.role === 'admin'
  );
};

export const canUserBookListing = (user, listing) => {
  if (!user || !listing) return false;

  // Users cannot book their own listings
  const isOwnListing =
    user.id === listing.host ||
    user.id === listing.hostId ||
    user.id === listing.owner;

  return !isOwnListing;
};

// User Role Checks
export const isUserHost = (user) => {
  if (!user) return false;
  return user.isHost === true || user.role === 'host';
};

export const isUserGuest = (user) => {
  if (!user) return false;
  return (
    user.role === 'user' ||
    (!user.isHost && user.role !== 'admin' && user.role !== 'host')
  );
};

export const isUserAdmin = (user) => {
  if (!user) return false;
  return user.role === 'admin';
};

export const isUserOwnerOfListing = (user, listing) => {
  if (!user || !listing) return false;

  return (
    user.id === listing.host ||
    user.id === listing.hostId ||
    user.id === listing.owner
  );
};

// Email Verification Checks
export const isUserEmailConfirmed = (user) => {
  if (!user) return false;
  return user.isEmailConfirmed === true;
};

export const doesActionRequireEmailConfirmation = (action) => {
  const restrictedActions = [
    'create_listing',
    'book_listing',
    'become_host',
    'update_bank_details',
    'withdraw_earnings',
  ];

  return restrictedActions.includes(action);
};

// Comprehensive Permission Checker
export const hasUserPermission = (user, action, resource = null) => {
  if (!user) return false;

  // Check email confirmation for restricted actions
  if (
    doesActionRequireEmailConfirmation(action) &&
    !isUserEmailConfirmed(user)
  ) {
    return false;
  }

  switch (action) {
    // Listing Management
    case 'edit_listing':
      return canUserEditListing(user, resource);

    case 'delete_listing':
      return canUserDeleteListing(user, resource);

    case 'view_listing_revenue':
      return canUserViewRevenue(user, resource);

    case 'book_listing':
      return canUserBookListing(user, resource);

    // Host Actions
    case 'create_listing':
      return isUserHost(user) && isUserEmailConfirmed(user);

    case 'become_host':
      return !isUserHost(user) && isUserEmailConfirmed(user);

    case 'view_host_dashboard':
      return isUserHost(user);

    case 'manage_bookings':
      return isUserHost(user);

    case 'view_bank_details':
      return isUserHost(user);

    case 'update_bank_details':
      return isUserHost(user) && isUserEmailConfirmed(user);

    case 'withdraw_earnings':
      return isUserHost(user) && isUserEmailConfirmed(user);

    // Guest Actions
    case 'make_booking':
      return isUserEmailConfirmed(user);

    case 'leave_review':
      return isUserEmailConfirmed(user);

    case 'view_booking_history':
      return true; // Any authenticated user can view their booking history

    // Admin Actions
    case 'view_all_listings':
      return isUserAdmin(user);

    case 'moderate_reviews':
      return isUserAdmin(user);

    case 'manage_users':
      return isUserAdmin(user);

    case 'view_platform_analytics':
      return isUserAdmin(user);

    // Profile Actions
    case 'edit_profile':
      return true; // Any authenticated user can edit their profile

    case 'delete_account':
      return true; // Any authenticated user can delete their account

    default:
      return false;
  }
};

// UI Helper Functions
export const getVisibleActions = (user, listing = null) => {
  const actions = {
    // Listing actions
    canEdit: hasUserPermission(user, 'edit_listing', listing),
    canDelete: hasUserPermission(user, 'delete_listing', listing),
    canViewRevenue: hasUserPermission(user, 'view_listing_revenue', listing),
    canBook: hasUserPermission(user, 'book_listing', listing),

    // General actions
    canCreateListing: hasUserPermission(user, 'create_listing'),
    canBecomeHost: hasUserPermission(user, 'become_host'),
    canViewHostDashboard: hasUserPermission(user, 'view_host_dashboard'),
    canManageBookings: hasUserPermission(user, 'manage_bookings'),

    // Profile actions
    canEditProfile: hasUserPermission(user, 'edit_profile'),
    canDeleteAccount: hasUserPermission(user, 'delete_account'),
  };

  return actions;
};

// Navigation Helper
export const getAuthorizedRoutes = (user) => {
  const routes = {
    // Basic routes available to all authenticated users
    profile: true,
    bookings: true,

    // Host-specific routes
    hostDashboard: isUserHost(user),
    createListing: hasUserPermission(user, 'create_listing'),
    manageBankDetails: hasUserPermission(user, 'view_bank_details'),

    // Admin routes
    adminPanel: isUserAdmin(user),
    userManagement: hasUserPermission(user, 'manage_users'),
    platformAnalytics: hasUserPermission(user, 'view_platform_analytics'),
  };

  return routes;
};

// Error Messages for Unauthorized Actions
export const getUnauthorizedMessage = (action, user) => {
  if (!user) {
    return 'Please log in to perform this action.';
  }

  if (
    doesActionRequireEmailConfirmation(action) &&
    !isUserEmailConfirmed(user)
  ) {
    return 'Please confirm your email address to perform this action.';
  }

  switch (action) {
    case 'create_listing':
      return 'Only verified hosts can create listings.';

    case 'become_host':
      return 'Please confirm your email address to become a host.';

    case 'book_listing':
      return 'You cannot book your own listing.';

    case 'edit_listing':
    case 'delete_listing':
      return 'Only the property owner can perform this action.';

    case 'view_listing_revenue':
      return 'Only the property owner can view revenue information.';

    default:
      return 'You are not authorized to perform this action.';
  }
};
