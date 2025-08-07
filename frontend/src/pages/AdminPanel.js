import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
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
  Shield,
  Settings,
  BarChart3,
  Search,
  Download,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  MapPin,
  Star,
  Activity,
} from 'lucide-react';

const AdminPanel = () => {
  const { user, isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  const [adminData, setAdminData] = useState({
    stats: {
      totalUsers: 0,
      totalHosts: 0,
      totalGuests: 0,
      totalListings: 0,
      activeListings: 0,
      pendingListings: 0,
      totalBookings: 0,
      totalRevenue: 0,
      pendingApprovals: 0,
      monthlyGrowth: 0,
      conversionRate: 0,
      averageBookingValue: 0,
    },
    recentUsers: [],
    pendingHosts: [],
    allUsers: [],
    allListings: [],
    recentBookings: [],
    systemHealth: {
      uptime: '99.9%',
      responseTime: '245ms',
      errorRate: '0.1%',
      activeConnections: 1247,
    },
  });

  useEffect(() => {
    if (isAdmin()) {
      fetchAdminData();
    }
  }, [isAdmin]);

  const fetchAdminData = async () => {
    try {
      setLoading(true);

      // In a real app, these would be actual API calls
      // For now, using mock data that would typically come from your backend

      const mockData = {
        stats: {
          totalUsers: 25847,
          totalHosts: 4521,
          totalGuests: 21326,
          totalListings: 12765,
          activeListings: 11234,
          pendingListings: 156,
          totalBookings: 45234,
          totalRevenue: 3847392,
          pendingApprovals: 23,
          monthlyGrowth: 15.2,
          conversionRate: 3.4,
          averageBookingValue: 287,
        },
        recentUsers: [
          {
            id: 1,
            name: 'John Smith',
            email: 'john@example.com',
            role: 'user',
            joinDate: '2024-08-01',
            status: 'active',
            isEmailConfirmed: true,
            bookings: 3,
            lastActivity: '2024-08-04',
          },
          {
            id: 2,
            name: 'Sarah Johnson',
            email: 'sarah@example.com',
            role: 'host',
            joinDate: '2024-08-02',
            status: 'pending',
            isEmailConfirmed: false,
            properties: 2,
            lastActivity: '2024-08-03',
          },
          {
            id: 3,
            name: 'Mike Wilson',
            email: 'mike@example.com',
            role: 'user',
            joinDate: '2024-08-03',
            status: 'active',
            isEmailConfirmed: true,
            bookings: 1,
            lastActivity: '2024-08-05',
          },
        ],
        pendingHosts: [
          {
            id: 1,
            name: 'Emma Davis',
            email: 'emma@example.com',
            appliedDate: '2024-08-01',
            listings: 0,
            documents: ['ID', 'Proof of Address'],
            reason: 'New host application',
          },
          {
            id: 2,
            name: 'David Brown',
            email: 'david@example.com',
            appliedDate: '2024-08-02',
            listings: 1,
            documents: ['ID', 'Business License'],
            reason: 'Host verification update',
          },
        ],
        allListings: [
          {
            id: 1,
            title: 'Luxury Beachfront Villa',
            host: 'Emma Davis',
            location: 'Miami, FL',
            status: 'active',
            bookings: 45,
            revenue: 45000,
            rating: 4.9,
            createdAt: '2024-07-15',
            lastBooked: '2024-08-03',
          },
          {
            id: 2,
            title: 'Downtown Apartment',
            host: 'John Smith',
            location: 'New York, NY',
            status: 'pending',
            bookings: 0,
            revenue: 0,
            rating: 0,
            createdAt: '2024-08-01',
            lastBooked: null,
          },
          {
            id: 3,
            title: 'Mountain Cabin Retreat',
            host: 'Sarah Johnson',
            location: 'Denver, CO',
            status: 'active',
            bookings: 32,
            revenue: 24000,
            rating: 4.7,
            createdAt: '2024-06-20',
            lastBooked: '2024-08-02',
          },
        ],
        recentBookings: [
          {
            id: 1,
            property: 'Luxury Beachfront Villa',
            guest: 'Alice Cooper',
            checkIn: '2024-08-10',
            checkOut: '2024-08-15',
            amount: 1250,
            status: 'confirmed',
            createdAt: '2024-08-05',
          },
          {
            id: 2,
            property: 'Mountain Cabin Retreat',
            guest: 'Bob Wilson',
            checkIn: '2024-08-12',
            checkOut: '2024-08-16',
            amount: 800,
            status: 'pending',
            createdAt: '2024-08-04',
          },
        ],
      };

      setAdminData(mockData);
    } catch (error) {
      console.error('Error fetching admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchAdminData();
    setTimeout(() => setRefreshing(false), 1000);
  };

  const handleApproveHost = async (hostId) => {
    try {
      // await axios.post(`/api/admin/approve-host/${hostId}`);
      console.log('Approving host:', hostId);
      // Refresh data after approval
      fetchAdminData();
    } catch (error) {
      console.error('Error approving host:', error);
    }
  };

  const handleRejectHost = async (hostId) => {
    try {
      // await axios.post(`/api/admin/reject-host/${hostId}`);
      console.log('Rejecting host:', hostId);
      fetchAdminData();
    } catch (error) {
      console.error('Error rejecting host:', error);
    }
  };

  const handleSuspendUser = async (userId) => {
    try {
      // await axios.post(`/api/admin/suspend-user/${userId}`);
      console.log('Suspending user:', userId);
      fetchAdminData();
    } catch (error) {
      console.error('Error suspending user:', error);
    }
  };

  const handleApproveListing = async (listingId) => {
    try {
      // await axios.post(`/api/admin/approve-listing/${listingId}`);
      console.log('Approving listing:', listingId);
      fetchAdminData();
    } catch (error) {
      console.error('Error approving listing:', error);
    }
  };

  // Access control
  if (!user || !isAdmin()) {
    return (
      <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
        <div className='text-center p-8'>
          <Shield className='mx-auto h-16 w-16 text-red-500 mb-4' />
          <h2 className='text-2xl font-bold text-gray-900 mb-2'>
            Access Denied
          </h2>
          <p className='text-gray-600 mb-4'>
            You don't have administrator privileges to access this panel.
          </p>
          <button
            onClick={() => window.history.back()}
            className='px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700'
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
        <div className='text-center'>
          <div className='animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4'></div>
          <p className='text-lg font-medium text-gray-900'>
            Loading Admin Panel...
          </p>
        </div>
      </div>
    );
  }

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

  const getStatusColor = (status) => {
    switch (status) {
      case 'active':
      case 'confirmed':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'suspended':
      case 'rejected':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const StatCard = ({ title, value, icon: Icon, trend, description }) => (
    <div className='bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow'>
      <div className='flex items-center justify-between'>
        <div className='flex-1'>
          <p className='text-sm font-medium text-gray-600 mb-1'>{title}</p>
          <p className='text-3xl font-bold text-gray-900 mb-1'>{value}</p>
          {trend && (
            <div className='flex items-center'>
              <TrendingUp className='h-4 w-4 text-green-500 mr-1' />
              <span className='text-sm text-green-600 font-medium'>
                +{trend}%
              </span>
              <span className='text-sm text-gray-500 ml-1'>vs last month</span>
            </div>
          )}
          {description && (
            <p className='text-xs text-gray-500 mt-1'>{description}</p>
          )}
        </div>
        <div className='h-14 w-14 bg-blue-50 rounded-xl flex items-center justify-center ml-4'>
          <Icon className='h-7 w-7 text-blue-600' />
        </div>
      </div>
    </div>
  );

  const TabButton = ({ id, label, isActive, onClick, icon: Icon }) => (
    <button
      onClick={() => onClick(id)}
      className={`flex items-center px-4 py-3 text-sm font-medium rounded-lg transition-all ${
        isActive
          ? 'bg-blue-600 text-white shadow-sm'
          : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
      }`}
    >
      <Icon className='h-4 w-4 mr-2' />
      {label}
    </button>
  );

  const renderOverview = () => (
    <div className='space-y-8'>
      {/* Stats Grid */}
      <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6'>
        <StatCard
          title='Total Users'
          value={adminData.stats.totalUsers.toLocaleString()}
          icon={Users}
          trend={adminData.stats.monthlyGrowth}
          description='Active platform users'
        />
        <StatCard
          title='Active Hosts'
          value={adminData.stats.totalHosts.toLocaleString()}
          icon={UserCheck}
          description='Verified property hosts'
        />
        <StatCard
          title='Total Listings'
          value={adminData.stats.totalListings.toLocaleString()}
          icon={Home}
          description={`${adminData.stats.activeListings} active, ${adminData.stats.pendingListings} pending`}
        />
        <StatCard
          title='Platform Revenue'
          value={formatCurrency(adminData.stats.totalRevenue)}
          icon={DollarSign}
          trend={8.5}
          description='Total platform earnings'
        />
        <StatCard
          title='Total Bookings'
          value={adminData.stats.totalBookings.toLocaleString()}
          icon={Calendar}
          description='Completed reservations'
        />
        <StatCard
          title='Conversion Rate'
          value={`${adminData.stats.conversionRate}%`}
          icon={TrendingUp}
          description='Visitor to booking rate'
        />
        <StatCard
          title='Avg Booking Value'
          value={formatCurrency(adminData.stats.averageBookingValue)}
          icon={BarChart3}
          description='Per reservation value'
        />
        <StatCard
          title='Pending Actions'
          value={adminData.stats.pendingApprovals}
          icon={AlertCircle}
          description='Requiring admin review'
        />
      </div>

      {/* System Health */}
      <div className='bg-white rounded-xl shadow-sm border border-gray-200 p-6'>
        <h3 className='text-lg font-semibold text-gray-900 mb-4 flex items-center'>
          <Activity className='h-5 w-5 mr-2 text-green-500' />
          System Health
        </h3>
        <div className='grid grid-cols-1 md:grid-cols-4 gap-4'>
          <div className='text-center p-4 bg-green-50 rounded-lg'>
            <p className='text-2xl font-bold text-green-600'>
              {adminData.systemHealth.uptime}
            </p>
            <p className='text-sm text-gray-600'>Uptime</p>
          </div>
          <div className='text-center p-4 bg-blue-50 rounded-lg'>
            <p className='text-2xl font-bold text-blue-600'>
              {adminData.systemHealth.responseTime}
            </p>
            <p className='text-sm text-gray-600'>Avg Response</p>
          </div>
          <div className='text-center p-4 bg-yellow-50 rounded-lg'>
            <p className='text-2xl font-bold text-yellow-600'>
              {adminData.systemHealth.errorRate}
            </p>
            <p className='text-sm text-gray-600'>Error Rate</p>
          </div>
          <div className='text-center p-4 bg-purple-50 rounded-lg'>
            <p className='text-2xl font-bold text-purple-600'>
              {adminData.systemHealth.activeConnections}
            </p>
            <p className='text-sm text-gray-600'>Active Users</p>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className='grid grid-cols-1 lg:grid-cols-2 gap-6'>
        <div className='bg-white rounded-xl shadow-sm border border-gray-200 p-6'>
          <h3 className='text-lg font-semibold text-gray-900 mb-4'>
            Recent Bookings
          </h3>
          <div className='space-y-4'>
            {adminData.recentBookings.map((booking) => (
              <div
                key={booking.id}
                className='flex items-center justify-between p-3 bg-gray-50 rounded-lg'
              >
                <div className='flex items-center'>
                  <CreditCard className='h-5 w-5 text-gray-400 mr-3' />
                  <div>
                    <p className='text-sm font-medium text-gray-900'>
                      {booking.property}
                    </p>
                    <p className='text-xs text-gray-500'>
                      Guest: {booking.guest}
                    </p>
                  </div>
                </div>
                <div className='text-right'>
                  <p className='text-sm font-medium text-gray-900'>
                    {formatCurrency(booking.amount)}
                  </p>
                  <span
                    className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(
                      booking.status
                    )}`}
                  >
                    {booking.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className='bg-white rounded-xl shadow-sm border border-gray-200 p-6'>
          <h3 className='text-lg font-semibold text-gray-900 mb-4'>
            Recent Users
          </h3>
          <div className='space-y-4'>
            {adminData.recentUsers.slice(0, 4).map((user) => (
              <div
                key={user.id}
                className='flex items-center justify-between p-3 bg-gray-50 rounded-lg'
              >
                <div className='flex items-center'>
                  <div className='h-10 w-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center mr-3'>
                    <span className='text-sm font-medium text-white'>
                      {user.name.charAt(0)}
                    </span>
                  </div>
                  <div>
                    <p className='text-sm font-medium text-gray-900'>
                      {user.name}
                    </p>
                    <p className='text-xs text-gray-500'>{user.email}</p>
                  </div>
                </div>
                <span
                  className={`inline-flex px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(
                    user.status
                  )}`}
                >
                  {user.role}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  const renderUsers = () => (
    <div className='space-y-6'>
      {/* Search and Filters */}
      <div className='bg-white rounded-xl shadow-sm border border-gray-200 p-6'>
        <div className='flex flex-col sm:flex-row gap-4'>
          <div className='flex-1 relative'>
            <Search className='absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400' />
            <input
              type='text'
              placeholder='Search users by name or email...'
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className='w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent'
            />
          </div>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className='px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent'
          >
            <option value='all'>All Status</option>
            <option value='active'>Active</option>
            <option value='pending'>Pending</option>
            <option value='suspended'>Suspended</option>
          </select>
          <button className='px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center'>
            <Download className='h-4 w-4 mr-2' />
            Export
          </button>
        </div>
      </div>

      {/* Users Table */}
      <div className='bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden'>
        <div className='px-6 py-4 border-b border-gray-200'>
          <h3 className='text-lg font-semibold text-gray-900'>
            User Management
          </h3>
        </div>
        <div className='overflow-x-auto'>
          <table className='min-w-full divide-y divide-gray-200'>
            <thead className='bg-gray-50'>
              <tr>
                <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                  User
                </th>
                <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                  Role
                </th>
                <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                  Status
                </th>
                <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                  Activity
                </th>
                <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className='bg-white divide-y divide-gray-200'>
              {adminData.recentUsers.map((user) => (
                <tr key={user.id} className='hover:bg-gray-50'>
                  <td className='px-6 py-4 whitespace-nowrap'>
                    <div className='flex items-center'>
                      <div className='h-10 w-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center'>
                        <span className='text-sm font-medium text-white'>
                          {user.name.charAt(0)}
                        </span>
                      </div>
                      <div className='ml-4'>
                        <div className='text-sm font-medium text-gray-900'>
                          {user.name}
                        </div>
                        <div className='text-sm text-gray-500'>
                          {user.email}
                        </div>
                        <div className='text-xs text-gray-400'>
                          Joined {formatDate(user.joinDate)}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className='px-6 py-4 whitespace-nowrap'>
                    <span className='inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800'>
                      {user.role}
                    </span>
                  </td>
                  <td className='px-6 py-4 whitespace-nowrap'>
                    <div className='flex flex-col'>
                      <span
                        className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                          user.status
                        )}`}
                      >
                        {user.status}
                      </span>
                      {!user.isEmailConfirmed && (
                        <span className='text-xs text-red-500 mt-1'>
                          Email not verified
                        </span>
                      )}
                    </div>
                  </td>
                  <td className='px-6 py-4 whitespace-nowrap text-sm text-gray-500'>
                    <div>
                      <div>Last seen: {formatDate(user.lastActivity)}</div>
                      <div className='text-xs'>
                        {user.bookings
                          ? `${user.bookings} bookings`
                          : user.properties
                          ? `${user.properties} properties`
                          : 'No activity'}
                      </div>
                    </div>
                  </td>
                  <td className='px-6 py-4 whitespace-nowrap text-sm font-medium'>
                    <div className='flex space-x-2'>
                      <button className='text-blue-600 hover:text-blue-900 p-1'>
                        <Eye className='h-4 w-4' />
                      </button>
                      <button
                        onClick={() => handleSuspendUser(user.id)}
                        className='text-red-600 hover:text-red-900 p-1'
                      >
                        <UserX className='h-4 w-4' />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderHosts = () => (
    <div className='space-y-6'>
      <div className='bg-white rounded-xl shadow-sm border border-gray-200 p-6'>
        <h3 className='text-lg font-semibold text-gray-900 mb-4 flex items-center'>
          <Clock className='h-5 w-5 mr-2 text-yellow-500' />
          Pending Host Approvals ({adminData.pendingHosts.length})
        </h3>
        <div className='space-y-4'>
          {adminData.pendingHosts.map((host) => (
            <div
              key={host.id}
              className='border border-gray-200 rounded-lg p-6'
            >
              <div className='flex items-start justify-between'>
                <div className='flex items-start'>
                  <div className='h-12 w-12 bg-gradient-to-r from-green-500 to-blue-500 rounded-full flex items-center justify-center mr-4'>
                    <span className='text-sm font-medium text-white'>
                      {host.name.charAt(0)}
                    </span>
                  </div>
                  <div className='flex-1'>
                    <h4 className='text-lg font-medium text-gray-900'>
                      {host.name}
                    </h4>
                    <p className='text-sm text-gray-600'>{host.email}</p>
                    <p className='text-xs text-gray-500 mt-1'>
                      Applied: {formatDate(host.appliedDate)} • {host.reason}
                    </p>
                    <div className='mt-2'>
                      <p className='text-sm text-gray-600'>
                        Documents submitted:
                      </p>
                      <div className='flex flex-wrap gap-2 mt-1'>
                        {host.documents.map((doc, index) => (
                          <span
                            key={index}
                            className='inline-flex items-center px-2 py-1 text-xs bg-green-100 text-green-800 rounded-md'
                          >
                            <CheckCircle className='h-3 w-3 mr-1' />
                            {doc}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
                <div className='flex space-x-2 ml-4'>
                  <button
                    onClick={() => handleApproveHost(host.id)}
                    className='px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 flex items-center'
                  >
                    <CheckCircle className='h-4 w-4 mr-1' />
                    Approve
                  </button>
                  <button
                    onClick={() => handleRejectHost(host.id)}
                    className='px-4 py-2 bg-red-600 text-white text-sm font-medium rounded-lg hover:bg-red-700 flex items-center'
                  >
                    <XCircle className='h-4 w-4 mr-1' />
                    Reject
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderListings = () => (
    <div className='space-y-6'>
      <div className='bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden'>
        <div className='px-6 py-4 border-b border-gray-200'>
          <h3 className='text-lg font-semibold text-gray-900'>
            Property Listings
          </h3>
        </div>
        <div className='overflow-x-auto'>
          <table className='min-w-full divide-y divide-gray-200'>
            <thead className='bg-gray-50'>
              <tr>
                <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                  Property
                </th>
                <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                  Host
                </th>
                <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                  Status
                </th>
                <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                  Performance
                </th>
                <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className='bg-white divide-y divide-gray-200'>
              {adminData.allListings.map((listing) => (
                <tr key={listing.id} className='hover:bg-gray-50'>
                  <td className='px-6 py-4 whitespace-nowrap'>
                    <div className='flex items-center'>
                      <Building className='h-10 w-10 text-gray-400 mr-3' />
                      <div>
                        <div className='text-sm font-medium text-gray-900'>
                          {listing.title}
                        </div>
                        <div className='text-sm text-gray-500 flex items-center'>
                          <MapPin className='h-3 w-3 mr-1' />
                          {listing.location}
                        </div>
                        <div className='text-xs text-gray-400'>
                          Created {formatDate(listing.createdAt)}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className='px-6 py-4 whitespace-nowrap'>
                    <div className='text-sm font-medium text-gray-900'>
                      {listing.host}
                    </div>
                  </td>
                  <td className='px-6 py-4 whitespace-nowrap'>
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                        listing.status
                      )}`}
                    >
                      {listing.status}
                    </span>
                  </td>
                  <td className='px-6 py-4 whitespace-nowrap'>
                    <div className='text-sm text-gray-900'>
                      <div className='flex items-center'>
                        <span className='mr-2'>
                          {listing.bookings} bookings
                        </span>
                        {listing.rating > 0 && (
                          <div className='flex items-center'>
                            <Star className='h-3 w-3 text-yellow-400 mr-1' />
                            <span>{listing.rating}</span>
                          </div>
                        )}
                      </div>
                      <div className='text-xs text-gray-500'>
                        Revenue: {formatCurrency(listing.revenue)}
                      </div>
                      {listing.lastBooked && (
                        <div className='text-xs text-gray-400'>
                          Last booked: {formatDate(listing.lastBooked)}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className='px-6 py-4 whitespace-nowrap text-sm font-medium'>
                    <div className='flex space-x-2'>
                      <button className='text-blue-600 hover:text-blue-900 p-1'>
                        <Eye className='h-4 w-4' />
                      </button>
                      {listing.status === 'pending' && (
                        <button
                          onClick={() => handleApproveListing(listing.id)}
                          className='text-green-600 hover:text-green-900 p-1'
                        >
                          <CheckCircle className='h-4 w-4' />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );

  const renderSettings = () => (
    <div className='space-y-6'>
      <div className='bg-white rounded-xl shadow-sm border border-gray-200 p-6'>
        <h3 className='text-lg font-semibold text-gray-900 mb-6'>
          Platform Settings
        </h3>

        <div className='space-y-6'>
          {/* Commission Settings */}
          <div className='border-b border-gray-200 pb-6'>
            <h4 className='text-md font-medium text-gray-900 mb-4'>
              Commission & Fees
            </h4>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-2'>
                  Host Commission (%)
                </label>
                <input
                  type='number'
                  defaultValue='15'
                  className='w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent'
                />
              </div>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-2'>
                  Guest Service Fee (%)
                </label>
                <input
                  type='number'
                  defaultValue='3'
                  className='w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-transparent'
                />
              </div>
            </div>
          </div>

          {/* Approval Settings */}
          <div className='border-b border-gray-200 pb-6'>
            <h4 className='text-md font-medium text-gray-900 mb-4'>
              Approval Settings
            </h4>
            <div className='space-y-4'>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-sm font-medium text-gray-900'>
                    Auto-approve listings
                  </p>
                  <p className='text-sm text-gray-500'>
                    Automatically approve new property listings
                  </p>
                </div>
                <button className='relative inline-flex h-6 w-11 items-center rounded-full bg-gray-200 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2'>
                  <span className='inline-block h-4 w-4 transform rounded-full bg-white transition-transform translate-x-1' />
                </button>
              </div>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-sm font-medium text-gray-900'>
                    Require host verification
                  </p>
                  <p className='text-sm text-gray-500'>
                    Require document verification for new hosts
                  </p>
                </div>
                <button className='relative inline-flex h-6 w-11 items-center rounded-full bg-blue-600 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2'>
                  <span className='inline-block h-4 w-4 transform rounded-full bg-white transition-transform translate-x-6' />
                </button>
              </div>
            </div>
          </div>

          {/* Email Settings */}
          <div className='border-b border-gray-200 pb-6'>
            <h4 className='text-md font-medium text-gray-900 mb-4'>
              Email Notifications
            </h4>
            <div className='space-y-4'>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-sm font-medium text-gray-900'>
                    Send booking confirmations
                  </p>
                  <p className='text-sm text-gray-500'>
                    Automatically send booking confirmation emails
                  </p>
                </div>
                <button className='relative inline-flex h-6 w-11 items-center rounded-full bg-blue-600 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2'>
                  <span className='inline-block h-4 w-4 transform rounded-full bg-white transition-transform translate-x-6' />
                </button>
              </div>
              <div className='flex items-center justify-between'>
                <div>
                  <p className='text-sm font-medium text-gray-900'>
                    Weekly reports to hosts
                  </p>
                  <p className='text-sm text-gray-500'>
                    Send weekly performance reports to hosts
                  </p>
                </div>
                <button className='relative inline-flex h-6 w-11 items-center rounded-full bg-blue-600 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2'>
                  <span className='inline-block h-4 w-4 transform rounded-full bg-white transition-transform translate-x-6' />
                </button>
              </div>
            </div>
          </div>

          {/* System Maintenance */}
          <div>
            <h4 className='text-md font-medium text-gray-900 mb-4'>
              System Maintenance
            </h4>
            <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
              <button className='p-4 border border-gray-300 rounded-lg hover:bg-gray-50 text-left'>
                <div className='flex items-center'>
                  <RefreshCw className='h-5 w-5 text-blue-600 mr-3' />
                  <div>
                    <p className='text-sm font-medium text-gray-900'>
                      Clear Cache
                    </p>
                    <p className='text-xs text-gray-500'>
                      Clear system cache and temporary files
                    </p>
                  </div>
                </div>
              </button>
              <button className='p-4 border border-gray-300 rounded-lg hover:bg-gray-50 text-left'>
                <div className='flex items-center'>
                  <Download className='h-5 w-5 text-green-600 mr-3' />
                  <div>
                    <p className='text-sm font-medium text-gray-900'>
                      Export Data
                    </p>
                    <p className='text-xs text-gray-500'>
                      Export platform data for backup
                    </p>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>

        <div className='mt-8 pt-6 border-t border-gray-200'>
          <div className='flex justify-end space-x-3'>
            <button className='px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50'>
              Reset to Defaults
            </button>
            <button className='px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700'>
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className='min-h-screen bg-gray-50'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {/* Header */}
        <div className='mb-8'>
          <div className='flex items-center justify-between'>
            <div>
              <h1 className='text-3xl font-bold text-gray-900 flex items-center'>
                <Shield className='h-8 w-8 mr-3 text-blue-600' />
                Admin Panel
              </h1>
              <p className='mt-2 text-gray-600'>
                Welcome back, {user?.name || 'Administrator'}. Manage your
                platform from here.
              </p>
            </div>
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className='flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50'
            >
              <RefreshCw
                className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`}
              />
              {refreshing ? 'Refreshing...' : 'Refresh Data'}
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className='mb-8'>
          <nav className='flex flex-wrap gap-2'>
            <TabButton
              id='overview'
              label='Overview'
              icon={BarChart3}
              isActive={activeTab === 'overview'}
              onClick={setActiveTab}
            />
            <TabButton
              id='users'
              label='Users'
              icon={Users}
              isActive={activeTab === 'users'}
              onClick={setActiveTab}
            />
            <TabButton
              id='hosts'
              label='Host Approvals'
              icon={UserCheck}
              isActive={activeTab === 'hosts'}
              onClick={setActiveTab}
            />
            <TabButton
              id='listings'
              label='Listings'
              icon={Home}
              isActive={activeTab === 'listings'}
              onClick={setActiveTab}
            />
            <TabButton
              id='settings'
              label='Settings'
              icon={Settings}
              isActive={activeTab === 'settings'}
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
          {activeTab === 'settings' && renderSettings()}
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
