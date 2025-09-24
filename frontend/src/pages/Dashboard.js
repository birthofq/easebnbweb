import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { useProperty } from '../context/PropertyContext';

const Dashboard = () => {
  const { user, isHost } = useAuth();
  const [stats, setStats] = useState({
    totalBookings: 0,
    totalProperties: 0,
    totalRevenue: 0,
  });
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const { fetchProperties, properties } = useProperty();

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    
    try {
      // Create promises for all data fetching operations
      const dataPromises = [];
      
      // Always fetch user bookings
      dataPromises.push(axios.get('/api/bookings/my-bookings'));
      
      // If user is a host, fetch host-specific data
      if (isHost()) {
        dataPromises.push(axios.get('/api/bookings/host-bookings'));
        dataPromises.push(axios.get('/api/properties'));
      }

      // Wait for all promises to resolve
      const responses = await Promise.all(dataPromises);
      
      const bookingsResponse = responses[0];
      setRecentBookings(bookingsResponse.data.slice(0, 5));

      // Calculate stats
      const totalBookings = bookingsResponse.data.length;
      let totalRevenue = 0;
      let totalProperties = 0;

      // Process host-specific data if user is a host
      if (isHost() && responses.length > 1) {
        const hostBookingsResponse = responses[1];
        const propertiesResponse = responses[2];
        
        // Calculate total revenue from host bookings
        totalRevenue = hostBookingsResponse.data.reduce(
          (sum, booking) => sum + (booking.totalPrice || 0),
          0
        );

        // Calculate total properties owned by this host
        const allProperties = propertiesResponse.data.properties || propertiesResponse.data;
        const hostProperties = allProperties.filter((p) => 
          p.host._id === user._id || p.host === user._id
        );
        totalProperties = hostProperties.length;
        
        console.log('Host data loaded:', {
          totalRevenue,
          totalProperties,
          hostBookings: hostBookingsResponse.data.length,
          allProperties: allProperties.length,
          filteredProperties: hostProperties.length
        });
      }

      // Set all stats at once
      setStats({
        totalBookings,
        totalProperties,
        totalRevenue,
      });

      console.log('Dashboard stats set:', {
        totalBookings,
        totalProperties,
        totalRevenue,
        isHost: isHost()
      });
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      // Only clear loading after ALL operations complete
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

        {isHost() && (
          <>
            <div className='stat-card'>
              <h3>Properties Listed</h3>
              <p className='stat-number'>{stats.totalProperties}</p>
            </div>

            <div className='stat-card'>
              <h3>Total Revenue</h3>
              <p className='stat-number'>${stats.totalRevenue}</p>
            </div>
          </>
        )}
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
