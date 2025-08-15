import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Plus,
  Filter,
  MoreVertical,
  Edit3,
  Trash2,
  Shield,
  ShieldOff,
  Mail,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  UserX,
  Download,
  AlertCircle,
  CheckCircle,
  Lock,
  Unlock,
  Users,
  Activity,
  TrendingUp,
  Star,
} from 'lucide-react';

// API Service for User Management
const userManagementAPI = {
  // Get all users with filtering and pagination
  getUsers: async (params = {}) => {
    try {
      const queryParams = new URLSearchParams();

      // Add pagination params
      if (params.page) queryParams.append('page', params.page);
      if (params.limit) queryParams.append('limit', params.limit);

      // Add filter params
      if (params.role && params.role !== 'all')
        queryParams.append('role', params.role);
      if (params.verificationStatus && params.verificationStatus !== 'all')
        queryParams.append('verificationStatus', params.verificationStatus);
      if (params.search) queryParams.append('search', params.search);
      if (params.sortBy) queryParams.append('sortBy', params.sortBy);
      if (params.sortOrder) queryParams.append('sortOrder', params.sortOrder);

      // Add host filter
      if (params.isHost !== undefined)
        queryParams.append('isHost', params.isHost);

      const response = await fetch(`/api/admin/users?${queryParams}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching users:', error);
      throw error;
    }
  },

  // Get single user details
  getUserDetails: async (userId) => {
    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching user details:', error);
      throw error;
    }
  },

  // Update user status (activate/deactivate)
  updateUserStatus: async (userId, action) => {
    try {
      const response = await fetch(`/api/admin/users/${userId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        credentials: 'include',
        body: JSON.stringify({ action }),
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error updating user status:', error);
      throw error;
    }
  },

  // Get user statistics
  getUserStats: async () => {
    try {
      const response = await fetch('/api/admin/stats', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error fetching user stats:', error);
      throw error;
    }
  },
};

const ManageUsersPage = () => {
  // State management
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeUsers: 0,
    pendingUsers: 0,
    hostsCount: 0,
  });

  // Filter and pagination state
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [hostApplicationFilter, setHostApplicationFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalUsers, setTotalUsers] = useState(0);
  const itemsPerPage = 10;

  // Modal state
  const [selectedUser, setSelectedUser] = useState(null);
  const [showUserDetails, setShowUserDetails] = useState(false);
  const [userDetailsData, setUserDetailsData] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // Fetch users data
  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = {
        page: currentPage,
        limit: itemsPerPage,
        role: roleFilter,
        verificationStatus: statusFilter,
        search: searchTerm.trim(),
        sortBy: 'createdAt',
        sortOrder: 'desc',
      };

      // Add host filter based on hostApplicationFilter
      if (hostApplicationFilter === 'hosts_only') {
        params.isHost = true;
      } else if (hostApplicationFilter === 'non_hosts') {
        params.isHost = false;
      }

      const response = await userManagementAPI.getUsers(params);

      setUsers(response.users || []);
      setTotalPages(response.pagination?.totalPages || 1);
      setTotalUsers(response.pagination?.totalUsers || 0);
    } catch (err) {
      console.error('Error fetching users:', err);
      setError('Failed to load users. Please try again.');
      setUsers([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch user statistics
  const fetchStats = async () => {
    try {
      const response = await userManagementAPI.getUserStats();
      if (response.userStats) {
        setStats({
          totalUsers: response.userStats.totalUsers || 0,
          activeUsers: response.userStats.activeUsers || 0,
          pendingUsers: response.userStats.pendingUsers || 0,
          hostsCount: response.userStats.totalHosts || 0,
        });
      }
    } catch (err) {
      console.error('Error fetching stats:', err);
    }
  };

  // Initial data fetch
  useEffect(() => {
    fetchUsers();
  }, [currentPage, roleFilter, statusFilter, hostApplicationFilter]);

  useEffect(() => {
    fetchStats();
  }, []);

  // Search with debounce
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      if (currentPage === 1) {
        fetchUsers();
      } else {
        setCurrentPage(1);
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchTerm]);

  // Handle user actions
  const handleViewUserDetails = async (user) => {
    try {
      setSelectedUser(user);
      setDetailsLoading(true);
      setShowUserDetails(true);

      const response = await userManagementAPI.getUserDetails(user._id);
      setUserDetailsData(response);
    } catch (err) {
      console.error('Error fetching user details:', err);
      setError('Failed to load user details.');
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleUpdateUserStatus = async (userId, action) => {
    try {
      await userManagementAPI.updateUserStatus(userId, action);

      // Update local state
      setUsers(
        users.map((user) =>
          user._id === userId
            ? {
                ...user,
                isActive: action === 'activate',
                lockUntil: action === 'activate' ? null : new Date(),
              }
            : user
        )
      );

      // Show success message (you can implement a toast notification)
      console.log(`User ${action}d successfully`);

      // Refresh data
      fetchUsers();
    } catch (err) {
      console.error(`Error ${action}ing user:`, err);
      setError(`Failed to ${action} user. Please try again.`);
    }
  };

  // Helper functions to match existing codebase patterns
  const getVerificationStatusColor = (status) => {
    switch (status) {
      case 'verified':
        return 'status-verified';
      case 'pending':
        return 'status-pending';
      case 'rejected':
        return 'status-rejected';
      default:
        return 'status-default';
    }
  };

  const getRoleColor = (role) => {
    switch (role) {
      case 'admin':
        return 'role-admin';
      case 'host':
        return 'role-host';
      case 'user':
        return 'role-user';
      default:
        return 'role-default';
    }
  };

  const getHostApplicationStatusColor = (status) => {
    switch (status) {
      case 'approved':
        return 'status-verified';
      case 'pending':
        return 'status-pending';
      case 'rejected':
        return 'status-rejected';
      case 'under_review':
        return 'status-review';
      case 'not_applied':
        return 'status-default';
      default:
        return 'status-default';
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getUserStatus = (user) => {
    if (!user.isEmailConfirmed) return 'Unverified Email';
    if (user.lockUntil && new Date(user.lockUntil) > new Date())
      return 'Locked';
    if (user.loginAttempts >= 3) return 'Locked';
    if (user.verificationStatus === 'verified') return 'Active';
    return 'Pending';
  };

  const isUserLocked = (user) => {
    return (
      (user.lockUntil && new Date(user.lockUntil) > new Date()) ||
      user.loginAttempts >= 3
    );
  };

  return (
    <div className='manage-users'>
      {/* Header */}
      <div className='page-header'>
        <div className='page-header-content'>
          <div className='header-info'>
            <div className='header-icon'>
              <Users className='icon' />
            </div>
            <div className='header-text'>
              <h1>User Management</h1>
              <p>
                Manage user accounts, roles, and verification status across your
                platform
              </p>
            </div>
          </div>
          <div className='header-actions'>
            <button className='btn btn-secondary'>
              <Download className='icon' />
              Export Data
            </button>
            <button
              onClick={() => (window.location.href = '/admin/users/create')}
              className='btn btn-primary'
            >
              <Plus className='icon' />
              Add New User
            </button>
          </div>
        </div>
      </div>

      <div className='manage-users-container'>
        {/* Error Message */}
        {error && (
          <div className='error-message'>
            <div className='error-content'>
              <AlertCircle className='error-icon' />
              <div className='error-text'>
                <h3>Error</h3>
                <p>{error}</p>
              </div>
              <button onClick={() => setError(null)} className='error-close'>
                ×
              </button>
            </div>
          </div>
        )}

        {/* Stats Cards */}
        <div className='stats-grid'>
          <div className='stat-card'>
            <div className='stat-content'>
              <div className='stat-icon users'>
                <Users className='icon' />
              </div>
              <div className='stat-info'>
                <p className='stat-label'>Total Users</p>
                <p className='stat-value'>{stats.totalUsers}</p>
              </div>
            </div>
            <div className='stat-trend'>
              <TrendingUp className='trend-icon' />
            </div>
          </div>

          <div className='stat-card'>
            <div className='stat-content'>
              <div className='stat-icon active'>
                <CheckCircle className='icon' />
              </div>
              <div className='stat-info'>
                <p className='stat-label'>Active Users</p>
                <p className='stat-value'>{stats.activeUsers}</p>
              </div>
            </div>
            <div className='stat-trend'>
              <Activity className='trend-icon' />
            </div>
          </div>

          <div className='stat-card'>
            <div className='stat-content'>
              <div className='stat-icon pending'>
                <ShieldOff className='icon' />
              </div>
              <div className='stat-info'>
                <p className='stat-label'>Pending Users</p>
                <p className='stat-value'>{stats.pendingUsers}</p>
              </div>
            </div>
            <div className='stat-trend'>
              <Calendar className='trend-icon' />
            </div>
          </div>

          <div className='stat-card'>
            <div className='stat-content'>
              <div className='stat-icon hosts'>
                <Star className='icon' />
              </div>
              <div className='stat-info'>
                <p className='stat-label'>Total Hosts</p>
                <p className='stat-value'>{stats.hostsCount}</p>
              </div>
            </div>
            <div className='stat-trend'>
              <Shield className='trend-icon' />
            </div>
          </div>
        </div>

        {/* Filters and Search */}
        <div className='filters-section'>
          <div className='filters-header'>
            <div className='filters-title'>
              <Filter className='icon' />
              <h3>Filters & Search</h3>
            </div>
          </div>
          <div className='filters-content'>
            <div className='search-box'>
              <div className='search-input'>
                <Search className='search-icon' />
                <input
                  type='text'
                  placeholder='Search users by name or email...'
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
            <div className='filter-controls'>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className='filter-select'
              >
                <option value='all'>All Roles</option>
                <option value='admin'>Admin</option>
                <option value='host'>Host</option>
                <option value='user'>User</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className='filter-select'
              >
                <option value='all'>All Status</option>
                <option value='verified'>Verified</option>
                <option value='pending'>Pending</option>
                <option value='rejected'>Rejected</option>
              </select>
              <select
                value={hostApplicationFilter}
                onChange={(e) => setHostApplicationFilter(e.target.value)}
                className='filter-select'
              >
                <option value='all'>All Users</option>
                <option value='hosts_only'>Hosts Only</option>
                <option value='non_hosts'>Non-Hosts</option>
              </select>
            </div>
          </div>
        </div>

        {/* Users Table */}
        <div className='users-table-section'>
          {loading ? (
            <div className='loading-state'>
              <div className='loading-spinner'>
                <div className='spinner'></div>
                <div className='spinner-overlay'></div>
              </div>
              <p>Loading users...</p>
            </div>
          ) : (
            <>
              <div className='table-header'>
                <div className='table-title'>
                  <h3>User Directory</h3>
                  <span className='user-count'>{totalUsers} total users</span>
                </div>
              </div>
              <div className='table-container'>
                <table className='users-table'>
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th>Host Application</th>
                      <th>Last Login</th>
                      <th>Join Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.length === 0 ? (
                      <tr>
                        <td colSpan='7' className='empty-state'>
                          <div className='empty-content'>
                            <div className='empty-icon'>
                              <Users className='icon' />
                            </div>
                            <p className='empty-title'>No users found</p>
                            <p className='empty-subtitle'>
                              Try adjusting your search criteria
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      users.map((user) => (
                        <tr key={user._id} className='user-row'>
                          <td className='user-cell'>
                            <div className='user-info'>
                              <div className='user-avatar'>
                                {user.avatar ? (
                                  <img
                                    src={user.avatar}
                                    alt={`${user.firstName} ${user.lastName}`}
                                    className='avatar-image'
                                  />
                                ) : (
                                  <div className='avatar-placeholder'>
                                    <span className='avatar-initials'>
                                      {user.firstName?.charAt(0)}
                                      {user.lastName?.charAt(0)}
                                    </span>
                                  </div>
                                )}
                              </div>
                              <div className='user-details'>
                                <div className='user-name'>
                                  {user.firstName} {user.lastName}
                                </div>
                                <div className='user-email'>{user.email}</div>
                                {!user.isEmailConfirmed && (
                                  <span className='email-unverified'>
                                    Email not verified
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td>
                            <span
                              className={`role-badge ${getRoleColor(
                                user.role
                              )}`}
                            >
                              {user.role}
                            </span>
                            {user.isHost && (
                              <div className='host-indicator'>
                                <Star className='host-icon' />
                                <span>Host</span>
                              </div>
                            )}
                          </td>
                          <td>
                            <div className='status-group'>
                              <span
                                className={`status-badge ${getVerificationStatusColor(
                                  user.verificationStatus
                                )}`}
                              >
                                {getUserStatus(user)}
                              </span>
                              <span
                                className={`status-badge secondary ${getVerificationStatusColor(
                                  user.verificationStatus
                                )}`}
                              >
                                {user.verificationStatus}
                              </span>
                            </div>
                          </td>
                          <td>
                            <div className='host-application'>
                              <span
                                className={`status-badge ${getHostApplicationStatusColor(
                                  user.hostApplicationStatus
                                )}`}
                              >
                                {user.hostApplicationStatus?.replace(
                                  '_',
                                  ' '
                                ) || 'not applied'}
                              </span>
                              {user.applicationProgress &&
                                user.hostApplicationStatus !==
                                  'not_applied' && (
                                  <div className='progress-bar'>
                                    <div className='progress-track'>
                                      <div
                                        className='progress-fill'
                                        style={{
                                          width: `${
                                            user.applicationProgress || 0
                                          }%`,
                                        }}
                                      ></div>
                                    </div>
                                    <span className='progress-text'>
                                      {user.applicationProgress || 0}% complete
                                    </span>
                                  </div>
                                )}
                            </div>
                          </td>
                          <td>
                            <div className='date-info'>
                              <span className='date-value'>
                                {formatDate(user.lastLogin)}
                              </span>
                              {user.loginAttempts > 0 && (
                                <span className='login-attempts'>
                                  {user.loginAttempts} failed attempts
                                </span>
                              )}
                            </div>
                          </td>
                          <td>
                            <span className='date-value'>
                              {formatDate(user.createdAt)}
                            </span>
                          </td>
                          <td>
                            <div className='action-buttons'>
                              <button
                                onClick={() => handleViewUserDetails(user)}
                                className='action-btn view'
                                title='View Details'
                              >
                                <Eye className='icon' />
                              </button>
                              <button
                                className='action-btn edit'
                                title='Edit'
                                onClick={() =>
                                  (window.location.href = `/admin/users/${user._id}/edit`)
                                }
                              >
                                <Edit3 className='icon' />
                              </button>
                              <button
                                className='action-btn email'
                                title='Send Email'
                                onClick={() =>
                                  (window.location.href = `mailto:${user.email}`)
                                }
                              >
                                <Mail className='icon' />
                              </button>
                              {isUserLocked(user) ? (
                                <button
                                  onClick={() =>
                                    handleUpdateUserStatus(user._id, 'activate')
                                  }
                                  className='action-btn unlock'
                                  title='Unlock Account'
                                >
                                  <Unlock className='icon' />
                                </button>
                              ) : (
                                <button
                                  onClick={() =>
                                    handleUpdateUserStatus(
                                      user._id,
                                      'deactivate'
                                    )
                                  }
                                  className='action-btn lock'
                                  title='Lock Account'
                                >
                                  <Lock className='icon' />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className='pagination-section'>
                <div className='pagination-info'>
                  <p>
                    Showing{' '}
                    <span className='pagination-highlight'>
                      {(currentPage - 1) * itemsPerPage + 1}
                    </span>{' '}
                    to{' '}
                    <span className='pagination-highlight'>
                      {Math.min(currentPage * itemsPerPage, totalUsers)}
                    </span>{' '}
                    of{' '}
                    <span className='pagination-highlight'>{totalUsers}</span>{' '}
                    results
                  </p>
                </div>
                <div className='pagination-controls'>
                  <button
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className='pagination-btn'
                  >
                    <ChevronLeft className='icon' />
                  </button>
                  {[...Array(Math.min(5, totalPages))].map((_, i) => {
                    let pageNumber;
                    if (totalPages <= 5) {
                      pageNumber = i + 1;
                    } else if (currentPage <= 3) {
                      pageNumber = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNumber = totalPages - 4 + i;
                    } else {
                      pageNumber = currentPage - 2 + i;
                    }

                    return (
                      <button
                        key={pageNumber}
                        onClick={() => setCurrentPage(pageNumber)}
                        className={`pagination-btn ${
                          currentPage === pageNumber ? 'active' : ''
                        }`}
                      >
                        {pageNumber}
                      </button>
                    );
                  })}
                  <button
                    onClick={() =>
                      setCurrentPage(Math.min(totalPages, currentPage + 1))
                    }
                    disabled={currentPage === totalPages}
                    className='pagination-btn'
                  >
                    <ChevronRight className='icon' />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* User Details Modal */}
      {showUserDetails && selectedUser && (
        <div className='modal-overlay'>
          <div className='modal-container'>
            {/* Modal Header */}
            <div className='modal-header'>
              <div className='modal-header-content'>
                <div className='modal-header-icon'>
                  <Eye className='icon' />
                </div>
                <h3>User Details</h3>
              </div>
              <button
                onClick={() => {
                  setShowUserDetails(false);
                  setSelectedUser(null);
                  setUserDetailsData(null);
                }}
                className='modal-close'
              >
                <span>×</span>
              </button>
            </div>

            <div className='modal-content'>
              {detailsLoading ? (
                <div className='modal-loading'>
                  <div className='loading-spinner'>
                    <div className='spinner'></div>
                    <div className='spinner-overlay'></div>
                  </div>
                  <p>Loading user details...</p>
                </div>
              ) : userDetailsData ? (
                <div className='user-details'>
                  {/* User Profile Section */}
                  <div className='user-profile-section'>
                    <div className='user-profile'>
                      <div className='profile-avatar'>
                        {userDetailsData.user.avatar ? (
                          <img
                            src={userDetailsData.user.avatar}
                            alt={`${userDetailsData.user.firstName} ${userDetailsData.user.lastName}`}
                            className='profile-image'
                          />
                        ) : (
                          <div className='profile-placeholder'>
                            <span className='profile-initials'>
                              {userDetailsData.user.firstName?.charAt(0)}
                              {userDetailsData.user.lastName?.charAt(0)}
                            </span>
                          </div>
                        )}
                      </div>
                      <div className='profile-info'>
                        <h4 className='profile-name'>
                          {userDetailsData.user.firstName}{' '}
                          {userDetailsData.user.lastName}
                        </h4>
                        <p className='profile-email'>
                          {userDetailsData.user.email}
                        </p>
                        <div className='profile-badges'>
                          <span
                            className={`role-badge ${getRoleColor(
                              userDetailsData.user.role
                            )}`}
                          >
                            {userDetailsData.user.role}
                          </span>
                          {!userDetailsData.user.isEmailConfirmed && (
                            <span className='email-unverified'>
                              Email not verified
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Information Grid */}
                  <div className='details-grid'>
                    {/* Basic Information */}
                    <div className='detail-section'>
                      <div className='section-header'>
                        <div className='section-icon users'>
                          <Users className='icon' />
                        </div>
                        <h5>Basic Information</h5>
                      </div>
                      <div className='section-content'>
                        <div className='detail-item'>
                          <p className='detail-label'>Role</p>
                          <span
                            className={`role-badge ${getRoleColor(
                              userDetailsData.user.role
                            )}`}
                          >
                            {userDetailsData.user.role}
                          </span>
                        </div>
                        <div className='detail-item'>
                          <p className='detail-label'>Verification Status</p>
                          <span
                            className={`status-badge ${getVerificationStatusColor(
                              userDetailsData.user.verificationStatus
                            )}`}
                          >
                            {userDetailsData.user.verificationStatus}
                          </span>
                        </div>
                        <div className='detail-item'>
                          <p className='detail-label'>Account Status</p>
                          <span
                            className={`status-badge ${getVerificationStatusColor(
                              userDetailsData.user.verificationStatus
                            )}`}
                          >
                            {getUserStatus(userDetailsData.user)}
                          </span>
                        </div>
                        {userDetailsData.user.phone && (
                          <div className='detail-item'>
                            <p className='detail-label'>Phone</p>
                            <p className='detail-value'>
                              {userDetailsData.user.phone}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Host Information */}
                    <div className='detail-section'>
                      <div className='section-header'>
                        <div className='section-icon hosts'>
                          <Star className='icon' />
                        </div>
                        <h5>Host Information</h5>
                      </div>
                      <div className='section-content'>
                        <div className='detail-item'>
                          <p className='detail-label'>Is Host</p>
                          <span
                            className={`status-badge ${
                              userDetailsData.user.isHost
                                ? 'status-verified'
                                : 'status-default'
                            }`}
                          >
                            {userDetailsData.user.isHost ? 'Yes' : 'No'}
                          </span>
                        </div>
                        <div className='detail-item'>
                          <p className='detail-label'>
                            Host Application Status
                          </p>
                          <span
                            className={`status-badge ${getHostApplicationStatusColor(
                              userDetailsData.user.hostApplicationStatus
                            )}`}
                          >
                            {userDetailsData.user.hostApplicationStatus?.replace(
                              '_',
                              ' '
                            ) || 'not applied'}
                          </span>
                        </div>
                        {userDetailsData.user.applicationProgress &&
                          userDetailsData.user.hostApplicationStatus !==
                            'not_applied' && (
                            <div className='detail-item'>
                              <p className='detail-label'>
                                Application Progress
                              </p>
                              <div className='progress-detail'>
                                <div className='progress-bar large'>
                                  <div className='progress-track'>
                                    <div
                                      className='progress-fill'
                                      style={{
                                        width: `${userDetailsData.user.applicationProgress}%`,
                                      }}
                                    ></div>
                                  </div>
                                  <span className='progress-text'>
                                    {userDetailsData.user.applicationProgress}%
                                  </span>
                                </div>
                              </div>
                            </div>
                          )}
                      </div>
                    </div>

                    {/* Activity Information */}
                    <div className='detail-section'>
                      <div className='section-header'>
                        <div className='section-icon active'>
                          <Activity className='icon' />
                        </div>
                        <h5>Activity</h5>
                      </div>
                      <div className='section-content'>
                        <div className='detail-item'>
                          <p className='detail-label'>Last Login</p>
                          <p className='detail-value'>
                            {formatDate(userDetailsData.user.lastLogin)}
                          </p>
                        </div>
                        <div className='detail-item'>
                          <p className='detail-label'>Join Date</p>
                          <p className='detail-value'>
                            {formatDate(userDetailsData.user.createdAt)}
                          </p>
                        </div>
                        {userDetailsData.user.loginAttempts > 0 && (
                          <div className='detail-item'>
                            <p className='detail-label'>
                              Failed Login Attempts
                            </p>
                            <p className='detail-value error'>
                              {userDetailsData.user.loginAttempts}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Platform Stats */}
                    <div className='detail-section'>
                      <div className='section-header'>
                        <div className='section-icon pending'>
                          <TrendingUp className='icon' />
                        </div>
                        <h5>Platform Stats</h5>
                      </div>
                      <div className='section-content'>
                        {userDetailsData.stats && (
                          <>
                            <div className='detail-item'>
                              <p className='detail-label'>Properties</p>
                              <p className='detail-value large'>
                                {userDetailsData.stats.propertiesCount || 0}
                              </p>
                            </div>
                            <div className='detail-item'>
                              <p className='detail-label'>Bookings as Guest</p>
                              <p className='detail-value large'>
                                {userDetailsData.stats.bookingsAsGuest || 0}
                              </p>
                            </div>
                            <div className='detail-item'>
                              <p className='detail-label'>Bookings as Host</p>
                              <p className='detail-value large'>
                                {userDetailsData.stats.bookingsAsHost || 0}
                              </p>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Transactions Section */}
                  {userDetailsData.stats?.transactions && (
                    <div className='transactions-section'>
                      <div className='section-header'>
                        <div className='section-icon active'>
                          <TrendingUp className='icon' />
                        </div>
                        <h5>Transaction Summary</h5>
                      </div>
                      <div className='transactions-grid'>
                        <div className='transaction-item'>
                          <p className='transaction-label'>Total Spent</p>
                          <p className='transaction-value'>
                            ₦
                            {userDetailsData.stats.transactions.totalSpent?.toLocaleString() ||
                              0}
                          </p>
                        </div>
                        <div className='transaction-item'>
                          <p className='transaction-label'>Total Earned</p>
                          <p className='transaction-value'>
                            ₦
                            {userDetailsData.stats.transactions.totalEarned?.toLocaleString() ||
                              0}
                          </p>
                        </div>
                        <div className='transaction-item'>
                          <p className='transaction-label'>
                            Total Transactions
                          </p>
                          <p className='transaction-value'>
                            {userDetailsData.stats.transactions
                              .transactionCount || 0}
                          </p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className='modal-actions'>
                    <button
                      onClick={() =>
                        (window.location.href = `/admin/users/${userDetailsData.user._id}/edit`)
                      }
                      className='btn btn-primary'
                    >
                      Edit User
                    </button>
                    <button
                      onClick={() =>
                        (window.location.href = `mailto:${userDetailsData.user.email}`)
                      }
                      className='btn btn-secondary'
                    >
                      Send Email
                    </button>
                    {!userDetailsData.user.isEmailConfirmed && (
                      <button className='btn btn-success'>Verify Email</button>
                    )}
                    {isUserLocked(userDetailsData.user) ? (
                      <button
                        onClick={() => {
                          handleUpdateUserStatus(
                            userDetailsData.user._id,
                            'activate'
                          );
                          setShowUserDetails(false);
                        }}
                        className='btn btn-success'
                      >
                        Unlock Account
                      </button>
                    ) : (
                      <button
                        onClick={() => {
                          handleUpdateUserStatus(
                            userDetailsData.user._id,
                            'deactivate'
                          );
                          setShowUserDetails(false);
                        }}
                        className='btn btn-warning'
                      >
                        Lock Account
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className='modal-error'>
                  <div className='error-icon'>
                    <AlertCircle className='icon' />
                  </div>
                  <p className='error-title'>Failed to load user details.</p>
                  <p className='error-subtitle'>Please try again later.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ManageUsersPage;
