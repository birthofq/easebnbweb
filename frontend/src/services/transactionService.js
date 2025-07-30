import axios from 'axios';

// Base API configuration
const API_BASE_URL = '/api/transactions';

// Helper function to handle API errors
const handleApiError = (error) => {
  if (error.response) {
    // Server responded with error status
    return {
      success: false,
      error: error.response.data?.message || 'Server error occurred',
      status: error.response.status,
    };
  } else if (error.request) {
    // Request was made but no response received
    return {
      success: false,
      error: 'Network error - please check your connection',
    };
  } else {
    // Something else happened
    return {
      success: false,
      error: error.message || 'An unexpected error occurred',
    };
  }
};

// Helper function to build query string
const buildQueryString = (params) => {
  const searchParams = new URLSearchParams();
  Object.keys(params).forEach((key) => {
    if (
      params[key] !== undefined &&
      params[key] !== null &&
      params[key] !== ''
    ) {
      searchParams.append(key, params[key]);
    }
  });
  return searchParams.toString();
};

export const transactionService = {
  /**
   * Get payment receipts for current user
   * @param {Object} options - Query options
   * @param {number} options.page - Page number (default: 1)
   * @param {number} options.limit - Items per page (default: 10)
   * @param {string} options.status - Transaction status (default: 'completed')
   * @returns {Promise<Object>} Response with receipts and pagination
   */
  getReceipts: async (options = {}) => {
    try {
      const { page = 1, limit = 10, status = 'completed' } = options;
      const queryString = buildQueryString({ page, limit, status });

      const response = await axios.get(
        `${API_BASE_URL}/receipts?${queryString}`
      );

      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return handleApiError(error);
    }
  },

  /**
   * Get single receipt by receipt number
   * @param {string} receiptNumber - Receipt number to fetch
   * @returns {Promise<Object>} Response with receipt data
   */
  getReceiptByNumber: async (receiptNumber) => {
    try {
      if (!receiptNumber) {
        return {
          success: false,
          error: 'Receipt number is required',
        };
      }

      const response = await axios.get(
        `${API_BASE_URL}/receipts/${receiptNumber}`
      );

      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return handleApiError(error);
    }
  },

  /**
   * Get booking history for current user
   * @param {Object} options - Query options
   * @param {number} options.page - Page number (default: 1)
   * @param {number} options.limit - Items per page (default: 20)
   * @param {string} options.type - Transaction type filter
   * @param {string} options.status - Transaction status filter
   * @returns {Promise<Object>} Response with booking history and pagination
   */
  getBookingHistory: async (options = {}) => {
    try {
      const { page = 1, limit = 20, type, status } = options;
      const queryString = buildQueryString({ page, limit, type, status });

      const response = await axios.get(
        `${API_BASE_URL}/booking-history?${queryString}`
      );

      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return handleApiError(error);
    }
  },

  /**
   * Get earnings/spending summary for current user
   * @param {Object} options - Query options
   * @param {string} options.startDate - Start date for filtering (YYYY-MM-DD)
   * @param {string} options.endDate - End date for filtering (YYYY-MM-DD)
   * @param {number} options.year - Year for monthly breakdown
   * @returns {Promise<Object>} Response with earnings or spending data
   */
  getEarnings: async (options = {}) => {
    try {
      const { startDate, endDate, year } = options;
      const queryString = buildQueryString({ startDate, endDate, year });

      const response = await axios.get(
        `${API_BASE_URL}/earnings?${queryString}`
      );

      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return handleApiError(error);
    }
  },

  /**
   * Get detailed transaction by transaction ID
   * @param {string} transactionId - Transaction ID to fetch
   * @returns {Promise<Object>} Response with transaction details
   */
  getTransactionById: async (transactionId) => {
    try {
      if (!transactionId) {
        return {
          success: false,
          error: 'Transaction ID is required',
        };
      }

      const response = await axios.get(`${API_BASE_URL}/${transactionId}`);

      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return handleApiError(error);
    }
  },

  /**
   * Get transactions for a specific booking
   * @param {string} bookingId - Booking ID to fetch transactions for
   * @returns {Promise<Object>} Response with booking transactions
   */
  getBookingTransactions: async (bookingId) => {
    try {
      if (!bookingId) {
        return {
          success: false,
          error: 'Booking ID is required',
        };
      }

      const response = await axios.get(
        `${API_BASE_URL}/booking/${bookingId}/transactions`
      );

      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return handleApiError(error);
    }
  },

  /**
   * Get host earnings summary with date range
   * @param {Object} dateRange - Date range options
   * @param {string} dateRange.startDate - Start date (YYYY-MM-DD)
   * @param {string} dateRange.endDate - End date (YYYY-MM-DD)
   * @param {number} year - Year for monthly breakdown
   * @returns {Promise<Object>} Host earnings data
   */
  getHostEarnings: async ({ startDate, endDate, year } = {}) => {
    return transactionService.getEarnings({ startDate, endDate, year });
  },

  /**
   * Get guest spending summary with date range
   * @param {Object} dateRange - Date range options
   * @param {string} dateRange.startDate - Start date (YYYY-MM-DD)
   * @param {string} dateRange.endDate - End date (YYYY-MM-DD)
   * @param {number} year - Year for monthly breakdown
   * @returns {Promise<Object>} Guest spending data
   */
  getGuestSpending: async ({ startDate, endDate, year } = {}) => {
    return transactionService.getEarnings({ startDate, endDate, year });
  },

  /**
   * Get completed transactions only
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Completed transactions
   */
  getCompletedTransactions: async (options = {}) => {
    return transactionService.getBookingHistory({
      ...options,
      status: 'completed',
    });
  },

  /**
   * Get pending transactions only
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Pending transactions
   */
  getPendingTransactions: async (options = {}) => {
    return transactionService.getBookingHistory({
      ...options,
      status: 'pending',
    });
  },

  /**
   * Get refunded transactions only
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Refunded transactions
   */
  getRefundedTransactions: async (options = {}) => {
    return transactionService.getBookingHistory({
      ...options,
      status: 'refunded',
    });
  },

  /**
   * Get payment transactions only
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Payment transactions
   */
  getPaymentTransactions: async (options = {}) => {
    return transactionService.getBookingHistory({
      ...options,
      type: 'payment',
    });
  },

  /**
   * Get refund transactions only
   * @param {Object} options - Query options
   * @returns {Promise<Object>} Refund transactions
   */
  getRefundTransactions: async (options = {}) => {
    return transactionService.getBookingHistory({
      ...options,
      type: 'refund',
    });
  },

  /**
   * Get current year earnings/spending
   * @returns {Promise<Object>} Current year data
   */
  getCurrentYearEarnings: async () => {
    const currentYear = new Date().getFullYear();
    return transactionService.getEarnings({ year: currentYear });
  },

  /**
   * Get last 30 days earnings/spending
   * @returns {Promise<Object>} Last 30 days data
   */
  getLast30DaysEarnings: async () => {
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split('T')[0];

    return transactionService.getEarnings({ startDate, endDate });
  },

  /**
   * Get last 7 days earnings/spending
   * @returns {Promise<Object>} Last 7 days data
   */
  getLast7DaysEarnings: async () => {
    const endDate = new Date().toISOString().split('T')[0];
    const startDate = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split('T')[0];

    return transactionService.getEarnings({ startDate, endDate });
  },
};

// Export individual functions for convenience
export const {
  getReceipts,
  getReceiptByNumber,
  getBookingHistory,
  getEarnings,
  getTransactionById,
  getBookingTransactions,
  getHostEarnings,
  getGuestSpending,
  getCompletedTransactions,
  getPendingTransactions,
  getRefundedTransactions,
  getPaymentTransactions,
  getRefundTransactions,
  getCurrentYearEarnings,
  getLast30DaysEarnings,
  getLast7DaysEarnings,
} = transactionService;

export default transactionService;
