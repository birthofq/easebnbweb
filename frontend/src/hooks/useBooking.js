import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { bookingServices } from '../services/bookingService';

export const useBooking = () => {
  const { user, isHost, isGuest } = useAuth();

  // State management
  const [bookings, setBookings] = useState([]);
  const [hostBookings, setHostBookings] = useState([]);
  const [pendingBookings, setPendingBookings] = useState([]);
  const [overdueBookings, setOverdueBookings] = useState([]);
  const [bookingStats, setBookingStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Helper function to handle API responses
  const handleResponse = (response, successCallback, errorMessage) => {
    if (response.success) {
      if (successCallback) successCallback(response.data);
      setError(null);
      return response;
    } else {
      setError(response.error || errorMessage);
      return response;
    }
  };

  // ========== BOOKING CREATION ==========

  /**
   * Create a new booking
   */
  const createBooking = useCallback(
    async (bookingData) => {
      if (!user) {
        setError('You must be logged in to create a booking');
        return { success: false, error: 'Authentication required' };
      }

      setLoading(true);
      try {
        const response = await bookingServices.createBooking(bookingData);

        if (response.success) {
          // Refresh user's bookings after creation
          await fetchMyBookings();
        }

        return handleResponse(response, null, 'Failed to create booking');
      } finally {
        setLoading(false);
      }
    },
    [user]
  );

  // ========== DATA FETCHING ==========

  /**
   * Fetch user's bookings (as guest)
   */
  const fetchMyBookings = useCallback(async () => {
    if (!user || !isGuest()) return;

    setLoading(true);
    try {
      const response = await bookingServices.getMyBookings();
      return handleResponse(
        response,
        (data) => setBookings(data),
        'Failed to fetch your bookings'
      );
    } finally {
      setLoading(false);
    }
  }, [user, isGuest]);

  /**
   * Fetch host's bookings
   */
  const fetchHostBookings = useCallback(async () => {
    if (!user || !isHost()) return;

    setLoading(true);
    try {
      const response = await bookingServices.getHostBookings();
      return handleResponse(
        response,
        (data) => setHostBookings(data),
        'Failed to fetch host bookings'
      );
    } finally {
      setLoading(false);
    }
  }, [user, isHost]);

  /**
   * Fetch pending approval bookings
   */
  const fetchPendingBookings = useCallback(async () => {
    if (!user || !isHost()) return;

    setLoading(true);
    try {
      const response = await bookingServices.getPendingApprovalBookings();
      return handleResponse(
        response,
        (data) => setPendingBookings(data),
        'Failed to fetch pending bookings'
      );
    } finally {
      setLoading(false);
    }
  }, [user, isHost]);

  /**
   * Fetch overdue bookings
   */
  const fetchOverdueBookings = useCallback(async () => {
    if (!user || !isHost()) return;

    setLoading(true);
    try {
      const response = await bookingServices.getOverdueBookings();
      return handleResponse(
        response,
        (data) => setOverdueBookings(data),
        'Failed to fetch overdue bookings'
      );
    } finally {
      setLoading(false);
    }
  }, [user, isHost]);

  /**
   * Fetch booking statistics
   */
  const fetchBookingStats = useCallback(async () => {
    if (!user || !isHost()) return;

    setLoading(true);
    try {
      const response = await bookingServices.getBookingStats();
      return handleResponse(
        response,
        (data) => setBookingStats(data),
        'Failed to fetch booking statistics'
      );
    } finally {
      setLoading(false);
    }
  }, [user, isHost]);

  /**
   * Get detailed booking information
   */
  const getBookingDetails = useCallback(
    async (bookingId) => {
      if (!user) return { success: false, error: 'Authentication required' };

      setLoading(true);
      try {
        const response = await bookingServices.getBookingDetails(bookingId);
        return handleResponse(
          response,
          null,
          'Failed to fetch booking details'
        );
      } finally {
        setLoading(false);
      }
    },
    [user]
  );

  // ========== HOST APPROVAL ACTIONS ==========

  /**
   * Approve a booking
   */
  const approveBooking = useCallback(
    async (bookingId) => {
      if (!user || !isHost()) {
        setError('Only hosts can approve bookings');
        return { success: false, error: 'Unauthorized' };
      }

      setLoading(true);
      try {
        const response = await bookingServices.approveBooking(bookingId);

        if (response.success) {
          // Refresh relevant data
          await Promise.all([
            fetchHostBookings(),
            fetchPendingBookings(),
            fetchBookingStats(),
          ]);
        }

        return handleResponse(response, null, 'Failed to approve booking');
      } finally {
        setLoading(false);
      }
    },
    [user, isHost, fetchHostBookings, fetchPendingBookings, fetchBookingStats]
  );

  /**
   * Reject a booking
   */
  const rejectBooking = useCallback(
    async (bookingId, reason) => {
      if (!user || !isHost()) {
        setError('Only hosts can reject bookings');
        return { success: false, error: 'Unauthorized' };
      }

      setLoading(true);
      try {
        const response = await bookingServices.rejectBooking(bookingId, reason);

        if (response.success) {
          // Refresh relevant data
          await Promise.all([
            fetchHostBookings(),
            fetchPendingBookings(),
            fetchBookingStats(),
          ]);
        }

        return handleResponse(response, null, 'Failed to reject booking');
      } finally {
        setLoading(false);
      }
    },
    [user, isHost, fetchHostBookings, fetchPendingBookings, fetchBookingStats]
  );

  // ========== BOOKING STATUS MANAGEMENT ==========

  /**
   * Cancel a booking
   */
  const cancelBooking = useCallback(
    async (bookingId, reason) => {
      if (!user) {
        setError('You must be logged in to cancel a booking');
        return { success: false, error: 'Authentication required' };
      }

      setLoading(true);
      try {
        const response = await bookingServices.cancelBooking(bookingId, reason);

        if (response.success) {
          // Refresh relevant data based on user role
          if (isHost()) {
            await Promise.all([fetchHostBookings(), fetchBookingStats()]);
          }
          if (isGuest()) {
            await fetchMyBookings();
          }
        }

        return handleResponse(response, null, 'Failed to cancel booking');
      } finally {
        setLoading(false);
      }
    },
    [
      user,
      isHost,
      isGuest,
      fetchHostBookings,
      fetchMyBookings,
      fetchBookingStats,
    ]
  );

  /**
   * Update booking status
   */
  const updateBookingStatus = useCallback(
    async (bookingId, status, reason) => {
      if (!user) {
        setError('You must be logged in to update booking status');
        return { success: false, error: 'Authentication required' };
      }

      setLoading(true);
      try {
        const response = await bookingServices.updateBookingStatus(
          bookingId,
          status,
          reason
        );

        if (response.success) {
          // Refresh relevant data
          if (isHost()) {
            await Promise.all([fetchHostBookings(), fetchBookingStats()]);
          }
          if (isGuest()) {
            await fetchMyBookings();
          }
        }

        return handleResponse(
          response,
          null,
          'Failed to update booking status'
        );
      } finally {
        setLoading(false);
      }
    },
    [
      user,
      isHost,
      isGuest,
      fetchHostBookings,
      fetchMyBookings,
      fetchBookingStats,
    ]
  );

  // ========== CHECK-IN/CHECK-OUT MANAGEMENT ==========

  /**
   * Perform check-in
   */
  const performCheckIn = useCallback(
    async (bookingId, verificationCode) => {
      if (!user) {
        setError('You must be logged in to check in');
        return { success: false, error: 'Authentication required' };
      }

      setLoading(true);
      try {
        const response = await bookingServices.performCheckIn(
          bookingId,
          verificationCode
        );

        if (response.success) {
          // Refresh relevant data
          if (isGuest()) {
            await fetchMyBookings();
          }
          if (isHost()) {
            await fetchHostBookings();
          }
        }

        return handleResponse(response, null, 'Failed to perform check-in');
      } finally {
        setLoading(false);
      }
    },
    [user, isHost, isGuest, fetchHostBookings, fetchMyBookings]
  );

  /**
   * Perform check-out
   */
  const performCheckOut = useCallback(
    async (bookingId) => {
      if (!user) {
        setError('You must be logged in to check out');
        return { success: false, error: 'Authentication required' };
      }

      setLoading(true);
      try {
        const response = await bookingServices.performCheckOut(bookingId);

        if (response.success) {
          // Refresh relevant data
          if (isGuest()) {
            await fetchMyBookings();
          }
          if (isHost()) {
            await Promise.all([fetchHostBookings(), fetchBookingStats()]);
          }
        }

        return handleResponse(response, null, 'Failed to perform check-out');
      } finally {
        setLoading(false);
      }
    },
    [
      user,
      isHost,
      isGuest,
      fetchHostBookings,
      fetchMyBookings,
      fetchBookingStats,
    ]
  );

  /**
   * Set check-in verification code (Host only)
   */
  const setCheckInCode = useCallback(
    async (bookingId, checkInCode) => {
      if (!user || !isHost()) {
        setError('Only hosts can set check-in codes');
        return { success: false, error: 'Unauthorized' };
      }

      setLoading(true);
      try {
        const response = await bookingServices.setCheckInCode(
          bookingId,
          checkInCode
        );
        return handleResponse(response, null, 'Failed to set check-in code');
      } finally {
        setLoading(false);
      }
    },
    [user, isHost]
  );

  // ========== UTILITY FUNCTIONS ==========

  /**
   * Check availability for dates
   */
  const checkAvailability = useCallback(
    async (propertyId, checkIn, checkOut) => {
      if (!user) {
        setError('You must be logged in to check availability');
        return { success: false, error: 'Authentication required' };
      }

      setLoading(true);
      try {
        const response = await bookingServices.checkAvailability(
          propertyId,
          checkIn,
          checkOut
        );
        return handleResponse(response, null, 'Failed to check availability');
      } finally {
        setLoading(false);
      }
    },
    [user]
  );

  /**
   * Update payment status
   */
  const updatePaymentStatus = useCallback(
    async (bookingId, paymentStatus) => {
      if (!user) {
        setError('You must be logged in to update payment status');
        return { success: false, error: 'Authentication required' };
      }

      setLoading(true);
      try {
        const response = await bookingServices.updatePaymentStatus(
          bookingId,
          paymentStatus
        );

        if (response.success) {
          // Refresh relevant data
          if (isHost()) {
            await Promise.all([fetchHostBookings(), fetchBookingStats()]);
          }
          if (isGuest()) {
            await fetchMyBookings();
          }
        }

        return handleResponse(
          response,
          null,
          'Failed to update payment status'
        );
      } finally {
        setLoading(false);
      }
    },
    [
      user,
      isHost,
      isGuest,
      fetchHostBookings,
      fetchMyBookings,
      fetchBookingStats,
    ]
  );

  // ========== HELPER FUNCTIONS ==========

  /**
   * Get booking by ID from current state
   */
  const getBookingById = useCallback(
    (bookingId) => {
      const allBookings = [...bookings, ...hostBookings];
      return allBookings.find(
        (booking) => booking._id === bookingId || booking.id === bookingId
      );
    },
    [bookings, hostBookings]
  );

  /**
   * Filter bookings by status
   */
  const getBookingsByStatus = useCallback(
    (status, isHostBookings = false) => {
      const targetBookings = isHostBookings ? hostBookings : bookings;
      return targetBookings.filter((booking) => booking.status === status);
    },
    [bookings, hostBookings]
  );

  /**
   * Get upcoming bookings
   */
  const getUpcomingBookings = useCallback(
    (isHostBookings = false) => {
      const targetBookings = isHostBookings ? hostBookings : bookings;
      const now = new Date();
      return targetBookings.filter((booking) => {
        const checkIn = new Date(booking.checkIn);
        return (
          checkIn > now && ['confirmed', 'approved'].includes(booking.status)
        );
      });
    },
    [bookings, hostBookings]
  );

  /**
   * Get current bookings (checked in)
   */
  const getCurrentBookings = useCallback(
    (isHostBookings = false) => {
      return getBookingsByStatus('checked-in', isHostBookings);
    },
    [getBookingsByStatus]
  );

  /**
   * Clear error
   */
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Refresh all data
   */
  const refreshData = useCallback(async () => {
    if (!user) return;

    const promises = [];

    if (isGuest()) {
      promises.push(fetchMyBookings());
    }

    if (isHost()) {
      promises.push(
        fetchHostBookings(),
        fetchPendingBookings(),
        fetchOverdueBookings(),
        fetchBookingStats()
      );
    }

    await Promise.all(promises);
  }, [
    user,
    isHost,
    isGuest,
    fetchMyBookings,
    fetchHostBookings,
    fetchPendingBookings,
    fetchOverdueBookings,
    fetchBookingStats,
  ]);

  // Initialize data on mount and user change
  useEffect(() => {
    if (user) {
      refreshData();
    } else {
      // Clear data when user logs out
      setBookings([]);
      setHostBookings([]);
      setPendingBookings([]);
      setOverdueBookings([]);
      setBookingStats(null);
      setError(null);
    }
  }, [user, refreshData]);

  return {
    // State
    bookings,
    hostBookings,
    pendingBookings,
    overdueBookings,
    bookingStats,
    loading,
    error,

    // Actions
    createBooking,
    approveBooking,
    rejectBooking,
    cancelBooking,
    updateBookingStatus,
    performCheckIn,
    performCheckOut,
    setCheckInCode,
    updatePaymentStatus,

    // Data fetching
    fetchMyBookings,
    fetchHostBookings,
    fetchPendingBookings,
    fetchOverdueBookings,
    fetchBookingStats,
    getBookingDetails,
    refreshData,

    // Utilities
    checkAvailability,
    getBookingById,
    getBookingsByStatus,
    getUpcomingBookings,
    getCurrentBookings,
    clearError,
  };
};

export default useBooking;
