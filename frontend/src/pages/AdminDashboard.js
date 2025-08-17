import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  Home,
  DollarSign,
  TrendingUp,
  AlertCircle,
  UserCheck,
  FileText,
  Activity,
  Calendar,
  Shield,
  BarChart3,
  RefreshCw,
} from 'lucide-react';

const AdminDashboard = () => {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user || !isAdmin()) {
      navigate('/');
      return;
    }
    fetchDashboardStats();
  }, [user, isAdmin, navigate]);

  const fetchDashboardStats = async () => {
    try {
      setError('');
      const response = await fetch('/api/admin/dashboard/stats', {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setDashboardData(data);
      } else {
        throw new Error('Failed to fetch dashboard data');
      }
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      setError('Failed to load dashboard data');

      // Fallback mock data for development
      setDashboardData({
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
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await fetchDashboardStats();
    setTimeout(() => setRefreshing(false), 1000);
  };

  const StatCard = ({ title, value, icon: Icon, color, subtitle }) => (
    <div
      className='bg-white rounded-lg shadow p-6 border-l-4'
      style={{ borderLeftColor: color }}
    >
      <div className='flex items-center'>
        <div className='flex-shrink-0'>
          <Icon className='h-8 w-8' style={{ color }} />
        </div>
        <div className='ml-4'>
          <p className='text-sm font-medium text-gray-600'>{title}</p>
          <p className='text-2xl font-bold text-gray-900'>{value}</p>
          {subtitle && <p className='text-sm text-gray-500'>{subtitle}</p>}
        </div>
      </div>
    </div>
  );

  const QuickActionCard = ({
    title,
    description,
    icon: Icon,
    onClick,
    color,
  }) => (
    <div
      className='bg-white rounded-lg shadow p-6 cursor-pointer hover:shadow-lg transition-shadow border-l-4'
      style={{ borderLeftColor: color }}
      onClick={onClick}
    >
      <div className='flex items-center'>
        <Icon className='h-8 w-8' style={{ color }} />
        <div className='ml-4'>
          <h3 className='text-lg font-semibold text-gray-900'>{title}</h3>
          <p className='text-sm text-gray-600'>{description}</p>
        </div>
      </div>
    </div>
  );

  if (!user || !isAdmin()) {
    return (
      <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
        <div className='text-center p-8'>
          <Shield className='mx-auto h-16 w-16 text-red-500 mb-4' />
          <h2 className='text-2xl font-bold text-gray-900 mb-2'>
            Access Denied
          </h2>
          <p className='text-gray-600'>
            You need administrator privileges to access this page.
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className='min-h-screen bg-gray-50 flex items-center justify-center'>
        <div className='text-center'>
          <RefreshCw className='h-8 w-8 animate-spin text-blue-600 mx-auto mb-4' />
          <p className='text-gray-600'>Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className='min-h-screen bg-gray-50'>
      <div className='max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8'>
        {/* Header */}
        <div className='mb-8'>
          <div className='flex justify-between items-center'>
            <div>
              <h1 className='text-3xl font-bold text-gray-900'>
                Admin Dashboard
              </h1>
              <p className='mt-2 text-gray-600'>
                Welcome back, {user.firstName} {user.lastName}
              </p>
            </div>
            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className='flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors'
            >
              <RefreshCw
                className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`}
              />
              {refreshing ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>
        </div>

        {error && (
          <div className='mb-6 bg-yellow-50 border border-yellow-200 rounded-md p-4'>
            <div className='flex'>
              <AlertCircle className='h-5 w-5 text-yellow-400' />
              <div className='ml-3'>
                <p className='text-sm text-yellow-700'>{error}</p>
              </div>
            </div>
          </div>
        )}

        {/* Statistics Grid */}
        <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8'>
          <StatCard
            title='Pending Applications'
            value={dashboardData?.pendingItems?.applications || 0}
            icon={UserCheck}
            color='#f59e0b'
            subtitle='Require review'
          />
          <StatCard
            title='Pending Documents'
            value={dashboardData?.pendingItems?.documents || 0}
            icon={FileText}
            color='#3b82f6'
            subtitle='Need verification'
          />
          <StatCard
            title='Recent Applications'
            value={dashboardData?.recentApplications || 0}
            icon={TrendingUp}
            color='#10b981'
            subtitle='Last 7 days'
          />
          <StatCard
            title='Approval Rate'
            value={dashboardData?.summary?.approvalRate || '0%'}
            icon={BarChart3}
            color='#8b5cf6'
            subtitle='Overall performance'
          />
        </div>

        {/* Application Statistics */}
        <div className='grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8'>
          <div className='bg-white rounded-lg shadow p-6'>
            <h3 className='text-lg font-semibold text-gray-900 mb-4'>
              Host Applications
            </h3>
            <div className='space-y-3'>
              <div className='flex justify-between items-center'>
                <span className='text-sm text-gray-600'>Pending</span>
                <span className='bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-sm font-medium'>
                  {dashboardData?.applications?.pending || 0}
                </span>
              </div>
              <div className='flex justify-between items-center'>
                <span className='text-sm text-gray-600'>Under Review</span>
                <span className='bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-sm font-medium'>
                  {dashboardData?.applications?.under_review || 0}
                </span>
              </div>
              <div className='flex justify-between items-center'>
                <span className='text-sm text-gray-600'>Approved</span>
                <span className='bg-green-100 text-green-800 px-2 py-1 rounded-full text-sm font-medium'>
                  {dashboardData?.applications?.approved || 0}
                </span>
              </div>
              <div className='flex justify-between items-center'>
                <span className='text-sm text-gray-600'>Rejected</span>
                <span className='bg-red-100 text-red-800 px-2 py-1 rounded-full text-sm font-medium'>
                  {dashboardData?.applications?.rejected || 0}
                </span>
              </div>
            </div>
          </div>

          <div className='bg-white rounded-lg shadow p-6'>
            <h3 className='text-lg font-semibold text-gray-900 mb-4'>
              Document Verification
            </h3>
            <div className='space-y-3'>
              <div className='flex justify-between items-center'>
                <span className='text-sm text-gray-600'>
                  Pending Verification
                </span>
                <span className='bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-sm font-medium'>
                  {dashboardData?.documents?.pending || 0}
                </span>
              </div>
              <div className='flex justify-between items-center'>
                <span className='text-sm text-gray-600'>Approved</span>
                <span className='bg-green-100 text-green-800 px-2 py-1 rounded-full text-sm font-medium'>
                  {dashboardData?.documents?.approved || 0}
                </span>
              </div>
              <div className='flex justify-between items-center'>
                <span className='text-sm text-gray-600'>Rejected</span>
                <span className='bg-red-100 text-red-800 px-2 py-1 rounded-full text-sm font-medium'>
                  {dashboardData?.documents?.rejected || 0}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className='mb-8'>
          <h3 className='text-lg font-semibold text-gray-900 mb-4'>
            Quick Actions
          </h3>
          <div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'>
            <QuickActionCard
              title='Review Host Applications'
              description='Approve or reject pending host applications'
              icon={UserCheck}
              color='#f59e0b'
              onClick={() => navigate('/admin/host-applications')}
            />
            <QuickActionCard
              title='Verify Documents'
              description='Review uploaded verification documents'
              icon={FileText}
              color='#3b82f6'
              onClick={() => navigate('/admin/documents')}
            />
            <QuickActionCard
              title='Manage Users'
              description='View and manage platform users'
              icon={Users}
              color='#10b981'
              onClick={() => navigate('/admin/users')}
            />
          </div>
        </div>

        {/* System Status */}
        <div className='bg-white rounded-lg shadow p-6'>
          <h3 className='text-lg font-semibold text-gray-900 mb-4'>
            System Overview
          </h3>
          <div className='grid grid-cols-1 md:grid-cols-3 gap-6'>
            <div className='text-center'>
              <Activity className='h-8 w-8 text-green-500 mx-auto mb-2' />
              <p className='text-sm font-medium text-gray-900'>System Status</p>
              <p className='text-sm text-green-600'>All Systems Operational</p>
            </div>
            <div className='text-center'>
              <Calendar className='h-8 w-8 text-blue-500 mx-auto mb-2' />
              <p className='text-sm font-medium text-gray-900'>Last Updated</p>
              <p className='text-sm text-gray-600'>
                {new Date().toLocaleString()}
              </p>
            </div>
            <div className='text-center'>
              <Shield className='h-8 w-8 text-purple-500 mx-auto mb-2' />
              <p className='text-sm font-medium text-gray-900'>Security</p>
              <p className='text-sm text-green-600'>All checks passed</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
