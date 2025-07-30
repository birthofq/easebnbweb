import axios from 'axios';

// Base URL for booking endpoints
const BOOKING_API_BASE = '/api/bookings';

// Booking Services
export const bookingServices = {
  // ========== BOOKING CREATION ==========

  /**
   * Create a new booking
   * @param {Object} bookingData - Booking details
   * @param {string} bookingData.propertyId - Property ID
   * @param {string} bookingData.checkIn - Check-in date (ISO string)
   * @param {string} bookingData.checkOut - Check-out date (ISO string)
   * @param {number} bookingData.guests - Number of guests
   * @param {number} bookingData.totalPrice - Total booking price
   * @param {string} [bookingData.specialRequests] - Special requests
   * @returns {Promise<Object>} Created booking object
   */
  createBooking: async (bookingData) => {
    try {
      const response = await axios.post(BOOKING_API_BASE, bookingData);
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to create booking',
        details: error.response?.data,
      };
    }
  },

  // ========== BOOKING RETRIEVAL ==========

  /**
   * Get user's bookings (as a guest)
   * @returns {Promise<Object>} Array of user's bookings
   */
  getMyBookings: async () => {
    try {
      const response = await axios.get(`${BOOKING_API_BASE}/my-bookings`);
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to fetch bookings',
        details: error.response?.data,
      };
    }
  },

  /**
   * Get bookings for host's properties
   * @returns {Promise<Object>} Array of bookings for host's properties
   */
  getHostBookings: async () => {
    try {
      const response = await axios.get(`${BOOKING_API_BASE}/host-bookings`);
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to fetch host bookings',
        details: error.response?.data,
      };
    }
  },

  /**
   * Get detailed booking information with full history
   * @param {string} bookingId - Booking ID
   * @returns {Promise<Object>} Detailed booking object
   */
  getBookingDetails: async (bookingId) => {
    try {
      const response = await axios.get(
        `${BOOKING_API_BASE}/${bookingId}/details`
      );
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error.response?.data?.message || 'Failed to fetch booking details',
        details: error.response?.data,
      };
    }
  },

  // ========== HOST APPROVAL MANAGEMENT ==========

  /**
   * Get bookings pending host approval
   * @returns {Promise<Object>} Array of pending bookings
   */
  getPendingApprovalBookings: async () => {
    try {
      const response = await axios.get(`${BOOKING_API_BASE}/pending-approval`);
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error.response?.data?.message || 'Failed to fetch pending bookings',
        details: error.response?.data,
      };
    }
  },

  /**
   * Approve or reject a booking (Host only)
   * @param {string} bookingId - Booking ID
   * @param {string} action - 'approve' or 'reject'
   * @param {string} [reason] - Optional reason for rejection
   * @returns {Promise<Object>} Updated booking object
   */
  hostApprovalAction: async (bookingId, action, reason = '') => {
    try {
      const response = await axios.put(
        `${BOOKING_API_BASE}/${bookingId}/host-approval`,
        {
          action,
          reason,
        }
      );
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || `Failed to ${action} booking`,
        details: error.response?.data,
      };
    }
  },

  /**
   * Approve a booking
   * @param {string} bookingId - Booking ID
   * @returns {Promise<Object>} Updated booking object
   */
  approveBooking: async (bookingId) => {
    return bookingServices.hostApprovalAction(bookingId, 'approve');
  },

  /**
   * Reject a booking
   * @param {string} bookingId - Booking ID
   * @param {string} reason - Reason for rejection
   * @returns {Promise<Object>} Updated booking object
   */
  rejectBooking: async (bookingId, reason) => {
    return bookingServices.hostApprovalAction(bookingId, 'reject', reason);
  },

  // ========== BOOKING STATUS MANAGEMENT ==========

  /**
   * Update booking status
   * @param {string} bookingId - Booking ID
   * @param {string} status - New status
   * @param {string} [reason] - Optional reason for status change
   * @returns {Promise<Object>} Updated booking object
   */
  updateBookingStatus: async (bookingId, status, reason = '') => {
    try {
      const response = await axios.put(
        `${BOOKING_API_BASE}/${bookingId}/status`,
        {
          status,
          reason,
        }
      );
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error.response?.data?.message || 'Failed to update booking status',
        details: error.response?.data,
      };
    }
  },

  /**
   * Cancel a booking
   * @param {string} bookingId - Booking ID
   * @param {string} [reason] - Reason for cancellation
   * @returns {Promise<Object>} Updated booking object
   */
  cancelBooking: async (bookingId, reason = 'Cancelled by user') => {
    return bookingServices.updateBookingStatus(bookingId, 'cancelled', reason);
  },

  // ========== CHECK-IN/CHECK-OUT MANAGEMENT ==========

  /**
   * Perform check-in
   * @param {string} bookingId - Booking ID
   * @param {string} [verificationCode] - Optional verification code
   * @returns {Promise<Object>} Updated booking object
   */
  performCheckIn: async (bookingId, verificationCode = '') => {
    try {
      const response = await axios.post(
        `${BOOKING_API_BASE}/${bookingId}/checkin`,
        {
          verificationCode,
        }
      );
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to perform check-in',
        details: error.response?.data,
      };
    }
  },

  /**
   * Perform check-out
   * @param {string} bookingId - Booking ID
   * @returns {Promise<Object>} Updated booking object
   */
  performCheckOut: async (bookingId) => {
    try {
      const response = await axios.post(
        `${BOOKING_API_BASE}/${bookingId}/checkout`
      );
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to perform check-out',
        details: error.response?.data,
      };
    }
  },

  /**
   * Set check-in verification code (Host only)
   * @param {string} bookingId - Booking ID
   * @param {string} checkInCode - Check-in verification code
   * @returns {Promise<Object>} Success message
   */
  setCheckInCode: async (bookingId, checkInCode) => {
    try {
      const response = await axios.put(
        `${BOOKING_API_BASE}/${bookingId}/checkin-code`,
        {
          checkInCode,
        }
      );
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to set check-in code',
        details: error.response?.data,
      };
    }
  },

  // ========== UTILITY FUNCTIONS ==========

  /**
   * Get overdue bookings (Host only)
   * @returns {Promise<Object>} Array of overdue bookings
   */
  getOverdueBookings: async () => {
    try {
      const response = await axios.get(`${BOOKING_API_BASE}/overdue`);
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error.response?.data?.message || 'Failed to fetch overdue bookings',
        details: error.response?.data,
      };
    }
  },

  /**
   * Update payment status
   * @param {string} bookingId - Booking ID
   * @param {string} paymentStatus - Payment status ('pending', 'paid', 'failed', 'refunded')
   * @returns {Promise<Object>} Updated booking object
   */
  updatePaymentStatus: async (bookingId, paymentStatus) => {
    try {
      const response = await axios.put(
        `${BOOKING_API_BASE}/${bookingId}/payment-status`,
        {
          paymentStatus,
        }
      );
      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error.response?.data?.message || 'Failed to update payment status',
        details: error.response?.data,
      };
    }
  },

  // ========== HELPER FUNCTIONS ==========

  /**
   * Check if dates are available for booking
   * @param {string} propertyId - Property ID
   * @param {string} checkIn - Check-in date
   * @param {string} checkOut - Check-out date
   * @returns {Promise<Object>} Availability status
   */
  checkAvailability: async (propertyId, checkIn, checkOut) => {
    try {
      // This would typically be a separate endpoint, but we can simulate it
      // by attempting to create a booking and checking for conflicts
      const bookingData = {
        propertyId,
        checkIn,
        checkOut,
        guests: 1,
        totalPrice: 0,
      };

      // Note: This is a simulation - you might want a dedicated availability endpoint
      const result = await bookingServices.createBooking(bookingData);

      if (result.success) {
        // If booking was created successfully, cancel it immediately
        await bookingServices.cancelBooking(
          result.data._id,
          'Availability check'
        );
        return { success: true, available: true };
      } else {
        // If booking failed due to conflict, dates are not available
        if (result.error.includes('not available')) {
          return { success: true, available: false };
        }
        // Other errors
        return { success: false, error: result.error };
      }
    } catch (error) {
      return {
        success: false,
        error: 'Failed to check availability',
      };
    }
  },

  /**
   * Get booking statistics for host
   * @returns {Promise<Object>} Booking statistics
   */
  getBookingStats: async () => {
    try {
      const hostBookings = await bookingServices.getHostBookings();

      if (!hostBookings.success) {
        return hostBookings;
      }

      const bookings = hostBookings.data;
      const stats = {
        total: bookings.length,
        pending: bookings.filter((b) => b.status === 'pending').length,
        confirmed: bookings.filter((b) => b.status === 'confirmed').length,
        checkedIn: bookings.filter((b) => b.status === 'checked-in').length,
        completed: bookings.filter((b) => b.status === 'completed').length,
        cancelled: bookings.filter((b) => b.status === 'cancelled').length,
        totalRevenue: bookings
          .filter((b) => b.status === 'completed')
          .reduce((sum, b) => sum + (b.totalPrice || 0), 0),
      };

      return {
        success: true,
        data: stats,
      };
    } catch (error) {
      return {
        success: false,
        error: 'Failed to calculate booking statistics',
      };
    }
  },
};

// Export individual functions for convenience
export const {
  createBooking,
  getMyBookings,
  getHostBookings,
  getBookingDetails,
  getPendingApprovalBookings,
  approveBooking,
  rejectBooking,
  updateBookingStatus,
  cancelBooking,
  performCheckIn,
  performCheckOut,
  setCheckInCode,
  getOverdueBookings,
  updatePaymentStatus,
  checkAvailability,
  getBookingStats,
} = bookingServices;

export default bookingServices;
