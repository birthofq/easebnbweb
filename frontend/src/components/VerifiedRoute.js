import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const VerifiedRoute = ({ children, action, requireVerification = true }) => {
  const { user, isEmailConfirmed, requiresEmailConfirmation } = useAuth();

  if (!user) {
    return <Navigate to='/login' replace />;
  }

  // Skip verification checks if not required
  if (!requireVerification) {
    return children;
  }

  // If action is provided, check specific action requirements
  if (action && requiresEmailConfirmation(action)) {
    return <Navigate to='/verify-email' replace />;
  }

  // General email verification check
  if (!isEmailConfirmed()) {
    return <Navigate to='/verify-email' replace />;
  }

  return children;
};

export default VerifiedRoute;
