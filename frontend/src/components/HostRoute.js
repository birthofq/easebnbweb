import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const HostRoute = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  // Show loading spinner while authentication is being checked
  if (loading) {
    return (
      <div className='application'>
        <div className='loading-container'>
          <div className='loading-spinner'>
            <div className='spinner'></div>
          </div>
          <p>Loading ...</p>
        </div>
      </div>
    );
  }

  // Redirect to login if user is not authenticated
  if (!user) {
    return <Navigate to='/login' state={{ from: location }} replace />;
  }

  // Check if user is a host
  const isHost =
    user.isHost === true || user.role === 'host' || user.role === 'admin';

  // Redirect to become-host page if user is not a host
  if (!isHost) {
    return (
      <div className='host-required-container'>
        <div className='host-required-message'>
          <h2>Host Access Required</h2>
          <p>You need to be a verified host to access this page.</p>
          <div className='host-required-actions'>
            <Navigate
              to='/become-host'
              state={{
                from: location,
                message: 'You need to become a host to create properties.',
              }}
              replace
            />
          </div>
        </div>
      </div>
    );
  }

  // User is authenticated and is a host, render the protected content
  return children;
};

export default HostRoute;
