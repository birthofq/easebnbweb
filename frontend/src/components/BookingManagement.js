import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { bookingServices } from '../services/bookingService';

const BookingManagement = () => {
  const { user, isHost, isGuest, hasPermission } = useAuth();

  // State management
  const [bookings, setBookings] = useState([]);
  const [pendingBookings, setPendingBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState(isHost() ? 'host' : 'guest');
  const [filter, setFilter] = useState('all');
  const [actionLoading, setActionLoading] = useState(null);

  // Modal states
  const [showApprovalModal, setShowApprovalModal] = useState(null);
  const [showCheckInCodeModal, setShowCheckInCodeModal] = useState(null);
  const [approvalAction, setApprovalAction] = useState('approve');
  const [approvalReason, setApprovalReason] = useState('');
  const [checkInCode, setCheckInCode] = useState('');

  // Load data on component mount and tab change
  useEffect(() => {
    loadBookings();
  }, [activeTab]);

  const loadBookings = async () => {
    setLoading(true);
    setError('');

    try {
      if (activeTab === 'host' && isHost()) {
        // Load host bookings and pending approvals
        const [hostBookingsResult, pendingResult] = await Promise.all([
          bookingServices.getHostBookings(),
          bookingServices.getPendingApprovalBookings(),
        ]);

        if (hostBookingsResult.success) {
          setBookings(hostBookingsResult.data);
        } else {
          setError(hostBookingsResult.error);
        }

        if (pendingResult.success) {
          setPendingBookings(pendingResult.data);
        }
      } else {
        // Load guest bookings
        const result = await bookingServices.getMyBookings();
        if (result.success) {
          setBookings(result.data);
        } else {
          setError(result.error);
        }
      }
    } catch (err) {
      setError('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

  // Filter bookings based on status
  const getFilteredBookings = () => {
    if (filter === 'all') return bookings;
    return bookings.filter((booking) => booking.status === filter);
  };

  // Handle booking approval/rejection
  const handleApprovalAction = async () => {
    if (!showApprovalModal) return;

    setActionLoading(showApprovalModal);
    try {
      const result = await bookingServices.hostApprovalAction(
        showApprovalModal,
        approvalAction,
        approvalReason
      );

      if (result.success) {
        // Refresh bookings
        await loadBookings();
        setShowApprovalModal(null);
        setApprovalReason('');
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Failed to process approval');
    } finally {
      setActionLoading(null);
    }
  };

  // Handle check-in code setting
  const handleSetCheckInCode = async () => {
    if (!showCheckInCodeModal || !checkInCode.trim()) return;

    setActionLoading(showCheckInCodeModal);
    try {
      const result = await bookingServices.setCheckInCode(
        showCheckInCodeModal,
        checkInCode
      );

      if (result.success) {
        setShowCheckInCodeModal(null);
        setCheckInCode('');
        await loadBookings();
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Failed to set check-in code');
    } finally {
      setActionLoading(null);
    }
  };

  // Handle booking cancellation
  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) {
      return;
    }

    setActionLoading(bookingId);
    try {
      const result = await bookingServices.cancelBooking(
        bookingId,
        'Cancelled by user'
      );

      if (result.success) {
        await loadBookings();
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Failed to cancel booking');
    } finally {
      setActionLoading(null);
    }
  };

  // Handle check-in
  const handleCheckIn = async (bookingId) => {
    setActionLoading(bookingId);
    try {
      const result = await bookingServices.performCheckIn(bookingId);

      if (result.success) {
        await loadBookings();
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Failed to perform check-in');
    } finally {
      setActionLoading(null);
    }
  };

  // Handle check-out
  const handleCheckOut = async (bookingId) => {
    if (!window.confirm('Are you sure you want to check out?')) {
      return;
    }

    setActionLoading(bookingId);
    try {
      const result = await bookingServices.performCheckOut(bookingId);

      if (result.success) {
        await loadBookings();
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Failed to perform check-out');
    } finally {
      setActionLoading(null);
    }
  };

  // Get status display info
  const getStatusInfo = (status) => {
    const statusMap = {
      pending: { label: 'Pending Approval', class: 'status-pending' },
      confirmed: { label: 'Confirmed', class: 'status-confirmed' },
      approved: { label: 'Approved', class: 'status-approved' },
      'checked-in': { label: 'Checked In', class: 'status-checked-in' },
      completed: { label: 'Completed', class: 'status-completed' },
      cancelled: { label: 'Cancelled', class: 'status-cancelled' },
      rejected: { label: 'Rejected', class: 'status-rejected' },
    };
    return statusMap[status] || { label: status, class: 'status-default' };
  };

  // Get available actions for a booking
  const getBookingActions = (booking) => {
    const actions = [];
    const isOwner = user?.id === booking.host || user?.id === booking.hostId;
    const isBookingGuest =
      user?.id === booking.guest || user?.id === booking.guestId;

    if (isHost() && isOwner) {
      // Host actions
      if (booking.status === 'pending') {
        actions.push(
          {
            type: 'approve',
            label: 'Approve',
            className: 'btn-approve',
            onClick: () => {
              setApprovalAction('approve');
              setShowApprovalModal(booking._id);
            },
          },
          {
            type: 'reject',
            label: 'Reject',
            className: 'btn-reject',
            onClick: () => {
              setApprovalAction('reject');
              setShowApprovalModal(booking._id);
            },
          }
        );
      }

      if (booking.status === 'approved') {
        actions.push({
          type: 'set-code',
          label: 'Set Check-in Code',
          className: 'btn-secondary',
          onClick: () => setShowCheckInCodeModal(booking._id),
        });
      }
    }

    if (isGuest() && isBookingGuest) {
      // Guest actions
      const now = new Date();
      const checkInDate = new Date(booking.checkIn);

      if (
        ['pending', 'confirmed', 'approved'].includes(booking.status) &&
        checkInDate > now
      ) {
        actions.push({
          type: 'cancel',
          label: 'Cancel Booking',
          className: 'btn-cancel',
          onClick: () => handleCancelBooking(booking._id),
        });
      }

      if (booking.status === 'approved' && checkInDate <= now) {
        actions.push({
          type: 'checkin',
          label: 'Check In',
          className: 'btn-primary',
          onClick: () => handleCheckIn(booking._id),
        });
      }

      if (booking.status === 'checked-in') {
        actions.push({
          type: 'checkout',
          label: 'Check Out',
          className: 'btn-primary',
          onClick: () => handleCheckOut(booking._id),
        });
      }
    }

    return actions;
  };

  // Format date
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Calculate nights
  const calculateNights = (checkIn, checkOut) => {
    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);
    const diffTime = Math.abs(checkOutDate - checkInDate);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  if (loading) {
    return (
      <div className='booking-management'>
        <div className='loading-state'>
          <div className='spinner'></div>
          <p>Loading bookings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className='booking-management'>
      {/* Header with tabs */}
      <div className='page-header'>
        <h1>Booking Management</h1>

        {isHost() && isGuest() && (
          <div className='tab-buttons'>
            <button
              className={`tab-btn ${activeTab === 'guest' ? 'active' : ''}`}
              onClick={() => setActiveTab('guest')}
            >
              My Bookings
            </button>
            <button
              className={`tab-btn ${activeTab === 'host' ? 'active' : ''}`}
              onClick={() => setActiveTab('host')}
            >
              Host Dashboard
            </button>
          </div>
        )}
      </div>

      {/* Error display */}
      {error && (
        <div className='error-banner'>
          <p>{error}</p>
          <button onClick={() => setError('')} className='close-error'>
            ×
          </button>
        </div>
      )}

      {/* Pending approvals for hosts */}
      {activeTab === 'host' && pendingBookings.length > 0 && (
        <div className='pending-section'>
          <h2>Pending Approvals ({pendingBookings.length})</h2>
          <div className='bookings-grid'>
            {pendingBookings.slice(0, 3).map((booking) => {
              const statusInfo = getStatusInfo(booking.status);
              const actions = getBookingActions(booking);
              const nights = calculateNights(booking.checkIn, booking.checkOut);

              return (
                <div key={booking._id} className='booking-card priority'>
                  <div className='booking-image'>
                    <img
                      src={
                        booking.property?.images?.[0] ||
                        '/placeholder-image.jpg'
                      }
                      alt={booking.property?.title || 'Property'}
                    />
                    <span className={`status-badge ${statusInfo.class}`}>
                      {statusInfo.label}
                    </span>
                  </div>

                  <div className='booking-details'>
                    <h3>{booking.property?.title}</h3>
                    <p className='guest-info'>
                      Guest: {booking.guest?.name || booking.guestName}
                    </p>

                    <div className='booking-dates'>
                      <div className='date-group'>
                        <span>Check-in: {formatDate(booking.checkIn)}</span>
                      </div>
                      <div className='date-group'>
                        <span>Check-out: {formatDate(booking.checkOut)}</span>
                      </div>
                      <div className='nights-info'>
                        {nights} {nights === 1 ? 'night' : 'nights'}
                      </div>
                    </div>

                    <div className='booking-info'>
                      <div className='info-row'>
                        <span>Guests: {booking.guests}</span>
                        <span className='price'>${booking.totalPrice}</span>
                      </div>
                    </div>

                    {actions.length > 0 && (
                      <div className='booking-actions'>
                        {actions.map((action, index) => (
                          <button
                            key={index}
                            onClick={action.onClick}
                            className={action.className}
                            disabled={actionLoading === booking._id}
                          >
                            {actionLoading === booking._id
                              ? 'Loading...'
                              : action.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter buttons */}
      <div className='filter-section'>
        <div className='filter-buttons'>
          <button
            className={filter === 'all' ? 'active' : ''}
            onClick={() => setFilter('all')}
          >
            All ({bookings.length})
          </button>
          {[
            'pending',
            'confirmed',
            'approved',
            'checked-in',
            'completed',
            'cancelled',
          ].map((status) => {
            const count = bookings.filter((b) => b.status === status).length;
            return (
              count > 0 && (
                <button
                  key={status}
                  className={filter === status ? 'active' : ''}
                  onClick={() => setFilter(status)}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)} ({count})
                </button>
              )
            );
          })}
        </div>
      </div>

      {/* Bookings grid */}
      <div className='bookings-grid'>
        {getFilteredBookings().length > 0 ? (
          getFilteredBookings().map((booking) => {
            const statusInfo = getStatusInfo(booking.status);
            const actions = getBookingActions(booking);
            const nights = calculateNights(booking.checkIn, booking.checkOut);

            return (
              <div key={booking._id} className='booking-card'>
                <div className='booking-image'>
                  <img
                    src={
                      booking.property?.images?.[0] || '/placeholder-image.jpg'
                    }
                    alt={booking.property?.title || 'Property'}
                    onError={(e) => {
                      e.target.src = '/placeholder-image.jpg';
                    }}
                  />
                  <span className={`status-badge ${statusInfo.class}`}>
                    {statusInfo.label}
                  </span>
                </div>

                <div className='booking-details'>
                  <h3>{booking.property?.title}</h3>

                  {activeTab === 'host' && (
                    <p className='guest-info'>
                      Guest: {booking.guest?.name || booking.guestName}
                    </p>
                  )}

                  <div className='booking-dates'>
                    <div className='date-group'>
                      <span>Check-in: {formatDate(booking.checkIn)}</span>
                    </div>
                    <div className='date-group'>
                      <span>Check-out: {formatDate(booking.checkOut)}</span>
                    </div>
                    <div className='nights-info'>
                      {nights} {nights === 1 ? 'night' : 'nights'}
                    </div>
                  </div>

                  <div className='booking-info'>
                    <div className='info-row'>
                      <span>Guests: {booking.guests}</span>
                      <span className='price'>${booking.totalPrice}</span>
                    </div>
                    {booking.specialRequests && (
                      <div className='special-requests'>
                        <span>Special Requests:</span>
                        <p>{booking.specialRequests}</p>
                      </div>
                    )}
                  </div>

                  <div className='booking-meta'>
                    <small>Booked: {formatDate(booking.createdAt)}</small>
                  </div>

                  {actions.length > 0 && (
                    <div className='booking-actions'>
                      {actions.map((action, index) => (
                        <button
                          key={index}
                          onClick={action.onClick}
                          className={action.className}
                          disabled={actionLoading === booking._id}
                        >
                          {actionLoading === booking._id
                            ? 'Loading...'
                            : action.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })
        ) : (
          <div className='empty-state'>
            <h3>No bookings found</h3>
            <p>
              {filter === 'all'
                ? `No ${
                    activeTab === 'host' ? 'property bookings' : 'bookings'
                  } yet.`
                : `No ${filter} bookings found.`}
            </p>
            {filter !== 'all' && (
              <button
                onClick={() => setFilter('all')}
                className='btn-secondary'
              >
                View All Bookings
              </button>
            )}
          </div>
        )}
      </div>

      {/* Approval Modal */}
      {showApprovalModal && (
        <div
          className='modal-overlay'
          onClick={() => setShowApprovalModal(null)}
        >
          <div className='modal-content' onClick={(e) => e.stopPropagation()}>
            <div className='modal-header'>
              <h3>
                {approvalAction === 'approve'
                  ? 'Approve Booking'
                  : 'Reject Booking'}
              </h3>
              <button
                className='close-btn'
                onClick={() => setShowApprovalModal(null)}
              >
                ×
              </button>
            </div>
            <div className='modal-body'>
              <p>Are you sure you want to {approvalAction} this booking?</p>
              {approvalAction === 'reject' && (
                <div className='form-group'>
                  <label>Reason for rejection:</label>
                  <textarea
                    value={approvalReason}
                    onChange={(e) => setApprovalReason(e.target.value)}
                    placeholder='Please provide a reason...'
                    className='form-control'
                    rows='3'
                    required
                  />
                </div>
              )}
            </div>
            <div className='modal-actions'>
              <button
                onClick={() => setShowApprovalModal(null)}
                className='btn-secondary'
              >
                Cancel
              </button>
              <button
                onClick={handleApprovalAction}
                className={
                  approvalAction === 'approve' ? 'btn-approve' : 'btn-reject'
                }
                disabled={
                  actionLoading === showApprovalModal ||
                  (approvalAction === 'reject' && !approvalReason.trim())
                }
              >
                {actionLoading === showApprovalModal
                  ? 'Processing...'
                  : `${
                      approvalAction === 'approve' ? 'Approve' : 'Reject'
                    } Booking`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Check-in Code Modal */}
      {showCheckInCodeModal && (
        <div
          className='modal-overlay'
          onClick={() => setShowCheckInCodeModal(null)}
        >
          <div className='modal-content' onClick={(e) => e.stopPropagation()}>
            <div className='modal-header'>
              <h3>Set Check-in Code</h3>
              <button
                className='close-btn'
                onClick={() => setShowCheckInCodeModal(null)}
              >
                ×
              </button>
            </div>
            <div className='modal-body'>
              <p>Set a verification code for guest check-in:</p>
              <div className='form-group'>
                <input
                  type='text'
                  value={checkInCode}
                  onChange={(e) => setCheckInCode(e.target.value)}
                  placeholder='Enter check-in code'
                  className='form-control'
                  maxLength='10'
                />
              </div>
            </div>
            <div className='modal-actions'>
              <button
                onClick={() => setShowCheckInCodeModal(null)}
                className='btn-secondary'
              >
                Cancel
              </button>
              <button
                onClick={handleSetCheckInCode}
                className='btn-primary'
                disabled={
                  actionLoading === showCheckInCodeModal || !checkInCode.trim()
                }
              >
                {actionLoading === showCheckInCodeModal
                  ? 'Setting...'
                  : 'Set Code'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookingManagement;
