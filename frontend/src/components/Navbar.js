import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className='navbar'>
      <div className='nav-container'>
        <Link to='/' className='nav-logo'>
          StayBooker
        </Link>

        <div className='nav-menu'>
          <Link to='/' className='nav-link'>
            Home
          </Link>

          {user ? (
            <>
              <Link to='/dashboard' className='nav-link'>
                Dashboard
              </Link>
              <Link to='/bookings' className='nav-link'>
                My Bookings
              </Link>
              <Link to='/add-property' className='nav-link'>
                Add Property
              </Link>
              <button onClick={handleLogout} className='nav-link nav-button'>
                Logout
              </button>
              <span className='nav-user'>Hi, {user.firstName}!</span>
            </>
          ) : (
            <>
              <Link to='/login' className='nav-link'>
                Login
              </Link>
              <Link to='/register' className='nav-link'>
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
