import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { transactionService } from '../services/transactionService';
import HostReservationManager from './HostReservationManager';
import axios from 'axios';

const HostDashboard = () => {
  const { user, isHost, hasPermission } = useAuth();
  const [dashboardData, setDashboardData] = useState({
    stats: {
      totalProperties: 0,
      totalBookings: 0,
      totalRevenue: 0,
      occupancyRate: 0,
      activeListings: 0,
      totalGuests: 0,
    },
    recentBookings: [],
    earnings: {
      thisMonth: 0,
      lastMonth: 0,
      monthlyData: [],
    },
    properties: [],
    pendingPayouts: 0,
  });
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('30days');
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isHost()) {
      loadHostDashboardData();
    }
  }, [selectedPeriod, user]);

  const loadHostDashboardData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load all data concurrently
      const [
        propertiesResponse,
        bookingsResponse,
        earningsResponse,
        transactionsResponse,
      ] = await Promise.allSettled([
        loadHostProperties(),
        loadHostBookings(),
        loadHostEarnings(),
        loadHostTransactions(),
      ]);

      // Process successful responses
      const properties =
        propertiesResponse.status === 'fulfilled'
          ? propertiesResponse.value
          : [];
      const bookings =
        bookingsResponse.status === 'fulfilled' ? bookingsResponse.value : [];
      const earnings =
        earningsResponse.status === 'fulfilled' ? earningsResponse.value : {};
      const transactions =
        transactionsResponse.status === 'fulfilled'
          ? transactionsResponse.value
          : [];

      // Calculate dashboard statistics
      const stats = calculateStats(properties, bookings, earnings);

      setDashboardData({
        stats,
        recentBookings: bookings.slice(0, 5),
        earnings,
        properties: properties.slice(0, 3), // Show top 3 properties
        pendingPayouts: calculatePendingPayouts(transactions),
      });
    } catch (error) {
      console.error('Error loading host dashboard data:', error);
      setError('Failed to load dashboard data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const loadHostProperties = async () => {
    try {
      const response = await axios.get('/api/properties/my-properties');
      return response.data || [];
    } catch (error) {
      console.error('Error loading properties:', error);
      return [];
    }
  };

  const loadHostBookings = async () => {
    try {
      const response = await axios.get('/api/bookings/host-bookings');
      return response.data || [];
    } catch (error) {
      console.error('Error loading bookings:', error);
      return [];
    }
  };

  const loadHostEarnings = async () => {
    try {
      let earningsData;

      switch (selectedPeriod) {
        case '7days':
          earningsData = await transactionService.getLast7DaysEarnings();
          break;
        case '30days':
          earningsData = await transactionService.getLast30DaysEarnings();
          break;
        case 'year':
          earningsData = await transactionService.getCurrentYearEarnings();
          break;
        default:
          earningsData = await transactionService.getLast30DaysEarnings();
      }

      if (earningsData.success) {
        return earningsData.data;
      }
      return {};
    } catch (error) {
      console.error('Error loading earnings:', error);
      return {};
    }
  };

  const loadHostTransactions = async () => {
    try {
      const response = await transactionService.getBookingHistory({
        type: 'payment',
        limit: 50,
      });

      if (response.success) {
        return response.data.transactions || [];
      }
      return [];
    } catch (error) {
      console.error('Error loading transactions:', error);
      return [];
    }
  };

  const calculateStats = (properties, bookings, earnings) => {
    const activeListings = properties.filter(
      (p) => p.status === 'active'
    ).length;
    const totalBookings = bookings.length;
    const completedBookings = bookings.filter(
      (b) => b.status === 'completed'
    ).length;
    const totalRevenue = earnings.totalEarnings || 0;
    const totalGuests = bookings.reduce(
      (sum, booking) => sum + (booking.guests || 0),
      0
    );

    // Calculate occupancy rate (simplified)
    const totalAvailableDays = properties.length * 30; // Assuming 30 days period
    const bookedDays = bookings.reduce((sum, booking) => {
      const checkIn = new Date(booking.checkIn);
      const checkOut = new Date(booking.checkOut);
      const days = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
      return sum + days;
    }, 0);

    const occupancyRate =
      totalAvailableDays > 0 ? (bookedDays / totalAvailableDays) * 100 : 0;

    return {
      totalProperties: properties.length,
      activeListings,
      totalBookings,
      totalRevenue,
      occupancyRate: Math.round(occupancyRate),
      totalGuests,
    };
  };

  const calculatePendingPayouts = (transactions) => {
    return transactions
      .filter((t) => t.status === 'pending' && t.type === 'payout')
      .reduce((sum, t) => sum + (t.amount || 0), 0);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (!isHost()) {
    return (
      <div className='access-denied'>
        <h2>Access Denied</h2>
        <p>This dashboard is only available to hosts.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className='application'>
        <div className='loading-container'>
          <div className='loading-spinner'>
            <div className='spinner'></div>
          </div>
          <p>Loading your host dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className='error-container'>
        <h3>Error</h3>
        <p>{error}</p>
        <button onClick={loadHostDashboardData} className='retry-button'>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className='host-dashboard'>
      {/* Header Section */}
      <div className='dashboard-header'>
        <div className='header-content'>
          <h1>Host Dashboard</h1>
          <p>
            Welcome back, {user?.firstName || 'Host'}! Here's your hosting
            overview.
          </p>
        </div>

        <div className='period-selector'>
          <select
            value={selectedPeriod}
            onChange={(e) => setSelectedPeriod(e.target.value)}
            className='period-select'
          >
            <option value='7days'>Last 7 days</option>
            <option value='30days'>Last 30 days</option>
            <option value='year'>This year</option>
          </select>
        </div>
      </div>

      {/* Key Metrics */}
      <div className='metrics-grid'>
        <div className='metric-card revenue'>
          <div className='metric-icon'>💰</div>
          <div className='metric-content'>
            <h3>Total Revenue</h3>
            <p className='metric-value'>
              {formatCurrency(dashboardData.stats.totalRevenue)}
            </p>
            <span className='metric-label'>Earnings this period</span>
          </div>
        </div>

        <div className='metric-card bookings'>
          <div className='metric-icon'>📅</div>
          <div className='metric-content'>
            <h3>Total Bookings</h3>
            <p className='metric-value'>{dashboardData.stats.totalBookings}</p>
            <span className='metric-label'>Confirmed reservations</span>
          </div>
        </div>

        <div className='metric-card properties'>
          <div className='metric-icon'>🏠</div>
          <div className='metric-content'>
            <h3>Active Properties</h3>
            <p className='metric-value'>{dashboardData.stats.activeListings}</p>
            <span className='metric-label'>
              of {dashboardData.stats.totalProperties} total
            </span>
          </div>
        </div>

        <div className='metric-card occupancy'>
          <div className='metric-icon'>📊</div>
          <div className='metric-content'>
            <h3>Occupancy Rate</h3>
            <p className='metric-value'>{dashboardData.stats.occupancyRate}%</p>
            <span className='metric-label'>Average occupancy</span>
          </div>
        </div>

        <div className='metric-card guests'>
          <div className='metric-icon'>👥</div>
          <div className='metric-content'>
            <h3>Total Guests</h3>
            <p className='metric-value'>{dashboardData.stats.totalGuests}</p>
            <span className='metric-label'>Guests hosted</span>
          </div>
        </div>

        <div className='metric-card payouts'>
          <div className='metric-icon'>💳</div>
          <div className='metric-content'>
            <h3>Pending Payouts</h3>
            <p className='metric-value'>
              {formatCurrency(dashboardData.pendingPayouts)}
            </p>
            <span className='metric-label'>Awaiting transfer</span>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className='dashboard-content'>
        {/* Pending Reservations Section */}
        <div className='dashboard-section full-width'>
          <HostReservationManager />
        </div>

        {/* Recent Bookings */}
        <div className='dashboard-section'>
          <div className='section-header'>
            <h2>Recent Bookings</h2>
            <a href='/bookings' className='view-all-link'>
              View All
            </a>
          </div>

          <div className='bookings-list'>
            {dashboardData.recentBookings.length > 0 ? (
              dashboardData.recentBookings.map((booking) => (
                <div key={booking._id} className='booking-card'>
                  <div className='booking-property'>
                    <h4>{booking.property?.title || 'Property'}</h4>
                    <p className='property-location'>
                      {booking.property?.location?.city ||
                        'Location not specified'}
                    </p>
                  </div>

                  <div className='booking-details'>
                    <div className='booking-dates'>
                      <span className='date-label'>Check-in:</span>
                      <span className='date-value'>
                        {formatDate(booking.checkIn)}
                      </span>
                    </div>
                    <div className='booking-dates'>
                      <span className='date-label'>Check-out:</span>
                      <span className='date-value'>
                        {formatDate(booking.checkOut)}
                      </span>
                    </div>
                  </div>

                  <div className='booking-meta'>
                    <span className={`booking-status status-${booking.status}`}>
                      {booking.status}
                    </span>
                    <span className='booking-amount'>
                      {formatCurrency(booking.totalPrice)}
                    </span>
                  </div>
                </div>
              ))
            ) : (
              <div className='empty-state'>
                <p>No recent bookings</p>
                <span>New reservations will appear here</span>
              </div>
            )}
          </div>
        </div>

        {/* Top Properties */}
        <div className='dashboard-section'>
          <div className='section-header'>
            <h2>Your Properties</h2>
            <a href='/properties' className='view-all-link'>
              Manage All
            </a>
          </div>

          <div className='properties-list'>
            {dashboardData.properties.length > 0 ? (
              dashboardData.properties.map((property) => (
                <div key={property._id} className='property-card'>
                  <div className='property-image'>
                    {property.images?.[0] ? (
                      <img src={property.images[0]} alt={property.title} />
                    ) : (
                      <div className='placeholder-image'>🏠</div>
                    )}
                  </div>

                  <div className='property-info'>
                    <h4>{property.title}</h4>
                    <p className='property-location'>
                      {property.location?.city}, {property.location?.state}
                    </p>
                    <div className='property-meta'>
                      <span className='property-price'>
                        {formatCurrency(property.pricePerNight)}/night
                      </span>
                      <span
                        className={`property-status status-${property.status}`}
                      >
                        {property.status}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className='empty-state'>
                <p>No properties listed</p>
                <a href='/properties/new' className='cta-button'>
                  Add Your First Property
                </a>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className='quick-actions'>
        <h3>Quick Actions</h3>
        <div className='actions-grid'>
          {hasPermission('create_listing') && (
            <a href='/properties/new' className='action-button primary'>
              <span className='action-icon'>➕</span>
              Add New Property
            </a>
          )}

          <a href='/bookings' className='action-button'>
            <span className='action-icon'>📋</span>
            View All Bookings
          </a>

          <a href='/earnings' className='action-button'>
            <span className='action-icon'>💰</span>
            View Earnings
          </a>

          {hasPermission('view_bank_details') && (
            <a href='/payout-settings' className='action-button'>
              <span className='action-icon'>🏦</span>
              Payout Settings
            </a>
          )}
        </div>
      </div>
    </div>
  );
};

export default HostDashboard;
