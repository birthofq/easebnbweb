import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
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
} from 'lucide-react';

const AdminDashboard = () => {
  const { user, isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState({
    stats: {
      totalUsers: 0,
      totalHosts: 0,
      totalListings: 0,
      totalRevenue: 0,
      pendingApprovals: 0,
      monthlyGrowth: 0,
    },
    recentTransactions: [],
    recentUsers: [],
    pendingHosts: [],
    topListings: [],
  });

  // Mock data - In real app, this would come from API calls
  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);

        // Get earnings data
        const earningsResponse =
          await transactionService.getCurrentYearEarnings();
        const recentTransactions = await transactionService.getBookingHistory({
          limit: 10,
        });

        // Mock additional data (replace with actual API calls)
        const mockData = {
          stats: {
            totalUsers: 15847,
            totalHosts: 3421,
            totalListings: 8765,
            totalRevenue: earningsResponse.success
              ? earningsResponse.data.totalEarnings || 2847392
              : 2847392,
            pendingApprovals: 23,
            monthlyGrowth: 12.5,
          },
          recentTransactions: recentTransactions.success
            ? recentTransactions.data.transactions || []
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

        setDashboardData(mockData);
      } catch (error) {
        console.error('Error fetching dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    if (isAdmin()) {
      fetchDashboardData();
    }
  }, [isAdmin]);

  // Redirect if not admin
  if (!user || !isAdmin()) {
    return (
      <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
        <div className='text-center'>
          <AlertCircle className='mx-auto h-12 w-12 text-red-500' />
          <h2 className='mt-4 text-xl font-semibold text-gray-900'>
            Access Denied
          </h2>
          <p className='mt-2 text-gray-600'>
            You don't have permission to access this area.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
        <div className='animate-pulse'>
          <div className='text-lg font-medium text-gray-900'>
            Loading dashboard...
          </div>
        </div>
      </div>
    );
  }

  const StatCard = ({ title, value, icon: Icon, trend }) => (
    <div className='bg-white rounded-lg shadow p-6'>
      <div className='flex items-center justify-between'>
        <div>
          <p className='text-sm font-medium text-gray-600'>{title}</p>
          <p className='text-2xl font-semibold text-gray-900'>{value}</p>
          {trend && (
            <p className='text-sm text-green-600 flex items-center mt-1'>
              <TrendingUp className='h-4 w-4 mr-1' />+{trend}% this month
            </p>
          )}
        </div>
        <div className='h-12 w-12 bg-blue-50 rounded-lg flex items-center justify-center'>
          <Icon className='h-6 w-6 text-blue-600' />
        </div>
      </div>
    </div>
  );

  const TabButton = ({ id, label, isActive, onClick }) => (
    <button
      onClick={() => onClick(id)}
      className={`px-4 py-2 text-sm font-medium rounded-md transition-colors ${
        isActive
          ? 'bg-blue-100 text-blue-700'
          : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'
      }`}
    >
      {label}
    </button>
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
    <div className='space-y-6'>
      {/* Stats Grid */}
      <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
        <StatCard
          title='Total Users'
          value={dashboardData.stats.totalUsers.toLocaleString()}
          icon={Users}
          trend={dashboardData.stats.monthlyGrowth}
        />
        <StatCard
          title='Active Hosts'
          value={dashboardData.stats.totalHosts.toLocaleString()}
          icon={UserCheck}
        />
        <StatCard
          title='Total Listings'
          value={dashboardData.stats.totalListings.toLocaleString()}
          icon={Home}
        />
        <StatCard
          title='Total Revenue'
          value={formatCurrency(dashboardData.stats.totalRevenue)}
          icon={DollarSign}
        />
        <StatCard
          title='Pending Approvals'
          value={dashboardData.stats.pendingApprovals}
          icon={AlertCircle}
        />
        <StatCard
          title='This Month'
          value={formatCurrency(dashboardData.stats.totalRevenue * 0.08)}
          icon={Calendar}
        />
      </div>

      {/* Recent Activity */}
      <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
        <div className='bg-white rounded-lg shadow'>
          <div className='px-6 py-4 border-b border-gray-200'>
            <h3 className='text-lg font-medium text-gray-900'>
              Recent Transactions
            </h3>
          </div>
          <div className='p-6'>
            <div className='space-y-4'>
              {dashboardData.recentTransactions
                .slice(0, 5)
                .map((transaction, index) => (
                  <div
                    key={transaction.id || index}
                    className='flex items-center justify-between'
                  >
                    <div className='flex items-center'>
                      <CreditCard className='h-5 w-5 text-gray-400 mr-3' />
                      <div>
                        <p className='text-sm font-medium text-gray-900'>
                          Transaction #{transaction.id || `TXN-${index + 1}`}
                        </p>
                        <p className='text-sm text-gray-500'>
                          {formatDate(transaction.createdAt || new Date())}
                        </p>
                      </div>
                    </div>
                    <span className='text-sm font-medium text-green-600'>
                      {formatCurrency(
                        transaction.amount ||
                          Math.floor(Math.random() * 500) + 100
                      )}
                    </span>
                  </div>
                ))}
            </div>
          </div>
        </div>

        <div className='bg-white rounded-lg shadow'>
          <div className='px-6 py-4 border-b border-gray-200'>
            <h3 className='text-lg font-medium text-gray-900'>Recent Users</h3>
          </div>
          <div className='p-6'>
            <div className='space-y-4'>
              {dashboardData.recentUsers.map((user) => (
                <div
                  key={user.id}
                  className='flex items-center justify-between'
                >
                  <div className='flex items-center'>
                    <div className='h-8 w-8 bg-gray-300 rounded-full flex items-center justify-center mr-3'>
                      <span className='text-sm font-medium text-gray-700'>
                        {user.name.charAt(0)}
                      </span>
                    </div>
                    <div>
                      <p className='text-sm font-medium text-gray-900'>
                        {user.name}
                      </p>
                      <p className='text-sm text-gray-500'>{user.email}</p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      user.status === 'active'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}
                  >
                    {user.status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderUsers = () => (
    <div className='bg-white rounded-lg shadow'>
      <div className='px-6 py-4 border-b border-gray-200'>
        <h3 className='text-lg font-medium text-gray-900'>User Management</h3>
      </div>
      <div className='overflow-x-auto'>
        <table className='min-w-full divide-y divide-gray-200'>
          <thead className='bg-gray-50'>
            <tr>
              <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase'>
                User
              </th>
              <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase'>
                Email
              </th>
              <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase'>
                Join Date
              </th>
              <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase'>
                Status
              </th>
              <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase'>
                Actions
              </th>
            </tr>
          </thead>
          <tbody className='bg-white divide-y divide-gray-200'>
            {dashboardData.recentUsers.map((user) => (
              <tr key={user.id}>
                <td className='px-6 py-4 whitespace-nowrap'>
                  <div className='flex items-center'>
                    <div className='h-10 w-10 bg-gray-300 rounded-full flex items-center justify-center'>
                      <span className='text-sm font-medium text-gray-700'>
                        {user.name.charAt(0)}
                      </span>
                    </div>
                    <div className='ml-4'>
                      <div className='text-sm font-medium text-gray-900'>
                        {user.name}
                      </div>
                    </div>
                  </div>
                </td>
                <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-900'>
                  {user.email}
                </td>
                <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-500'>
                  {formatDate(user.joinDate)}
                </td>
                <td className='px-6 py-4 whitespace-nowrap'>
                  <span
                    className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      user.status === 'active'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}
                  >
                    {user.status}
                  </span>
                </td>
                <td className='px-6 py-4 whitespace-nowrap text-sm font-medium'>
                  <button className='text-blue-600 hover:text-blue-900 mr-4'>
                    <Eye className='h-4 w-4' />
                  </button>
                  <button className='text-red-600 hover:text-red-900'>
                    <UserX className='h-4 w-4' />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderHosts = () => (
    <div className='bg-white rounded-lg shadow'>
      <div className='px-6 py-4 border-b border-gray-200'>
        <h3 className='text-lg font-medium text-gray-900'>
          Pending Host Approvals
        </h3>
      </div>
      <div className='p-6'>
        <div className='space-y-4'>
          {dashboardData.pendingHosts.map((host) => (
            <div
              key={host.id}
              className='flex items-center justify-between p-4 bg-gray-50 rounded-lg'
            >
              <div className='flex items-center'>
                <div className='h-12 w-12 bg-gray-300 rounded-full flex items-center justify-center mr-4'>
                  <span className='text-sm font-medium text-gray-700'>
                    {host.name.charAt(0)}
                  </span>
                </div>
                <div>
                  <p className='text-sm font-medium text-gray-900'>
                    {host.name}
                  </p>
                  <p className='text-sm text-gray-500'>{host.email}</p>
                  <p className='text-xs text-gray-400'>
                    Applied: {formatDate(host.appliedDate)}
                  </p>
                </div>
              </div>
              <div className='flex space-x-2'>
                <button className='px-3 py-1 bg-green-600 text-white text-sm rounded-md hover:bg-green-700'>
                  Approve
                </button>
                <button className='px-3 py-1 bg-red-600 text-white text-sm rounded-md hover:bg-red-700'>
                  Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderListings = () => (
    <div className='bg-white rounded-lg shadow'>
      <div className='px-6 py-4 border-b border-gray-200'>
        <h3 className='text-lg font-medium text-gray-900'>
          Top Performing Listings
        </h3>
      </div>
      <div className='overflow-x-auto'>
        <table className='min-w-full divide-y divide-gray-200'>
          <thead className='bg-gray-50'>
            <tr>
              <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase'>
                Property
              </th>
              <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase'>
                Bookings
              </th>
              <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase'>
                Revenue
              </th>
              <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase'>
                Rating
              </th>
              <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase'>
                Actions
              </th>
            </tr>
          </thead>
          <tbody className='bg-white divide-y divide-gray-200'>
            {dashboardData.topListings.map((listing) => (
              <tr key={listing.id}>
                <td className='px-6 py-4 whitespace-nowrap'>
                  <div className='flex items-center'>
                    <Building className='h-8 w-8 text-gray-400 mr-3' />
                    <div className='text-sm font-medium text-gray-900'>
                      {listing.title}
                    </div>
                  </div>
                </td>
                <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-900'>
                  {listing.bookings}
                </td>
                <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-900'>
                  {formatCurrency(listing.revenue)}
                </td>
                <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-900'>
                  ⭐ {listing.rating}
                </td>
                <td className='px-6 py-4 whitespace-nowrap text-sm font-medium'>
                  <button className='text-blue-600 hover:text-blue-900'>
                    <Eye className='h-4 w-4' />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className='min-h-screen bg-gray-50'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {/* Header */}
        <div className='mb-8'>
          <h1 className='text-3xl font-bold text-gray-900'>Admin Dashboard</h1>
          <p className='mt-2 text-gray-600'>
            Welcome back, {user?.name || 'Admin'}
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className='mb-8'>
          <nav className='flex space-x-4'>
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
