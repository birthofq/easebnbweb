import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const [menuActive, setMenuActive] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleNavClose = () => setMenuActive(false);

  return (
    <nav className='navbar'>
      <div className='nav-container'>
        <Link to='/' className='nav-logo'>
          Khomphy
        </Link>

        <div className={`nav-menu + ${menuActive && 'active'}`}>
          <Link to='/' className='nav-link' onClick={handleNavClose}>
            Home
          </Link>

          {user ? (
            <>
              <Link
                to='/dashboard'
                className='nav-link'
                onClick={handleNavClose}
              >
                Dashboard
              </Link>
              <Link
                to='/bookings'
                className='nav-link'
                onClick={handleNavClose}
              >
                My Bookings
              </Link>
              <Link
                to='/add-property'
                className='nav-link'
                onClick={handleNavClose}
              >
                Add Property
              </Link>
              <button
                onClick={() => {
                  handleLogout();
                  handleNavClose();
                }}
                className='nav-link nav-button'
              >
                Logout
              </button>
              <span className='nav-user'>Hi, {user.firstName}!</span>
            </>
          ) : (
            <>
              <Link to='/login' className='nav-link' onClick={handleNavClose}>
                Login
              </Link>
              <Link
                to='/register'
                className='nav-link'
                onClick={handleNavClose}
              >
                Register
              </Link>
            </>
          )}
        </div>
        <div class='hamburger' onClick={() => setMenuActive(!menuActive)}>
          <span></span>
          <span></span>
          <span></span>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
