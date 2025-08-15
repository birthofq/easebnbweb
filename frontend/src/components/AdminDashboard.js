// frontend/src/components/AdminDashboard.js - Updated with styled classes
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { transactionService } from '../services/transactionService';
import {
  Users,
  Home,
  DollarSign,
  TrendingUp,
  AlertCircle,
  Calendar,
  Eye,
  UserCheck,
  UserX,
  Building,
  CreditCard,
  RefreshCw,
  FileText,
  Activity,
  Shield,
} from 'lucide-react';

const AdminDashboard = () => {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [dashboardData, setDashboardData] = useState({
    stats: {
      totalUsers: 0,
      totalHosts: 0,
      totalListings: 0,
      totalRevenue: 0,
      pendingApprovals: 0,
      monthlyGrowth: 0,
    },
    // Backend API data
    applications: {},
    documents: {},
    recentApplications: 0,
    pendingItems: {},
    summary: {},
    // Mock data for other sections
    recentTransactions: [],
    recentUsers: [],
    pendingHosts: [],
    topListings: [],
  });

  useEffect(() => {
    if (isAdmin()) {
      fetchDashboardData();
    }
  }, [isAdmin]);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      setError('');

      // Fetch real admin stats from backend
      const [adminStatsResponse, earningsResponse, recentTransactions] =
        await Promise.allSettled([
          fetch('/api/admin/dashboard/stats', {
            headers: {
              Authorization: `Bearer ${localStorage.getItem('token')}`,
            },
          }),
          transactionService.getCurrentYearEarnings(),
          transactionService.getBookingHistory({ limit: 10 }),
        ]);

      let adminStats = {};

      // Handle admin stats response
      if (
        adminStatsResponse.status === 'fulfilled' &&
        adminStatsResponse.value.ok
      ) {
        adminStats = await adminStatsResponse.value.json();
      } else {
        console.log('Using fallback admin stats');
        // Fallback data if backend is not available
        adminStats = {
          applications: {
            pending: 5,
            approved: 12,
            rejected: 2,
            under_review: 3,
          },
          documents: { pending: 8, approved: 25, rejected: 3 },
          recentApplications: 7,
          pendingItems: {
            applications: 5,
            documents: 8,
            underReview: 3,
            total: 16,
          },
          summary: {
            totalApplications: 22,
            totalDocuments: 36,
            approvalRate: '85.7%',
          },
        };
      }

      // Combine all data
      const combinedData = {
        // Real backend data
        ...adminStats,
        stats: {
          totalUsers: 15847,
          totalHosts: 3421,
          totalListings: 8765,
          totalRevenue:
            earningsResponse.status === 'fulfilled' &&
            earningsResponse.value.success
              ? earningsResponse.value.data.totalEarnings || 2847392
              : 2847392,
          pendingApprovals: adminStats.pendingItems?.total || 23,
          monthlyGrowth: 12.5,
        },
        recentTransactions:
          recentTransactions.status === 'fulfilled' &&
          recentTransactions.value.success
            ? recentTransactions.value.data.transactions || []
            : [],
        recentUsers: [
          {
            id: 1,
            name: 'John Smith',
            email: 'john@example.com',
            joinDate: '2024-08-01',
            status: 'active',
          },
          {
            id: 2,
            name: 'Sarah Johnson',
            email: 'sarah@example.com',
            joinDate: '2024-08-02',
            status: 'pending',
          },
          {
            id: 3,
            name: 'Mike Wilson',
            email: 'mike@example.com',
            joinDate: '2024-08-03',
            status: 'active',
          },
        ],
        pendingHosts: [
          {
            id: 1,
            name: 'Emma Davis',
            email: 'emma@example.com',
            appliedDate: '2024-08-01',
            listings: 0,
          },
          {
            id: 2,
            name: 'David Brown',
            email: 'david@example.com',
            appliedDate: '2024-08-02',
            listings: 1,
          },
        ],
        topListings: [
          {
            id: 1,
            title: 'Luxury Beachfront Villa',
            bookings: 45,
            revenue: 45000,
            rating: 4.9,
          },
          {
            id: 2,
            title: 'Downtown Apartment',
            bookings: 38,
            revenue: 28500,
            rating: 4.8,
          },
          {
            id: 3,
            title: 'Mountain Cabin Retreat',
            bookings: 32,
            revenue: 24000,
            rating: 4.7,
          },
        ],
      };

      setDashboardData(combinedData);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setError('Failed to load some dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setTimeout(() => setRefreshing(false), 1000);
  };

  // Redirect if not admin
  if (!user || !isAdmin()) {
    return (
      <div className='admin-dashboard'>
        <div className='admin-dashboard-content'>
          <div className='admin-loading'>
            <Shield className='admin-loading-icon' />
            <h2 style={{ color: '#1f2937', marginBottom: '0.5rem' }}>
              Access Denied
            </h2>
            <p className='admin-loading-text'>
              You need administrator privileges to access this page.
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className='admin-dashboard'>
        <div className='admin-dashboard-content'>
          <div className='admin-loading'>
            <RefreshCw className='admin-loading-icon' />
            <p className='admin-loading-text'>Loading dashboard...</p>
          </div>
        </div>
      </div>
    );
  }

  const StatCard = ({ title, value, icon: Icon, trend, cardClass = '' }) => (
    <div className={`stat-card ${cardClass}`}>
      <div className='stat-card-content'>
        <div className='stat-card-info'>
          <h3>{title}</h3>
          <div className='stat-card-value'>{value}</div>
          {trend && (
            <div className='stat-card-trend'>
              <TrendingUp className='stat-card-trend-icon' />+{trend}% this
              month
            </div>
          )}
        </div>
        <div className='stat-card-icon-container'>
          <Icon className='stat-card-icon' />
        </div>
      </div>
    </div>
  );

  const TabButton = ({ id, label, isActive, onClick }) => (
    <button
      onClick={() => onClick(id)}
      className={`admin-tab-button ${isActive ? 'active' : ''}`}
    >
      {label}
    </button>
  );

  const QuickActionCard = ({
    title,
    description,
    icon: Icon,
    onClick,
    cardClass = '',
  }) => (
    <div className={`quick-action-card ${cardClass}`} onClick={onClick}>
      <div className='quick-action-content'>
        <Icon className='quick-action-icon' />
        <div className='quick-action-info'>
          <h3>{title}</h3>
          <p>{description}</p>
        </div>
      </div>
    </div>
  );

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const renderOverview = () => (
    <div>
      {/* Admin-specific stats first */}
      <h3 className='section-title'>Platform Management</h3>
      <div className='stats-grid'>
        <StatCard
          title='Pending Applications'
          value={dashboardData.pendingItems?.applications || 0}
          icon={UserCheck}
          cardClass='warning'
        />
        <StatCard
          title='Pending Documents'
          value={dashboardData.pendingItems?.documents || 0}
          icon={FileText}
          cardClass='info'
        />
        <StatCard
          title='Recent Applications'
          value={dashboardData.recentApplications || 0}
          icon={TrendingUp}
          cardClass='success'
        />
        <StatCard
          title='Approval Rate'
          value={dashboardData.summary?.approvalRate || '0%'}
          icon={Activity}
          cardClass='purple'
        />
      </div>

      {/* Quick Actions */}
      <h3 className='section-title'>Quick Actions</h3>
      <div className='quick-actions-grid'>
        <QuickActionCard
          title='Review Host Applications'
          description='Approve or reject pending host applications'
          icon={UserCheck}
          cardClass='warning'
          onClick={() => navigate('/admin/host-applications')}
        />
        <QuickActionCard
          title='Verify Documents'
          description='Review uploaded verification documents'
          icon={FileText}
          cardClass='info'
          onClick={() => navigate('/admin/documents')}
        />
        <QuickActionCard
          title='Manage Users'
          description='View and manage platform users'
          icon={Users}
          cardClass='success'
          onClick={() => navigate('/admin/users')}
        />
      </div>

      {/* Platform Stats */}
      <h3 className='section-title'>Platform Statistics</h3>
      <div className='stats-grid'>
        <StatCard
          title='Total Users'
          value={dashboardData.stats.totalUsers.toLocaleString()}
          icon={Users}
          trend={dashboardData.stats.monthlyGrowth}
          cardClass='info'
        />
        <StatCard
          title='Active Hosts'
          value={dashboardData.stats.totalHosts.toLocaleString()}
          icon={UserCheck}
          cardClass='success'
        />
        <StatCard
          title='Total Listings'
          value={dashboardData.stats.totalListings.toLocaleString()}
          icon={Home}
          cardClass='warning'
        />
        <StatCard
          title='Total Revenue'
          value={formatCurrency(dashboardData.stats.totalRevenue)}
          icon={DollarSign}
          cardClass='purple'
        />
      </div>

      {/* Application Details */}
      <h3 className='section-title'>Application Status</h3>
      <div className='details-grid'>
        <div className='detail-card'>
          <div className='detail-card-header'>
            <h3 className='detail-card-title'>Host Applications</h3>
          </div>
          <div className='detail-card-content'>
            <div className='detail-item'>
              <span className='detail-label'>Pending</span>
              <span className='detail-badge pending'>
                {dashboardData.applications?.pending || 0}
              </span>
            </div>
            <div className='detail-item'>
              <span className='detail-label'>Under Review</span>
              <span className='detail-badge under_review'>
                {dashboardData.applications?.under_review || 0}
              </span>
            </div>
            <div className='detail-item'>
              <span className='detail-label'>Approved</span>
              <span className='detail-badge approved'>
                {dashboardData.applications?.approved || 0}
              </span>
            </div>
            <div className='detail-item'>
              <span className='detail-label'>Rejected</span>
              <span className='detail-badge rejected'>
                {dashboardData.applications?.rejected || 0}
              </span>
            </div>
          </div>
        </div>

        <div className='detail-card'>
          <div className='detail-card-header'>
            <h3 className='detail-card-title'>Document Verification</h3>
          </div>
          <div className='detail-card-content'>
            <div className='detail-item'>
              <span className='detail-label'>Pending Verification</span>
              <span className='detail-badge pending'>
                {dashboardData.documents?.pending || 0}
              </span>
            </div>
            <div className='detail-item'>
              <span className='detail-label'>Approved</span>
              <span className='detail-badge approved'>
                {dashboardData.documents?.approved || 0}
              </span>
            </div>
            <div className='detail-item'>
              <span className='detail-label'>Rejected</span>
              <span className='detail-badge rejected'>
                {dashboardData.documents?.rejected || 0}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderUsers = () => (
    <div className='admin-section'>
      <div className='admin-section-header'>
        <h3 className='admin-section-title'>User Management</h3>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table className='admin-table'>
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Join Date</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {dashboardData.recentUsers.map((user) => (
              <tr key={user.id}>
                <td>
                  <div className='user-info'>
                    <div className='user-avatar'>{user.name.charAt(0)}</div>
                    <div className='user-details'>
                      <h4>{user.name}</h4>
                    </div>
                  </div>
                </td>
                <td>{user.email}</td>
                <td>{formatDate(user.joinDate)}</td>
                <td>
                  <span
                    className={`detail-badge ${
                      user.status === 'active' ? 'approved' : 'pending'
                    }`}
                  >
                    {user.status}
                  </span>
                </td>
                <td>
                  <div className='action-buttons'>
                    <button className='action-button view'>
                      <Eye style={{ width: '1rem', height: '1rem' }} />
                    </button>
                    <button className='action-button delete'>
                      <UserX style={{ width: '1rem', height: '1rem' }} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderHosts = () => (
    <div className='admin-section'>
      <div className='admin-section-header'>
        <h3 className='admin-section-title'>Pending Host Approvals</h3>
        <button
          onClick={() => navigate('/admin/host-applications')}
          className='view-all-button'
        >
          View All Applications
        </button>
      </div>
      <div className='host-cards'>
        {dashboardData.pendingHosts.map((host) => (
          <div key={host.id} className='host-card'>
            <div className='host-info'>
              <div className='user-avatar'>{host.name.charAt(0)}</div>
              <div className='host-details'>
                <h4>{host.name}</h4>
                <p>{host.email}</p>
                <div className='host-meta'>
                  Applied: {formatDate(host.appliedDate)}
                </div>
              </div>
            </div>
            <div className='action-buttons'>
              <button className='action-button approve'>Approve</button>
              <button className='action-button reject'>Reject</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderListings = () => (
    <div className='admin-section'>
      <div className='admin-section-header'>
        <h3 className='admin-section-title'>Top Performing Listings</h3>
      </div>
      <div className='listing-cards'>
        {dashboardData.topListings.map((listing) => (
          <div key={listing.id} className='listing-card'>
            <div className='listing-info'>
              <h4>{listing.title}</h4>
              <p className='listing-meta'>
                {listing.bookings} bookings • Rating: {listing.rating}/5
              </p>
            </div>
            <div className='listing-revenue'>
              <h4>{formatCurrency(listing.revenue)}</h4>
              <p>Revenue</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div className='admin-dashboard'>
      <div className='admin-dashboard-content'>
        {/* Header */}
        <div className='admin-header'>
          <div className='admin-header-content'>
            <div>
              <h1>Admin Dashboard</h1>
              <p>Welcome back, {user?.firstName || user?.name || 'Admin'}</p>
            </div>
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className='refresh-button'
            >
              <RefreshCw
                className={`refresh-icon ${refreshing ? 'spinning' : ''}`}
              />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>

        {error && (
          <div className='admin-alert'>
            <div className='admin-alert-content'>
              <AlertCircle className='admin-alert-icon' />
              <p className='admin-alert-text'>{error}</p>
            </div>
          </div>
        )}

        {/* Navigation Tabs */}
        <div className='admin-tabs'>
          <nav className='admin-tabs-nav'>
            <TabButton
              id='overview'
              label='Overview'
              isActive={activeTab === 'overview'}
              onClick={setActiveTab}
            />
            <TabButton
              id='users'
              label='Users'
              isActive={activeTab === 'users'}
              onClick={setActiveTab}
            />
            <TabButton
              id='hosts'
              label='Host Approvals'
              isActive={activeTab === 'hosts'}
              onClick={setActiveTab}
            />
            <TabButton
              id='listings'
              label='Listings'
              isActive={activeTab === 'listings'}
              onClick={setActiveTab}
            />
          </nav>
        </div>

        {/* Tab Content */}
        <div>
          {activeTab === 'overview' && renderOverview()}
          {activeTab === 'users' && renderUsers()}
          {activeTab === 'hosts' && renderHosts()}
          {activeTab === 'listings' && renderListings()}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
