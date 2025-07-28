import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalBookings: 0,
    totalProperties: 0,
    totalRevenue: 0,
  });
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      // Fetch all required data
      const bookingsResponse = await axios.get('/api/bookings/my-bookings');
      const hostBookingsResponse = await axios.get('/api/bookings/host-bookings');
      const propertiesResponse = await axios.get('/api/properties/my-properties'); // Add this line

      setRecentBookings(bookingsResponse.data.slice(0, 5));

      // Calculate stats
      const totalBookings = bookingsResponse.data.length;
      const totalProperties = propertiesResponse.data.length; // Use actual properties count
      const totalRevenue = hostBookingsResponse.data.reduce(
        (sum, booking) => sum + booking.totalPrice,
        0
      );

      setStats({
        totalBookings,
        totalProperties, // Now this will show the actual count
        totalRevenue,
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className='loading'>Loading dashboard...</div>;

  return (
    <div className='dashboard'>
      <div className='dashboard-header'>
        <h1>Welcome back, {user.firstName}!</h1>
        <p>Here's what's happening with your account</p>
      </div>

      <div className='dashboard-stats'>
        <div className='stat-card'>
          <h3>Total Bookings</h3>
          <p className='stat-number'>{stats.totalBookings}</p>
        </div>
        <div className='stat-card'>
          <h3>Properties Listed</h3>
          <p className='stat-number'>{stats.totalProperties}</p>
        </div>
        <div className='stat-card'>
          <h3>Total Revenue</h3>
          <p className='stat-number'>${stats.totalRevenue}</p>
        </div>
      </div>

      <div className='recent-bookings'>
        <h2>Recent Bookings</h2>
        {recentBookings.length > 0 ? (
          <div className='bookings-list'>
            {recentBookings.map((booking) => (
              <div key={booking._id} className='booking-item'>
                <div className='booking-property'>
                  <h4>{booking.property.title}</h4>
                  <p>{booking.property.location.city}</p>
                </div>
                <div className='booking-dates'>
                  <p>
                    Check-in: {new Date(booking.checkIn).toLocaleDateString()}
                  </p>
                  <p>
                    Check-out: {new Date(booking.checkOut).toLocaleDateString()}
                  </p>
                </div>
                <div className='booking-status'>
                  <span className={`status ${booking.status}`}>
                    {booking.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p>No recent bookings</p>
        )}
      </div>
    </div>
  );
};

export default Dashboard;
