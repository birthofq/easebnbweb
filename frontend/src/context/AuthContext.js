import { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const useAuth = () => {
  return useContext(AuthContext);
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      // Verify token and get user info
      fetchUser();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUser = async () => {
    try {
      const response = await axios.get('/api/auth/me');
      setUser(response.data);
    } catch (error) {
      localStorage.removeItem('token');
      delete axios.defaults.headers.common['Authorization'];
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      const response = await axios.post('/api/auth/login', { email, password });
      const { token, user } = response.data;

      localStorage.setItem('token', token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setUser(user);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Login failed',
      };
    }
  };

  const register = async (userData) => {
    try {
      const response = await axios.post('/api/auth/register', userData);
      const { token, user } = response.data;

      localStorage.setItem('token', token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setUser(user);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Registration failed',
      };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
  };

  // Password reset request
  const requestPasswordReset = async (email) => {
    try {
      const response = await axios.post('/api/auth/forgot-password', { email });
      return {
        success: true,
        message:
          response.data.message || 'Password reset email sent successfully',
      };
    } catch (error) {
      return {
        success: false,
        error:
          error.response?.data?.message ||
          'Failed to send password reset email',
      };
    }
  };

  // Reset password with token
  const resetPassword = async (token, email, password) => {
    try {
      const response = await axios.post('/api/auth/reset-password', {
        token,
        email,
        password,
      });
      return {
        success: true,
        message: response.data.message || 'Password reset successfully',
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to reset password',
      };
    }
  };

  // Verify reset token
  const verifyResetToken = async (token) => {
    try {
      const response = await axios.post('/api/auth/verify-reset-token', {
        token,
      });
      return {
        success: true,
        email: response.data.email,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Invalid or expired token',
      };
    }
  };

  // Email verification methods
  const verifyEmail = async (token) => {
    try {
      const response = await axios.get(
        `/api/auth/confirm-email/${token}`
        // `/api/auth/confirm-email?token=${token}`
      );
      // const response = await axios.post('/api/auth/verify-email', { token });

      // Update user state with verified email status
      if (response.data.user) {
        setUser(response.data.user);
      } else {
        // If no user data returned, refresh user data
        await fetchUser();
      }

      return {
        success: true,
        message: response.data.message || 'Email verified successfully',
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Email verification failed',
      };
    }
  };

  // Resend verification email
  const resendVerificationEmail = async (email) => {
    try {
      const response = await axios.post('/api/auth/resend-confirmation', {
        email,
      });
      return {
        success: true,
        message:
          response.data.message || 'Verification email sent successfully',
      };
    } catch (error) {
      return {
        success: false,
        error:
          error.response?.data?.message || 'Failed to send verification email',
      };
    }
  };

  // Authorization helper functions
  const canEditListing = (listing) => {
    if (!user || !listing) return false;
    // Check if user is the owner of the listing
    return (
      user.id === listing.host ||
      user.id === listing.hostId ||
      user.id === listing.owner
    );
  };

  const canDeleteListing = (listing) => {
    if (!user || !listing) return false;
    // Only the property owner can delete their listing
    return (
      user.id === listing.host ||
      user.id === listing.hostId ||
      user.id === listing.owner
    );
  };

  const canViewRevenue = (listing) => {
    if (!user || !listing) return false;
    // Only the property owner can see revenue
    return (
      user.id === listing.host ||
      user.id === listing.hostId ||
      user.id === listing.owner
    );
  };

  const canBookListing = (listing) => {
    if (!user || !listing) return false;
    // Users cannot book their own listings
    const isOwnListing =
      user.id === listing.host ||
      user.id === listing.hostId ||
      user.id === listing.owner;
    return !isOwnListing;
  };

  const isHost = () => {
    return (
      user?.isHost === true || user?.role === 'host' || user.role === 'admin'
    );
  };

  const isGuest = () => {
    return user?.role === 'user' || (!user?.isHost && user?.role !== 'admin');
  };

  const isAdmin = () => {
    return user?.role === 'admin';
  };

  const isOwner = (listing) => {
    if (!user || !listing) return false;
    return (
      user.id === listing.host ||
      user.id === listing.hostId ||
      user.id === listing.owner
    );
  };

  const isEmailConfirmed = () => {
    return user?.isEmailConfirmed === true;
  };

  const requiresEmailConfirmation = (action) => {
    // Actions that require email confirmation
    const restrictedActions = ['create_listing', 'book_listing', 'become_host'];
    return restrictedActions.includes(action) && !isEmailConfirmed();
  };

  // General authorization check
  const hasPermission = (action, resource) => {
    if (!user) return false;

    // Check email confirmation for restricted actions
    if (requiresEmailConfirmation(action)) {
      return false;
    }

    switch (action) {
      case 'edit_listing':
        return resource ? canEditListing(resource) : isHost();
      case 'delete_listing':
        return canDeleteListing(resource);
      case 'view_revenue':
        return canViewRevenue(resource);
      case 'book_listing':
        return canBookListing(resource);
      case 'become_host':
        return !isHost() && isEmailConfirmed();
      case 'create_listing':
        return isHost() && isEmailConfirmed();
      case 'view_bank_details':
        return isHost();
      case 'update_bank_details':
        return isHost();
      case 'admin_access':
        return isAdmin();
      default:
        return false;
    }
  };

  const value = {
    user,
    login,
    register,
    logout,
    loading,
    // Password reset methods
    requestPasswordReset,
    resetPassword,
    verifyResetToken,
    // Email verification methods
    verifyEmail,
    resendVerificationEmail,
    // Authorization methods
    canEditListing,
    canDeleteListing,
    canViewRevenue,
    canBookListing,
    isHost,
    isGuest,
    isAdmin,
    isOwner,
    isEmailConfirmed,
    requiresEmailConfirmation,
    hasPermission,
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};
