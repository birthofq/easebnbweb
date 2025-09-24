import { useState, useEffect } from 'react';
import axios from 'axios';

const HostReservationManager = ({ highlightedBooking = null }) => {
  const [reservations, setReservations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processingAction, setProcessingAction] = useState({});

  useEffect(() => {
    fetchPendingReservations();
    // Set up polling for real-time updates
    const interval = setInterval(fetchPendingReservations, 30000); // Poll every 30 seconds
    return () => clearInterval(interval);
  }, []);

  const fetchPendingReservations = async () => {
    try {
      const response = await axios.get('/api/bookings/pending-approval');
      setReservations(response.data);
      setError('');
    } catch (error) {
      setError('Failed to fetch reservations');
      console.error('Error fetching reservations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleApprovalAction = async (bookingId, action, reason = '') => {
    setProcessingAction(prev => ({ ...prev, [bookingId]: action }));
    
    try {
      const response = await axios.put(`/api/bookings/${bookingId}/host-approval`, {
        action,
        reason
      });

      if (response.data.booking) {
        // Remove from pending list since it's no longer pending
        setReservations(prev => prev.filter(res => res._id !== bookingId));
        
        // Show success message
        setError(`Booking ${action}ed successfully!`);
        setTimeout(() => setError(''), 3000);
      }
    } catch (error) {
      setError(error.response?.data?.message || `Failed to ${action} booking`);
      setTimeout(() => setError(''), 5000);
    } finally {
      setProcessingAction(prev => {
        const updated = { ...prev };
        delete updated[bookingId];
        return updated;
      });
    }
  };

  const handleApprove = (bookingId) => {
    handleApprovalAction(bookingId, 'approve');
  };

  const handleReject = (bookingId, reason) => {
    handleApprovalAction(bookingId, 'reject', reason);
  };

  const getTimeRemaining = (reservationExpiresAt) => {
    if (!reservationExpiresAt) return 'No timeout';
    
    const now = new Date();
    const expiry = new Date(reservationExpiresAt);
    const diff = expiry - now;
    
    if (diff <= 0) return 'Expired';
    
    const minutes = Math.floor(diff / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);
    
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  const getUrgencyClass = (reservationExpiresAt) => {
    if (!reservationExpiresAt) return '';
    
    const now = new Date();
    const expiry = new Date(reservationExpiresAt);
    const diff = expiry - now;
    const minutes = Math.floor(diff / (1000 * 60));
    
    if (minutes <= 0) return 'expired';
    if (minutes <= 5) return 'urgent';
    if (minutes <= 10) return 'warning';
    return '';
  };

  if (loading) {
    return (
      <div className="reservation-manager loading">
        <div className="spinner"></div>
        <p>Loading pending reservations...</p>
      </div>
    );
  }

  return (
    <div className="reservation-manager">
      <div className="manager-header">
        <h2>Pending Reservations</h2>
        <p>Guests waiting for your approval</p>
        {reservations.length > 0 && (
          <div className="urgency-legend">
            <span className="legend-item expired">Expired</span>
            <span className="legend-item urgent">≤ 5 min</span>
            <span className="legend-item warning">≤ 10 min</span>
            <span className="legend-item normal">Normal</span>
          </div>
        )}
      </div>

      {error && (
        <div className={`message ${error.includes('success') ? 'success' : 'error'}`}>
          {error}
        </div>
      )}

      {reservations.length === 0 ? (
        <div className="no-reservations">
          <div className="empty-state">
            <h3>No Pending Reservations</h3>
            <p>You don't have any reservations waiting for approval.</p>
          </div>
        </div>
      ) : (
        <div className="reservations-list">
          {reservations.map((reservation) => (
            <ReservationCard
              key={reservation._id}
              reservation={reservation}
              onApprove={handleApprove}
              onReject={handleReject}
              isProcessing={processingAction[reservation._id]}
              timeRemaining={getTimeRemaining(reservation.reservationExpiresAt)}
              urgencyClass={getUrgencyClass(reservation.reservationExpiresAt)}
              isHighlighted={highlightedBooking === reservation._id}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const ReservationCard = ({ 
  reservation, 
  onApprove, 
  onReject, 
  isProcessing, 
  timeRemaining, 
  urgencyClass,
  isHighlighted = false
}) => {
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');

  const handleRejectSubmit = () => {
    onReject(reservation._id, rejectReason);
    setShowRejectModal(false);
    setRejectReason('');
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'short',
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const calculateNights = () => {
    const checkIn = new Date(reservation.checkIn);
    const checkOut = new Date(reservation.checkOut);
    const diffTime = Math.abs(checkOut - checkIn);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  return (
    <div className={`reservation-card ${urgencyClass} ${isHighlighted ? 'highlighted' : ''}`}>
      <div className="card-header">
        <div className="guest-info">
          <h3>{reservation.guest?.firstName} {reservation.guest?.lastName}</h3>
          <p className="guest-email">{reservation.guest?.email}</p>
        </div>
        <div className={`timer ${urgencyClass}`}>
          <span className="time-label">Time Remaining:</span>
          <span className="time-value">{timeRemaining}</span>
        </div>
      </div>

      <div className="card-body">
        <div className="property-info">
          <h4>{reservation.property?.title}</h4>
          <p>{reservation.property?.location?.address}</p>
        </div>

        <div className="booking-details">
          <div className="detail-row">
            <span className="label">Check-in:</span>
            <span className="value">{formatDate(reservation.checkIn)}</span>
          </div>
          <div className="detail-row">
            <span className="label">Check-out:</span>
            <span className="value">{formatDate(reservation.checkOut)}</span>
          </div>
          <div className="detail-row">
            <span className="label">Nights:</span>
            <span className="value">{calculateNights()}</span>
          </div>
          <div className="detail-row">
            <span className="label">Guests:</span>
            <span className="value">{reservation.guests}</span>
          </div>
          <div className="detail-row">
            <span className="label">Total Amount:</span>
            <span className="value amount">₦{reservation.totalPrice.toLocaleString()}</span>
          </div>
          <div className="detail-row">
            <span className="label">Your Earnings:</span>
            <span className="value earnings">₦{(reservation.totalPrice * 0.96).toLocaleString()}</span>
          </div>
        </div>

        {reservation.specialRequests && (
          <div className="special-requests">
            <h5>Special Requests:</h5>
            <p>{reservation.specialRequests}</p>
          </div>
        )}
      </div>

      <div className="card-actions">
        <button
          className="approve-btn"
          onClick={() => onApprove(reservation._id)}
          disabled={isProcessing === 'approve' || timeRemaining === 'Expired'}
        >
          {isProcessing === 'approve' ? 'Approving...' : 'Approve'}
        </button>
        <button
          className="reject-btn"
          onClick={() => setShowRejectModal(true)}
          disabled={isProcessing === 'reject' || timeRemaining === 'Expired'}
        >
          {isProcessing === 'reject' ? 'Rejecting...' : 'Reject'}
        </button>
      </div>

      {showRejectModal && (
        <div className="modal-overlay">
          <div className="reject-modal">
            <h3>Reject Reservation</h3>
            <p>Please provide a reason for rejecting this reservation:</p>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Enter reason for rejection (optional)"
              rows="3"
            />
            <div className="modal-actions">
              <button onClick={() => setShowRejectModal(false)} className="cancel-btn">
                Cancel
              </button>
              <button onClick={handleRejectSubmit} className="confirm-reject-btn">
                Reject Reservation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HostReservationManager;