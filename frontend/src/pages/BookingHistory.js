import { useState, useEffect } from 'react';
import { useBooking } from '../hooks/useBooking';
import { useAuth } from '../context/AuthContext';

const BookingHistory = () => {
  const { user } = useAuth();
  const {
    bookings,
    loading,
    error,
    cancelBooking,
    performCheckIn,
    performCheckOut,
    getBookingsByStatus,
    refreshData,
    clearError,
  } = useBooking();

  const [filter, setFilter] = useState('all');
  const [actionLoading, setActionLoading] = useState(null);
  const [checkInCode, setCheckInCode] = useState('');
  const [showCheckInModal, setShowCheckInModal] = useState(null);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  // Filter bookings based on selected filter
  const filteredBookings = filter === 'all' 
    ? bookings 
    : filter === 'completed'
    ? bookings.filter(booking => ['completed', 'checked-out', 'cancelled', 'rejected'].includes(booking.status))
    : getBookingsByStatus(filter);

  // Handle booking cancellation
  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking?')) {
      return;
    }

    setActionLoading(bookingId);
    try {
      const result = await cancelBooking(bookingId, 'Cancelled by guest');
      if (result.success) {
        // Show success message (you can integrate with your notification system)
        console.log('Booking cancelled successfully');
      } else {
        console.error('Failed to cancel booking:', result.error);
      }
    } catch (error) {
      console.error('Error canceling booking:', error);
    } finally {
      setActionLoading(null);
    }
  };

  // Handle check-in
  const handleCheckIn = async (bookingId, verificationCode = '') => {
    setActionLoading(bookingId);
    try {
      const result = await performCheckIn(bookingId, verificationCode);
      if (result.success) {
        console.log('Check-in successful');
        setShowCheckInModal(null);
        setCheckInCode('');
      } else {
        console.error('Check-in failed:', result.error);
      }
    } catch (error) {
      console.error('Error during check-in:', error);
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
      const result = await performCheckOut(bookingId);
      if (result.success) {
        console.log('Check-out successful');
      } else {
        console.error('Check-out failed:', result.error);
      }
    } catch (error) {
      console.error('Error during check-out:', error);
    } finally {
      setActionLoading(null);
    }
  };

  // Get booking status display info
  const getStatusInfo = (status) => {
    const statusMap = {
      pending: { label: 'Pending Approval', class: 'pending' },
      confirmed: { label: 'Confirmed', class: 'confirmed' },
      approved: { label: 'Approved', class: 'approved' },
      'checked-in': { label: 'Checked In', class: 'checked-in' },
      completed: { label: 'Completed', class: 'completed' },
      cancelled: { label: 'Cancelled', class: 'cancelled' },
      rejected: { label: 'Rejected', class: 'rejected' },
    };
    return statusMap[status] || { label: status, class: status };
  };

  // Get available actions for a booking
  const getBookingActions = (booking) => {
    const now = new Date();
    const checkInDate = new Date(booking.checkIn);
    const checkOutDate = new Date(booking.checkOut);
    const actions = [];

    switch (booking.status) {
      case 'pending':
      case 'confirmed':
      case 'approved':
        // Can cancel before check-in date
        if (checkInDate > now) {
          actions.push({
            type: 'cancel',
            label: 'Cancel Booking',
            className: 'cancel-btn',
            onClick: () => handleCancelBooking(booking._id),
          });
        }

        // Can check-in on or after check-in date
        if (checkInDate <= now && booking.status === 'approved') {
          actions.push({
            type: 'checkin',
            label: 'Check In',
            className: 'checkin-btn',
            onClick: () => setShowCheckInModal(booking._id),
          });
        }
        break;

      case 'checked-in':
        // Can check-out
        actions.push({
          type: 'checkout',
          label: 'Check Out',
          className: 'checkout-btn',
          onClick: () => handleCheckOut(booking._id),
        });
        break;

      default:
        // No actions for completed, cancelled, or rejected bookings
        break;
    }

    return actions;
  };

  // Format date for display
  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  // Calculate number of nights
  const calculateNights = (checkIn, checkOut) => {
    const checkInDate = new Date(checkIn);
    const checkOutDate = new Date(checkOut);
    const diffTime = Math.abs(checkOutDate - checkInDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  // Handle booking click to show details
  const handleBookingClick = (booking) => {
    setSelectedBooking(booking);
    setShowDetailsModal(true);
  };

  // Close details modal
  const closeDetailsModal = () => {
    setSelectedBooking(null);
    setShowDetailsModal(false);
  };

  // Get detailed status information
  const getDetailedStatusInfo = (booking) => {
    const statusDetails = {
      pending: {
        icon: '⏳',
        message: 'Waiting for host approval',
        description:
          'Your booking request is pending host approval. The host has 30 minutes to respond.',
        color: '#ffc107',
      },
      approved: {
        icon: '✅',
        message: 'Approved by host - Payment required',
        description:
          'Your booking has been approved! Complete payment to confirm your reservation.',
        color: '#28a745',
      },
      confirmed: {
        icon: '🎉',
        message: 'Booking confirmed',
        description:
          'Payment successful! Your booking is confirmed. Check-in details will be provided closer to your stay.',
        color: '#007bff',
      },
      'checked-in': {
        icon: '🏠',
        message: 'Checked in',
        description: 'You have successfully checked in. Enjoy your stay!',
        color: '#17a2b8',
      },
      'checked-out': {
        icon: '👋',
        message: 'Checked out',
        description: 'You have checked out. Thank you for staying with us!',
        color: '#6c757d',
      },
      completed: {
        icon: '✨',
        message: 'Booking completed',
        description:
          'Your stay is complete. We hope you had a great experience!',
        color: '#28a745',
      },
      cancelled: {
        icon: '❌',
        message: 'Booking cancelled',
        description: 'This booking has been cancelled.',
        color: '#dc3545',
      },
      rejected: {
        icon: '❌',
        message: 'Booking rejected',
        description: 'Unfortunately, the host declined your booking request.',
        color: '#dc3545',
      },
    };

    return (
      statusDetails[booking.status] || {
        icon: '📋',
        message: booking.status,
        description: `Booking status: ${booking.status}`,
        color: '#6c757d',
      }
    );
  };

  // Error handling
  useEffect(() => {
    if (error) {
      console.error('Booking error:', error);
      // You can integrate with your notification system here
    }
  }, [error]);

  // Clear error when component unmounts
  useEffect(() => {
    return () => {
      clearError();
    };
  }, [clearError]);

  if (loading) {
    return (
      <div className='application'>
        <div className='loading-container'>
          <div className='loading-spinner'>
            <div className='spinner'></div>
          </div>
          <p>Loading your bookings ...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className='error-container'>
        <p className='error-message'>Error loading bookings: {error}</p>
        <button onClick={refreshData} className='retry-btn'>
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className='booking-history'>
      <div className='.booking-history-page-header'>
        <h1>My Bookings</h1>
        <div className='booking-history-filter-buttons'>
          <button
            className={filter === 'all' ? 'active' : ''}
            onClick={() => setFilter('all')}
          >
            All ({bookings.length})
          </button>
          <button
            className={filter === 'pending' ? 'active' : ''}
            onClick={() => setFilter('pending')}
          >
            Pending ({getBookingsByStatus('pending').length})
          </button>
          <button
            className={filter === 'confirmed' ? 'active' : ''}
            onClick={() => setFilter('confirmed')}
          >
            Confirmed ({getBookingsByStatus('confirmed').length})
          </button>
          <button
            className={filter === 'approved' ? 'active' : ''}
            onClick={() => setFilter('approved')}
          >
            Approved ({getBookingsByStatus('approved').length})
          </button>
          <button
            className={filter === 'completed' ? 'active' : ''}
            onClick={() => setFilter('completed')}
          >
            Completed ({bookings.filter(booking => ['completed', 'checked-out', 'cancelled', 'rejected'].includes(booking.status)).length})
          </button>
        </div>
      </div>

      <div className='bookings-grid'>
        {filteredBookings.length > 0 ? (
          filteredBookings.map((booking) => {
            const statusInfo = getStatusInfo(booking.status);
            const actions = getBookingActions(booking);
            const nights = calculateNights(booking.checkIn, booking.checkOut);

            return (
              <div
                key={booking._id}
                className='booking-card clickable'
                onClick={() => handleBookingClick(booking)}
              >
                <div className='booking-image'>
                  <img
                    src={
                      booking.property?.images?.[0] ||
                      booking.propertyImages?.[0] ||
                      '/placeholder-image.jpg'
                    }
                    alt={
                      booking.property?.title ||
                      booking.propertyTitle ||
                      'Property'
                    }
                    onError={(e) => {
                      e.target.src = '/placeholder-image.jpg';
                    }}
                  />
                  <span className={`status-badge ${statusInfo.class}`}>
                    {statusInfo.label}
                  </span>
                </div>

                <div className='booking-details'>
                  <h3>{booking.property?.title || booking.propertyTitle}</h3>
                  <p className='booking-location'>
                    {booking.property?.location?.city ||
                      booking.propertyLocation?.city}
                    ,{' '}
                    {booking.property?.location?.country ||
                      booking.propertyLocation?.country}
                  </p>

                  <div className='booking-dates'>
                    <div className='date-group'>
                      <span className='date-label'>Check-in:</span>
                      <span className='date-value'>
                        {formatDate(booking.checkIn)}
                      </span>
                    </div>
                    <div className='date-group'>
                      <span className='date-label'>Check-out:</span>
                      <span className='date-value'>
                        {formatDate(booking.checkOut)}
                      </span>
                    </div>
                    <div className='nights-info'>
                      {nights} {nights === 1 ? 'night' : 'nights'}
                    </div>
                  </div>

                  <div className='booking-info'>
                    <div className='info-row'>
                      <span>Guests: </span>
                      <span>{booking.guests}</span>
                    </div>
                    <div className='info-row'>
                      <span>Total: </span>
                      <span className='info-row-price'>
                        ₦ {booking.totalPrice}
                      </span>
                    </div>
                    {booking.specialRequests && (
                      <div className='special-requests'>
                        <span>Special Requests:</span>
                        <p>{booking.specialRequests}</p>
                      </div>
                    )}
                  </div>

                  {/* Booking dates information */}
                  <div className='booking-meta'>
                    <small>
                      Booked on:{' '}
                      {formatDate(booking.createdAt || booking.bookingDate)}{' '}
                    </small>
                    {booking.updatedAt &&
                      booking.updatedAt !== booking.createdAt && (
                        <small>
                          Last updated: {formatDate(booking.updatedAt)}
                        </small>
                      )}
                  </div>

                  {/* Action buttons */}
                  {actions.length > 0 && (
                    <div
                      className='booking-actions'
                      onClick={(e) => e.stopPropagation()}
                    >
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

                  {/* Click to view details indicator */}
                  <div className='click-indicator'>Click to view details →</div>
                </div>
              </div>
            );
          })
        ) : (
          <div className='empty-state'>
            <h3>No bookings found</h3>
            <p>
              {filter === 'all'
                ? "You haven't made any bookings yet."
                : `No ${filter} bookings found.`}
            </p>
            {filter !== 'all' && (
              <button
                onClick={() => setFilter('all')}
                className='btn-primary btn'
              >
                View All Bookings
              </button>
            )}
          </div>
        )}
      </div>

      {/* Booking Details Modal */}
      {showDetailsModal && selectedBooking && (
        <div className='modal-overlay' onClick={closeDetailsModal}>
          <div
            className='modal-content booking-details-modal'
            onClick={(e) => e.stopPropagation()}
          >
            <div className='modal-header'>
              <h3>Booking Details</h3>
              <button className='close-btn' onClick={closeDetailsModal}>
                ×
              </button>
            </div>

            <div className='modal-body'>
              {(() => {
                const statusInfo = getDetailedStatusInfo(selectedBooking);
                const nights = calculateNights(
                  selectedBooking.checkIn,
                  selectedBooking.checkOut
                );
                const actions = getBookingActions(selectedBooking);

                return (
                  <div className='booking-details-content'>
                    {/* Property Info */}
                    <div className='property-section'>
                      <img
                        src={
                          selectedBooking.property?.images?.[0] ||
                          '/placeholder-image.jpg'
                        }
                        alt={selectedBooking.property?.title || 'Property'}
                        className='property-image-large'
                      />
                      <h4>{selectedBooking.property?.title}</h4>
                      <p className='property-location'>
                        {selectedBooking.property?.location?.city},{' '}
                        {selectedBooking.property?.location?.country}
                      </p>
                    </div>

                    {/* Status Information */}
                    <div
                      className='status-section'
                      style={{ borderColor: statusInfo.color }}
                    >
                      <div className='status-header'>
                        <span className='status-icon'>{statusInfo.icon}</span>
                        <h5 style={{ color: statusInfo.color }}>
                          {statusInfo.message}
                        </h5>
                      </div>
                      <p className='status-description'>
                        {statusInfo.description}
                      </p>
                    </div>

                    {/* Booking Information */}
                    <div className='booking-info-section'>
                      <h5>Booking Information</h5>
                      <div className='info-grid'>
                        <div className='info-item'>
                          <span className='label'>Booking ID:</span>
                          <span className='value'>{selectedBooking._id}</span>
                        </div>
                        <div className='info-item'>
                          <span className='label'>Check-in:</span>
                          <span className='value'>
                            {formatDate(selectedBooking.checkIn)}
                          </span>
                        </div>
                        <div className='info-item'>
                          <span className='label'>Check-out:</span>
                          <span className='value'>
                            {formatDate(selectedBooking.checkOut)}
                          </span>
                        </div>
                        <div className='info-item'>
                          <span className='label'>Duration:</span>
                          <span className='value'>
                            {nights} {nights === 1 ? 'night' : 'nights'}
                          </span>
                        </div>
                        <div className='info-item'>
                          <span className='label'>Guests:</span>
                          <span className='value'>
                            {selectedBooking.guests}
                          </span>
                        </div>
                        <div className='info-item'>
                          <span className='label'>Total Amount:</span>
                          <span className='value price'>
                            ₦{selectedBooking.totalPrice}
                          </span>
                        </div>
                        <div className='info-item'>
                          <span className='label'>Payment Status:</span>
                          <span
                            className={`value payment-status ${
                              selectedBooking.paymentStatus || 'pending'
                            }`}
                          >
                            {selectedBooking.paymentStatus || 'Pending'}
                          </span>
                        </div>
                        <div className='info-item'>
                          <span className='label'>Booked On:</span>
                          <span className='value'>
                            {formatDate(selectedBooking.createdAt)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Special Requests */}
                    {selectedBooking.specialRequests && (
                      <div className='special-requests-section'>
                        <h5>Special Requests</h5>
                        <p className='special-requests-text'>
                          {selectedBooking.specialRequests}
                        </p>
                      </div>
                    )}

                    {/* Host Information */}
                    {selectedBooking.property?.host && (
                      <div className='host-section'>
                        <h5>Host Information</h5>
                        <div className='host-info'>
                          <span className='host-name'>
                            {selectedBooking.property.host.firstName}{' '}
                            {selectedBooking.property.host.lastName}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* Timeline/History */}
                    <div className='timeline-section'>
                      <h5>Booking Timeline</h5>
                      <div className='timeline'>
                        <div className='timeline-item completed'>
                          <span className='timeline-icon'>📝</span>
                          <div className='timeline-content'>
                            <strong>Booking Requested</strong>
                            <small>
                              {formatDate(selectedBooking.createdAt)}
                            </small>
                          </div>
                        </div>

                        {selectedBooking.hostApprovedAt && (
                          <div className='timeline-item completed'>
                            <span className='timeline-icon'>✅</span>
                            <div className='timeline-content'>
                              <strong>Approved by Host</strong>
                              <small>
                                {formatDate(selectedBooking.hostApprovedAt)}
                              </small>
                            </div>
                          </div>
                        )}

                        {selectedBooking.paymentVerifiedAt && (
                          <div className='timeline-item completed'>
                            <span className='timeline-icon'>💳</span>
                            <div className='timeline-content'>
                              <strong>Payment Completed</strong>
                              <small>
                                {formatDate(selectedBooking.paymentVerifiedAt)}
                              </small>
                            </div>
                          </div>
                        )}

                        {selectedBooking.checkInAt && (
                          <div className='timeline-item completed'>
                            <span className='timeline-icon'>🏠</span>
                            <div className='timeline-content'>
                              <strong>Checked In</strong>
                              <small>
                                {formatDate(selectedBooking.checkInAt)}
                              </small>
                            </div>
                          </div>
                        )}

                        {selectedBooking.checkOutAt && (
                          <div className='timeline-item completed'>
                            <span className='timeline-icon'>👋</span>
                            <div className='timeline-content'>
                              <strong>Checked Out</strong>
                              <small>
                                {formatDate(selectedBooking.checkOutAt)}
                              </small>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons in Modal */}
                    {actions.length > 0 && (
                      <div className='modal-booking-actions'>
                        {actions.map((action, index) => (
                          <button
                            key={index}
                            onClick={action.onClick}
                            className={action.className}
                            disabled={actionLoading === selectedBooking._id}
                          >
                            {actionLoading === selectedBooking._id
                              ? 'Loading...'
                              : action.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}

      {/* Check-in Modal */}
      {showCheckInModal && (
        <div
          className='modal-overlay'
          onClick={() => setShowCheckInModal(null)}
        >
          <div className='modal-content' onClick={(e) => e.stopPropagation()}>
            <div className='modal-header'>
              <h3>Check In</h3>
              <button
                className='close-btn'
                onClick={() => setShowCheckInModal(null)}
              >
                ×
              </button>
            </div>
            <div className='modal-body'>
              <p>
                Enter the check-in code provided by your host (if required):
              </p>
              <input
                type='text'
                value={checkInCode}
                onChange={(e) => setCheckInCode(e.target.value)}
                placeholder='Check-in code (optional)'
                className='checkin-code-input'
              />
            </div>
            <div className='modal-actions'>
              <button
                onClick={() => setShowCheckInModal(null)}
                className='cancel-btn'
              >
                Cancel
              </button>
              <button
                onClick={() => handleCheckIn(showCheckInModal, checkInCode)}
                className='confirm-btn'
                disabled={actionLoading === showCheckInModal}
              >
                {actionLoading === showCheckInModal
                  ? 'Checking In...'
                  : 'Check In'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BookingHistory;
