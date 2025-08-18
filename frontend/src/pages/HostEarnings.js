import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { transactionService } from '../services/transactionService';
import axios from 'axios';

const HostEarnings = () => {
  const { user, isHost, hasPermission } = useAuth();
  const [earningsData, setEarningsData] = useState({
    overview: {
      totalEarnings: 0,
      thisMonth: 0,
      lastMonth: 0,
      pendingPayouts: 0,
      completedPayouts: 0,
      averageBookingValue: 0,
    },
    monthlyData: [],
    transactions: [],
    payouts: [],
    topProperties: [],
  });
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState('year');
  const [selectedTab, setSelectedTab] = useState('overview');
  const [dateRange, setDateRange] = useState({
    startDate: '',
    endDate: '',
  });
  const [error, setError] = useState(null);

  useEffect(() => {
    if (isHost()) {
      loadEarningsData();
    }
  }, [selectedPeriod, user]);

  const loadEarningsData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load all earnings data concurrently
      const [
        earningsResponse,
        transactionsResponse,
        payoutsResponse,
        propertiesResponse,
      ] = await Promise.allSettled([
        loadEarningsOverview(),
        loadTransactionHistory(),
        loadPayoutHistory(),
        loadTopEarningProperties(),
      ]);

      // Process successful responses
      const earnings =
        earningsResponse.status === 'fulfilled' ? earningsResponse.value : {};
      const transactions =
        transactionsResponse.status === 'fulfilled'
          ? transactionsResponse.value
          : [];
      const payouts =
        payoutsResponse.status === 'fulfilled' ? payoutsResponse.value : [];
      const topProperties =
        propertiesResponse.status === 'fulfilled'
          ? propertiesResponse.value
          : [];

      // Calculate overview statistics
      const overview = calculateEarningsOverview(
        earnings,
        transactions,
        payouts
      );

      setEarningsData({
        overview,
        monthlyData: earnings.monthlyData || [],
        transactions: transactions.slice(0, 20), // Show recent 20 transactions
        payouts: payouts.slice(0, 10), // Show recent 10 payouts
        topProperties: topProperties.slice(0, 5), // Top 5 earning properties
      });
    } catch (error) {
      console.error('Error loading earnings data:', error);
      setError('Failed to load earnings data. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const loadEarningsOverview = async () => {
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
        case 'custom':
          if (dateRange.startDate && dateRange.endDate) {
            earningsData = await transactionService.getEarningsForPeriod(
              dateRange.startDate,
              dateRange.endDate
            );
          } else {
            earningsData = await transactionService.getCurrentYearEarnings();
          }
          break;
        default:
          earningsData = await transactionService.getCurrentYearEarnings();
      }

      return earningsData.success ? earningsData.data : {};
    } catch (error) {
      console.error('Error loading earnings overview:', error);
      return {};
    }
  };

  const loadTransactionHistory = async () => {
    try {
      const response = await transactionService.getBookingHistory({
        type: 'payment',
        limit: 50,
        status: 'completed',
      });

      return response.success ? response.data.transactions || [] : [];
    } catch (error) {
      console.error('Error loading transaction history:', error);
      return [];
    }
  };

  const loadPayoutHistory = async () => {
    try {
      const response = await axios.get('/api/payments/payouts/history');
      return response.data || [];
    } catch (error) {
      console.error('Error loading payout history:', error);
      return [];
    }
  };

  const loadTopEarningProperties = async () => {
    try {
      const response = await axios.get('/api/properties/earnings-report');
      return response.data || [];
    } catch (error) {
      console.error('Error loading top earning properties:', error);
      return [];
    }
  };

  const calculateEarningsOverview = (earnings, transactions, payouts) => {
    const totalEarnings = earnings.totalEarnings || 0;
    const thisMonth = earnings.thisMonth || 0;
    const lastMonth = earnings.lastMonth || 0;

    const pendingPayouts = payouts
      .filter((p) => p.status === 'pending')
      .reduce((sum, p) => sum + (p.amount || 0), 0);

    const completedPayouts = payouts
      .filter((p) => p.status === 'completed')
      .reduce((sum, p) => sum + (p.amount || 0), 0);

    const averageBookingValue =
      transactions.length > 0 ? totalEarnings / transactions.length : 0;

    return {
      totalEarnings,
      thisMonth,
      lastMonth,
      pendingPayouts,
      completedPayouts,
      averageBookingValue,
    };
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

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const calculatePercentageChange = (current, previous) => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return ((current - previous) / previous) * 100;
  };

  const downloadEarningsReport = async () => {
    try {
      const response = await axios.get('/api/reports/earnings', {
        params: {
          period: selectedPeriod,
          startDate: dateRange.startDate,
          endDate: dateRange.endDate,
        },
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `earnings-report-${selectedPeriod}.pdf`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (error) {
      console.error('Error downloading earnings report:', error);
      setError('Failed to download earnings report.');
    }
  };

  if (!isHost()) {
    return (
      <div className='access-denied'>
        <h2>Access Denied</h2>
        <p>This page is only available to hosts.</p>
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
          <p>Loading your earnings data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className='error-container'>
        <h3>Error</h3>
        <p>{error}</p>
        <button onClick={loadEarningsData} className='retry-button'>
          Retry
        </button>
      </div>
    );
  }

  const monthlyChange = calculatePercentageChange(
    earningsData.overview.thisMonth,
    earningsData.overview.lastMonth
  );

  return (
    <div className='host-earnings'>
      {/* Header Section */}
      <div className='earnings-header'>
        <div className='header-content'>
          <h1>Earnings Overview</h1>
          <p>Track your hosting income and payout history</p>
        </div>

        <div className='header-controls'>
          <div className='period-selector'>
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className='period-select'
            >
              <option value='7days'>Last 7 days</option>
              <option value='30days'>Last 30 days</option>
              <option value='year'>This year</option>
              <option value='custom'>Custom range</option>
            </select>
          </div>

          {selectedPeriod === 'custom' && (
            <div className='date-range-inputs'>
              <input
                type='date'
                value={dateRange.startDate}
                onChange={(e) =>
                  setDateRange((prev) => ({
                    ...prev,
                    startDate: e.target.value,
                  }))
                }
                className='date-input'
              />
              <span>to</span>
              <input
                type='date'
                value={dateRange.endDate}
                onChange={(e) =>
                  setDateRange((prev) => ({ ...prev, endDate: e.target.value }))
                }
                className='date-input'
              />
            </div>
          )}

          <button onClick={downloadEarningsReport} className='download-button'>
            📥 Download Report
          </button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className='earnings-overview'>
        <div className='earnings-card total'>
          <div className='card-icon'>💰</div>
          <div className='card-content'>
            <h3>Total Earnings</h3>
            <p className='card-value'>
              {formatCurrency(earningsData.overview.totalEarnings)}
            </p>
            <span className='card-label'>Lifetime earnings</span>
          </div>
        </div>

        <div className='earnings-card monthly'>
          <div className='card-icon'>📈</div>
          <div className='card-content'>
            <h3>This Month</h3>
            <p className='card-value'>
              {formatCurrency(earningsData.overview.thisMonth)}
            </p>
            <span
              className={`card-change ${
                monthlyChange >= 0 ? 'positive' : 'negative'
              }`}
            >
              {monthlyChange >= 0 ? '↗' : '↘'}{' '}
              {Math.abs(monthlyChange).toFixed(1)}% vs last month
            </span>
          </div>
        </div>

        <div className='earnings-card pending'>
          <div className='card-icon'>⏳</div>
          <div className='card-content'>
            <h3>Pending Payouts</h3>
            <p className='card-value'>
              {formatCurrency(earningsData.overview.pendingPayouts)}
            </p>
            <span className='card-label'>Awaiting transfer</span>
          </div>
        </div>

        <div className='earnings-card average'>
          <div className='card-icon'>📊</div>
          <div className='card-content'>
            <h3>Avg. Booking Value</h3>
            <p className='card-value'>
              {formatCurrency(earningsData.overview.averageBookingValue)}
            </p>
            <span className='card-label'>Per reservation</span>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className='earnings-tabs'>
        <button
          className={`tab-button ${selectedTab === 'overview' ? 'active' : ''}`}
          onClick={() => setSelectedTab('overview')}
        >
          Overview
        </button>
        <button
          className={`tab-button ${
            selectedTab === 'transactions' ? 'active' : ''
          }`}
          onClick={() => setSelectedTab('transactions')}
        >
          Transactions
        </button>
        <button
          className={`tab-button ${selectedTab === 'payouts' ? 'active' : ''}`}
          onClick={() => setSelectedTab('payouts')}
        >
          Payouts
        </button>
        <button
          className={`tab-button ${
            selectedTab === 'properties' ? 'active' : ''
          }`}
          onClick={() => setSelectedTab('properties')}
        >
          Top Properties
        </button>
      </div>

      {/* Tab Content */}
      <div className='tab-content'>
        {/* Overview Tab */}
        {selectedTab === 'overview' && (
          <div className='overview-content'>
            {earningsData.monthlyData.length > 0 && (
              <div className='monthly-chart'>
                <h3>Monthly Earnings Trend</h3>
                <div className='chart-container'>
                  {/* Simple bar chart representation */}
                  <div className='chart-bars'>
                    {earningsData.monthlyData.map((month, index) => (
                      <div key={index} className='chart-bar'>
                        <div
                          className='bar'
                          style={{
                            height: `${
                              (month.earnings /
                                Math.max(
                                  ...earningsData.monthlyData.map(
                                    (m) => m.earnings
                                  )
                                )) *
                              100
                            }%`,
                          }}
                        ></div>
                        <span className='bar-label'>{month.month}</span>
                        <span className='bar-value'>
                          {formatCurrency(month.earnings)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className='quick-stats'>
              <div className='stat-item'>
                <h4>Total Completed Payouts</h4>
                <p>{formatCurrency(earningsData.overview.completedPayouts)}</p>
              </div>
              <div className='stat-item'>
                <h4>Last Month Earnings</h4>
                <p>{formatCurrency(earningsData.overview.lastMonth)}</p>
              </div>
            </div>
          </div>
        )}

        {/* Transactions Tab */}
        {selectedTab === 'transactions' && (
          <div className='transactions-content'>
            <div className='section-header'>
              <h3>Recent Transactions</h3>
              <p>Completed booking payments</p>
            </div>

            <div className='transactions-list'>
              {earningsData.transactions.length > 0 ? (
                earningsData.transactions.map((transaction) => (
                  <div key={transaction._id} className='transaction-item'>
                    <div className='transaction-property'>
                      <h4>{transaction.property?.title || 'Property'}</h4>
                      <p className='transaction-booking'>
                        Booking #{transaction.bookingId?.slice(-8) || 'N/A'}
                      </p>
                    </div>

                    <div className='transaction-details'>
                      <div className='transaction-date'>
                        {formatDateTime(transaction.createdAt)}
                      </div>
                      <div className='transaction-guest'>
                        Guest: {transaction.guest?.firstName}{' '}
                        {transaction.guest?.lastName}
                      </div>
                    </div>

                    <div className='transaction-amount'>
                      <span className='amount-value'>
                        {formatCurrency(transaction.amount)}
                      </span>
                      <span
                        className={`transaction-status status-${transaction.status}`}
                      >
                        {transaction.status}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className='empty-state'>
                  <p>No transactions found</p>
                  <span>Completed booking payments will appear here</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Payouts Tab */}
        {selectedTab === 'payouts' && (
          <div className='payouts-content'>
            <div className='section-header'>
              <h3>Payout History</h3>
              <p>Track your payment transfers</p>
            </div>

            {hasPermission('update_bank_details') && (
              <div className='payout-settings-link'>
                <a href='/payout-settings' className='settings-button'>
                  ⚙️ Manage Payout Settings
                </a>
              </div>
            )}

            <div className='payouts-list'>
              {earningsData.payouts.length > 0 ? (
                earningsData.payouts.map((payout) => (
                  <div key={payout._id} className='payout-item'>
                    <div className='payout-info'>
                      <h4>Payout #{payout._id.slice(-8)}</h4>
                      <p className='payout-method'>
                        {payout.method || 'Bank Transfer'}
                      </p>
                    </div>

                    <div className='payout-details'>
                      <div className='payout-date'>
                        Initiated: {formatDate(payout.createdAt)}
                      </div>
                      {payout.completedAt && (
                        <div className='payout-completed'>
                          Completed: {formatDate(payout.completedAt)}
                        </div>
                      )}
                    </div>

                    <div className='payout-amount'>
                      <span className='amount-value'>
                        {formatCurrency(payout.amount)}
                      </span>
                      <span className={`payout-status status-${payout.status}`}>
                        {payout.status}
                      </span>
                    </div>
                  </div>
                ))
              ) : (
                <div className='empty-state'>
                  <p>No payouts yet</p>
                  <span>Your payout history will appear here</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Top Properties Tab */}
        {selectedTab === 'properties' && (
          <div className='properties-content'>
            <div className='section-header'>
              <h3>Top Earning Properties</h3>
              <p>Your highest performing listings</p>
            </div>

            <div className='top-properties-list'>
              {earningsData.topProperties.length > 0 ? (
                earningsData.topProperties.map((property, index) => (
                  <div key={property._id} className='property-earnings-item'>
                    <div className='property-rank'>#{index + 1}</div>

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
                      <div className='property-stats'>
                        <span>Bookings: {property.totalBookings || 0}</span>
                        <span>
                          Avg. Rating: {property.averageRating || 'N/A'}
                        </span>
                      </div>
                    </div>

                    <div className='property-earnings'>
                      <span className='earnings-value'>
                        {formatCurrency(property.totalEarnings || 0)}
                      </span>
                      <span className='earnings-label'>Total earnings</span>
                    </div>
                  </div>
                ))
              ) : (
                <div className='empty-state'>
                  <p>No earnings data available</p>
                  <span>Start hosting to see your property performance</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HostEarnings;
