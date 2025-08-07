import { useState, useEffect } from 'react';
import {
  Calendar,
  DollarSign,
  Filter,
  Download,
  Eye,
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
} from 'lucide-react';

// Mock useAuth hook for demonstration
const useAuth = () => ({
  user: { id: '1', firstName: 'John', role: 'user' },
  isHost: () => false,
  isGuest: () => true,
});

// Mock axios for demonstration
const axios = {
  get: (url) => {
    console.log('Mock API call to:', url);
    return Promise.reject(new Error('Mock API - using fallback data'));
  },
};

const TransactionHistory = () => {
  const { user, isHost, isGuest } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedTransaction, setSelectedTransaction] = useState(null);
  const [showDetails, setShowDetails] = useState(false);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
    limit: 10,
  });

  // Filter states
  const [filters, setFilters] = useState({
    status: 'all',
    type: 'all',
    dateRange: 'all',
    startDate: '',
    endDate: '',
    searchTerm: '',
  });

  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    if (user) {
      fetchTransactions();
    }
  }, [user, pagination.currentPage, filters]);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      setError(null);

      const params = new URLSearchParams({
        page: pagination.currentPage.toString(),
        limit: pagination.limit.toString(),
      });

      // Apply filters
      if (filters.status !== 'all') {
        params.append('status', filters.status);
      }
      if (filters.type !== 'all') {
        params.append('type', filters.type);
      }
      if (filters.startDate) {
        params.append('startDate', filters.startDate);
      }
      if (filters.endDate) {
        params.append('endDate', filters.endDate);
      }
      if (filters.searchTerm) {
        params.append('search', filters.searchTerm);
      }

      const response = await axios.get(`/api/transactions?${params}`);

      if (response.data.success) {
        setTransactions(response.data.data.transactions || []);
        setPagination((prev) => ({
          ...prev,
          totalPages: response.data.data.totalPages || 1,
          totalItems: response.data.data.totalItems || 0,
        }));
      } else {
        setError(response.data.error || 'Failed to fetch transactions');
      }
    } catch (err) {
      console.error('Error fetching transactions:', err);
      setError(err.response?.data?.message || 'An unexpected error occurred');

      // Mock data for demonstration
      setTransactions([
        {
          id: '1',
          type: 'payment',
          status: 'completed',
          amount: 250.0,
          description: 'Booking Payment - Luxury Villa',
          receiptNumber: 'TXN-001',
          createdAt: new Date().toISOString(),
          paymentMethod: 'Card',
          booking: {
            propertyName: 'Luxury Villa in Miami',
            checkIn: new Date('2024-12-15').toISOString(),
            checkOut: new Date('2024-12-20').toISOString(),
          },
          fees: [
            { name: 'Base Price', amount: 200 },
            { name: 'Service Fee', amount: 30 },
            { name: 'Taxes', amount: 20 },
          ],
        },
        {
          id: '2',
          type: 'refund',
          status: 'completed',
          amount: 100.0,
          description: 'Partial Refund - Cancelled Booking',
          receiptNumber: 'TXN-002',
          createdAt: new Date(Date.now() - 86400000).toISOString(),
          paymentMethod: 'Card',
        },
        {
          id: '3',
          type: 'payment',
          status: 'pending',
          amount: 450.0,
          description: 'Booking Payment - Beach House',
          receiptNumber: 'TXN-003',
          createdAt: new Date(Date.now() - 172800000).toISOString(),
          paymentMethod: 'Card',
          booking: {
            propertyName: 'Beach House in Malibu',
            checkIn: new Date('2024-12-25').toISOString(),
            checkOut: new Date('2024-12-30').toISOString(),
          },
        },
      ]);
      setPagination((prev) => ({ ...prev, totalPages: 1, totalItems: 3 }));
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPagination((prev) => ({ ...prev, currentPage: 1 }));
  };

  const handleDateRangeChange = (range) => {
    const today = new Date();
    let startDate = '';
    let endDate = today.toISOString().split('T')[0];

    switch (range) {
      case 'today':
        startDate = endDate;
        break;
      case 'week':
        startDate = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split('T')[0];
        break;
      case 'month':
        startDate = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split('T')[0];
        break;
      case 'year':
        startDate = new Date(today.getFullYear(), 0, 1)
          .toISOString()
          .split('T')[0];
        break;
      case 'custom':
        // Don't auto-set dates for custom, let user pick
        setFilters((prev) => ({ ...prev, dateRange: range }));
        return;
      default:
        startDate = '';
        endDate = '';
    }

    setFilters((prev) => ({
      ...prev,
      dateRange: range,
      startDate,
      endDate,
    }));
  };

  const handleViewDetails = async (transaction) => {
    try {
      // Try to fetch detailed transaction info
      const response = await axios.get(`/api/transactions/${transaction.id}`);
      if (response.data.success) {
        setSelectedTransaction(response.data.data);
      } else {
        // Fallback to the basic transaction data
        setSelectedTransaction(transaction);
      }
    } catch (err) {
      console.error('Failed to fetch transaction details:', err);
      // Use the basic transaction data as fallback
      setSelectedTransaction(transaction);
    }
    setShowDetails(true);
  };

  const handleExportTransactions = async () => {
    try {
      const response = await axios.get('/api/transactions/export', {
        params: filters,
        responseType: 'blob',
      });

      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `transactions-${new Date().getTime()}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
    } catch (err) {
      console.error('Failed to export transactions:', err);
      alert('Failed to export transactions. Please try again.');
    }
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className='w-4 h-4 text-green-500' />;
      case 'pending':
        return <Clock className='w-4 h-4 text-yellow-500' />;
      case 'failed':
        return <AlertCircle className='w-4 h-4 text-red-500' />;
      case 'refunded':
        return <RefreshCw className='w-4 h-4 text-blue-500' />;
      default:
        return <Clock className='w-4 h-4 text-gray-500' />;
    }
  };

  const getTypeIcon = (type) => {
    switch (type) {
      case 'payment':
        return <ArrowUpRight className='w-4 h-4 text-red-500' />;
      case 'refund':
        return <ArrowDownLeft className='w-4 h-4 text-green-500' />;
      default:
        return <DollarSign className='w-4 h-4 text-gray-500' />;
    }
  };

  const formatAmount = (amount, type) => {
    const formatted = new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(Math.abs(amount));

    if (type === 'payment' && !isHost()) {
      return `-${formatted}`;
    } else if (type === 'refund' || (type === 'payment' && isHost())) {
      return `+${formatted}`;
    }
    return formatted;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const filteredTransactions = transactions.filter((transaction) => {
    if (filters.searchTerm) {
      const searchLower = filters.searchTerm.toLowerCase();
      return (
        transaction.description?.toLowerCase().includes(searchLower) ||
        transaction.receiptNumber?.toLowerCase().includes(searchLower) ||
        transaction.booking?.propertyName?.toLowerCase().includes(searchLower)
      );
    }
    return true;
  });

  const TransactionDetails = ({ transaction, onClose }) => (
    <div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4'>
      <div className='bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto'>
        <div className='p-6 border-b border-gray-200'>
          <div className='flex items-center justify-between'>
            <h3 className='text-xl font-semibold text-gray-900'>
              Transaction Details
            </h3>
            <button
              onClick={onClose}
              className='text-gray-400 hover:text-gray-600'
            >
              <X className='w-6 h-6' />
            </button>
          </div>
        </div>

        <div className='p-6 space-y-6'>
          <div className='flex items-center justify-between'>
            <div className='flex items-center space-x-3'>
              {getTypeIcon(transaction.type)}
              <div>
                <h4 className='font-medium text-gray-900'>
                  {transaction.description || 'Transaction'}
                </h4>
                <p className='text-sm text-gray-500'>
                  {transaction.receiptNumber}
                </p>
              </div>
            </div>
            <div className='text-right'>
              <div className='text-2xl font-bold text-gray-900'>
                {formatAmount(transaction.amount, transaction.type)}
              </div>
              <div className='flex items-center space-x-2 text-sm'>
                {getStatusIcon(transaction.status)}
                <span className='capitalize text-gray-600'>
                  {transaction.status}
                </span>
              </div>
            </div>
          </div>

          <div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
            <div className='space-y-4'>
              <h5 className='font-medium text-gray-900'>Transaction Info</h5>
              <div className='space-y-2 text-sm'>
                <div className='flex justify-between'>
                  <span className='text-gray-500'>Date:</span>
                  <span className='text-gray-900'>
                    {formatDate(transaction.createdAt)}
                  </span>
                </div>
                <div className='flex justify-between'>
                  <span className='text-gray-500'>Type:</span>
                  <span className='text-gray-900 capitalize'>
                    {transaction.type}
                  </span>
                </div>
                <div className='flex justify-between'>
                  <span className='text-gray-500'>Method:</span>
                  <span className='text-gray-900'>
                    {transaction.paymentMethod || 'Card'}
                  </span>
                </div>
              </div>
            </div>

            {transaction.booking && (
              <div className='space-y-4'>
                <h5 className='font-medium text-gray-900'>Booking Info</h5>
                <div className='space-y-2 text-sm'>
                  <div className='flex justify-between'>
                    <span className='text-gray-500'>Property:</span>
                    <span className='text-gray-900 text-right'>
                      {transaction.booking.propertyName}
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-gray-500'>Check-in:</span>
                    <span className='text-gray-900'>
                      {new Date(
                        transaction.booking.checkIn
                      ).toLocaleDateString()}
                    </span>
                  </div>
                  <div className='flex justify-between'>
                    <span className='text-gray-500'>Check-out:</span>
                    <span className='text-gray-900'>
                      {new Date(
                        transaction.booking.checkOut
                      ).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {transaction.fees && transaction.fees.length > 0 && (
            <div className='space-y-4'>
              <h5 className='font-medium text-gray-900'>Fee Breakdown</h5>
              <div className='space-y-2 text-sm'>
                {transaction.fees.map((fee, index) => (
                  <div key={index} className='flex justify-between'>
                    <span className='text-gray-500'>{fee.name}:</span>
                    <span className='text-gray-900'>
                      {new Intl.NumberFormat('en-US', {
                        style: 'currency',
                        currency: 'USD',
                      }).format(fee.amount)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className='p-6 border-t border-gray-200 bg-gray-50'>
          <button
            onClick={onClose}
            className='w-full bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-gray-800 transition-colors'
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );

  if (!user) {
    return (
      <div className='max-w-4xl mx-auto p-6'>
        <div className='text-center py-12'>
          <p className='text-gray-500'>
            Please log in to view your transaction history.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className='max-w-6xl mx-auto p-6'>
      <div className='mb-8'>
        <div className='flex items-center justify-between'>
          <div>
            <h1 className='text-3xl font-bold text-gray-900 mb-2'>
              Transaction History
            </h1>
            <p className='text-gray-600'>
              {isHost()
                ? 'Manage your earnings and payouts'
                : 'View your booking payments and refunds'}
            </p>
          </div>
          <button
            onClick={handleExportTransactions}
            className='flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors'
          >
            <Download className='w-4 h-4' />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className='bg-white rounded-xl shadow-sm border border-gray-200 mb-6'>
        <div className='p-4 border-b border-gray-200'>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className='flex items-center space-x-2 text-gray-700 hover:text-gray-900'
          >
            <Filter className='w-4 h-4' />
            <span>Filters</span>
          </button>
        </div>

        {showFilters && (
          <div className='p-4 space-y-4'>
            <div className='grid grid-cols-1 md:grid-cols-4 gap-4'>
              <div>
                <label className='block text-sm font-medium text-gray-700 mb-2'>
                  Status
                </label>
                <select
                  value={filters.status}
                  onChange={(e) => handleFilterChange('status', e.target.value)}
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent'
                >
                  <option value='all'>All Status</option>
                  <option value='completed'>Completed</option>
                  <option value='pending'>Pending</option>
                  <option value='failed'>Failed</option>
                  <option value='refunded'>Refunded</option>
                </select>
              </div>

              <div>
                <label className='block text-sm font-medium text-gray-700 mb-2'>
                  Type
                </label>
                <select
                  value={filters.type}
                  onChange={(e) => handleFilterChange('type', e.target.value)}
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent'
                >
                  <option value='all'>All Types</option>
                  <option value='payment'>Payments</option>
                  <option value='refund'>Refunds</option>
                </select>
              </div>

              <div>
                <label className='block text-sm font-medium text-gray-700 mb-2'>
                  Date Range
                </label>
                <select
                  value={filters.dateRange}
                  onChange={(e) => handleDateRangeChange(e.target.value)}
                  className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent'
                >
                  <option value='all'>All Time</option>
                  <option value='today'>Today</option>
                  <option value='week'>Last 7 Days</option>
                  <option value='month'>Last 30 Days</option>
                  <option value='year'>This Year</option>
                  <option value='custom'>Custom Range</option>
                </select>
              </div>

              <div>
                <label className='block text-sm font-medium text-gray-700 mb-2'>
                  Search
                </label>
                <div className='relative'>
                  <Search className='w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400' />
                  <input
                    type='text'
                    value={filters.searchTerm}
                    onChange={(e) =>
                      handleFilterChange('searchTerm', e.target.value)
                    }
                    placeholder='Search transactions...'
                    className='w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent'
                  />
                </div>
              </div>
            </div>

            {filters.dateRange === 'custom' && (
              <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                <div>
                  <label className='block text-sm font-medium text-gray-700 mb-2'>
                    Start Date
                  </label>
                  <input
                    type='date'
                    value={filters.startDate}
                    onChange={(e) =>
                      handleFilterChange('startDate', e.target.value)
                    }
                    className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent'
                  />
                </div>
                <div>
                  <label className='block text-sm font-medium text-gray-700 mb-2'>
                    End Date
                  </label>
                  <input
                    type='date'
                    value={filters.endDate}
                    onChange={(e) =>
                      handleFilterChange('endDate', e.target.value)
                    }
                    className='w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent'
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Transactions List */}
      <div className='bg-white rounded-xl shadow-sm border border-gray-200'>
        {loading ? (
          <div className='p-8 text-center'>
            <div className='animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto'></div>
            <p className='mt-2 text-gray-500'>Loading transactions...</p>
          </div>
        ) : error && filteredTransactions.length === 0 ? (
          <div className='p-8 text-center'>
            <AlertCircle className='w-8 h-8 text-red-500 mx-auto mb-2' />
            <p className='text-red-600'>{error}</p>
            <button
              onClick={fetchTransactions}
              className='mt-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700'
            >
              Try Again
            </button>
          </div>
        ) : filteredTransactions.length === 0 ? (
          <div className='p-8 text-center'>
            <DollarSign className='w-8 h-8 text-gray-400 mx-auto mb-2' />
            <p className='text-gray-500'>No transactions found</p>
          </div>
        ) : (
          <>
            <div className='overflow-x-auto'>
              <table className='w-full'>
                <thead className='bg-gray-50 border-b border-gray-200'>
                  <tr>
                    <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                      Transaction
                    </th>
                    <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                      Date
                    </th>
                    <th className='px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'>
                      Status
                    </th>
                    <th className='px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider'>
                      Amount
                    </th>
                    <th className='px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider'>
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className='bg-white divide-y divide-gray-200'>
                  {filteredTransactions.map((transaction) => (
                    <tr key={transaction.id} className='hover:bg-gray-50'>
                      <td className='px-6 py-4'>
                        <div className='flex items-center space-x-3'>
                          {getTypeIcon(transaction.type)}
                          <div>
                            <div className='font-medium text-gray-900'>
                              {transaction.description || 'Transaction'}
                            </div>
                            <div className='text-sm text-gray-500'>
                              {transaction.receiptNumber}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className='px-6 py-4 text-sm text-gray-900'>
                        {formatDate(transaction.createdAt)}
                      </td>
                      <td className='px-6 py-4'>
                        <div className='flex items-center space-x-2'>
                          {getStatusIcon(transaction.status)}
                          <span className='text-sm capitalize text-gray-900'>
                            {transaction.status}
                          </span>
                        </div>
                      </td>
                      <td className='px-6 py-4 text-right'>
                        <span
                          className={`font-medium ${
                            transaction.type === 'payment' && !isHost()
                              ? 'text-red-600'
                              : 'text-green-600'
                          }`}
                        >
                          {formatAmount(transaction.amount, transaction.type)}
                        </span>
                      </td>
                      <td className='px-6 py-4 text-center'>
                        <button
                          onClick={() => handleViewDetails(transaction)}
                          className='text-blue-600 hover:text-blue-800 p-1'
                        >
                          <Eye className='w-4 h-4' />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {pagination.totalPages > 1 && (
              <div className='px-6 py-4 border-t border-gray-200 flex items-center justify-between'>
                <div className='text-sm text-gray-500'>
                  Showing {(pagination.currentPage - 1) * pagination.limit + 1}{' '}
                  to{' '}
                  {Math.min(
                    pagination.currentPage * pagination.limit,
                    pagination.totalItems
                  )}{' '}
                  of {pagination.totalItems} transactions
                </div>
                <div className='flex items-center space-x-2'>
                  <button
                    onClick={() =>
                      setPagination((prev) => ({
                        ...prev,
                        currentPage: Math.max(1, prev.currentPage - 1),
                      }))
                    }
                    disabled={pagination.currentPage === 1}
                    className='px-3 py-1 border border-gray-300 rounded-md text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50'
                  >
                    <ChevronLeft className='w-4 h-4' />
                  </button>
                  <span className='text-sm text-gray-700'>
                    Page {pagination.currentPage} of {pagination.totalPages}
                  </span>
                  <button
                    onClick={() =>
                      setPagination((prev) => ({
                        ...prev,
                        currentPage: Math.min(
                          prev.totalPages,
                          prev.currentPage + 1
                        ),
                      }))
                    }
                    disabled={pagination.currentPage === pagination.totalPages}
                    className='px-3 py-1 border border-gray-300 rounded-md text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50'
                  >
                    <ChevronRight className='w-4 h-4' />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Transaction Details Modal */}
      {showDetails && selectedTransaction && (
        <TransactionDetails
          transaction={selectedTransaction}
          onClose={() => {
            setShowDetails(false);
            setSelectedTransaction(null);
          }}
        />
      )}
    </div>
  );
};

export default TransactionHistory;
