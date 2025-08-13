import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const PropertyBookings = () => {
  const { id } = useParams(); // Property ID from URL
  const navigate = useNavigate();
  const { hasPermission } = useAuth();

  const [property, setProperty] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // all, pending, confirmed, completed, cancelled
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadPropertyAndBookings();
  }, [id]);

  const loadPropertyAndBookings = async () => {
    try {
      setLoading(true);

      // Load property details
      const propertyResponse = await fetch(`/api/properties/${id}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (!propertyResponse.ok) {
        throw new Error('Property not found');
      }

      const propertyData = await propertyResponse.json();
      setProperty(propertyData);

      // Load bookings for this property
      const bookingsResponse = await fetch(`/api/bookings/property/${id}`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (bookingsResponse.ok) {
        const bookingsData = await bookingsResponse.json();
        setBookings(bookingsData);
      } else {
        setBookings([]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusUpdate = async (bookingId, newStatus) => {
    try {
      const response = await fetch(`/api/bookings/${bookingId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (!response.ok) {
        throw new Error('Failed to update booking status');
      }

      // Reload bookings
      loadPropertyAndBookings();
    } catch (err) {
      setError('Failed to update booking status');
    }
  };

  const filteredBookings = bookings.filter((booking) => {
    // Filter by status
    let statusMatch = true;
    if (filter !== 'all') {
      statusMatch = booking.status === filter;
    }

    // Filter by search term (guest name or booking ID)
    const searchMatch =
      searchTerm === '' ||
      booking.guest?.firstName
        ?.toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      booking.guest?.lastName
        ?.toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      booking._id.toLowerCase().includes(searchTerm.toLowerCase());

    return statusMatch && searchMatch;
  });

  const getBookingStats = () => {
    const stats = {
      total: bookings.length,
      pending: bookings.filter((b) => b.status === 'pending').length,
      confirmed: bookings.filter((b) => b.status === 'confirmed').length,
      completed: bookings.filter((b) => b.status === 'completed').length,
      cancelled: bookings.filter((b) => b.status === 'cancelled').length,
    };

    const totalRevenue = bookings
      .filter((b) => ['confirmed', 'completed'].includes(b.status))
      .reduce((sum, b) => sum + (b.totalPrice || 0), 0);

    return { ...stats, totalRevenue };
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'status-pending';
      case 'confirmed':
        return 'status-confirmed';
      case 'completed':
        return 'status-completed';
      case 'cancelled':
        return 'status-cancelled';
      default:
        return 'status-pending';
    }
  };

  if (loading) {
    return (
      <div className='property-bookings'>
        <div className='loading-spinner'>Loading bookings...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className='property-bookings'>
        <div className='error-message'>{error}</div>
        <button onClick={() => navigate('/my-properties')} className='back-btn'>
          Back to Properties
        </button>
      </div>
    );
  }

  const stats = getBookingStats();

  return (
    <div className='property-bookings'>
      {/* Header */}
      <div className='page-header'>
        <div className='header-content'>
          <div className='breadcrumb'>
            <Link to='/my-properties'>My Properties</Link>
            <span> / </span>
            <span>{property?.title}</span>
            <span> / </span>
            <span>Bookings</span>
          </div>
          <h1>Property Bookings</h1>
          <div className='property-info'>
            <h2>{property?.title}</h2>
            <p>
              {property?.location?.city}, {property?.location?.state}
            </p>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className='stats-grid'>
        <div className='stat-card'>
          <div className='stat-number'>{stats.total}</div>
          <div className='stat-label'>Total Bookings</div>
        </div>
        <div className='stat-card'>
          <div className='stat-number'>{stats.pending}</div>
          <div className='stat-label'>Pending</div>
        </div>
        <div className='stat-card'>
          <div className='stat-number'>{stats.confirmed}</div>
          <div className='stat-label'>Confirmed</div>
        </div>
        <div className='stat-card'>
          <div className='stat-number'>{stats.completed}</div>
          <div className='stat-label'>Completed</div>
        </div>
        <div className='stat-card revenue'>
          <div className='stat-number'>
            {formatCurrency(stats.totalRevenue)}
          </div>
          <div className='stat-label'>Total Revenue</div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className='controls-section'>
        <div className='filter-tabs'>
          <button
            className={`filter-tab ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All Bookings
          </button>
          <button
            className={`filter-tab ${filter === 'pending' ? 'active' : ''}`}
            onClick={() => setFilter('pending')}
          >
            Pending
          </button>
          <button
            className={`filter-tab ${filter === 'confirmed' ? 'active' : ''}`}
            onClick={() => setFilter('confirmed')}
          >
            Confirmed
          </button>
          <button
            className={`filter-tab ${filter === 'completed' ? 'active' : ''}`}
            onClick={() => setFilter('completed')}
          >
            Completed
          </button>
          <button
            className={`filter-tab ${filter === 'cancelled' ? 'active' : ''}`}
            onClick={() => setFilter('cancelled')}
          >
            Cancelled
          </button>
        </div>

        <div className='search-box'>
          <input
            type='text'
            placeholder='Search by guest name or booking ID...'
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Bookings List */}
      {filteredBookings.length === 0 ? (
        <div className='empty-state'>
          {bookings.length === 0 ? (
            <>
              <div className='empty-icon'>📅</div>
              <h3>No bookings yet</h3>
              <p>This property hasn't received any bookings yet.</p>
            </>
          ) : (
            <>
              <div className='empty-icon'>🔍</div>
              <h3>No bookings found</h3>
              <p>Try adjusting your filters or search terms.</p>
            </>
          )}
        </div>
      ) : (
        <div className='bookings-list'>
          {filteredBookings.map((booking) => (
            <BookingCard
              key={booking._id}
              booking={booking}
              onStatusUpdate={handleStatusUpdate}
              hasPermission={hasPermission}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const BookingCard = ({ booking, onStatusUpdate, hasPermission }) => {
  const [showActions, setShowActions] = useState(false);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(amount);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return 'status-pending';
      case 'confirmed':
        return 'status-confirmed';
      case 'completed':
        return 'status-completed';
      case 'cancelled':
        return 'status-cancelled';
      default:
        return 'status-pending';
    }
  };

  const canUpdateStatus = (currentStatus, newStatus) => {
    if (!hasPermission('manage_bookings')) return false;

    const allowedTransitions = {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['completed', 'cancelled'],
      completed: [],
      cancelled: [],
    };

    return allowedTransitions[currentStatus]?.includes(newStatus);
  };

  const getDaysBetween = (checkIn, checkOut) => {
    const start = new Date(checkIn);
    const end = new Date(checkOut);
    const diffTime = Math.abs(end - start);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  return (
    <div className='booking-card'>
      <div className='booking-header'>
        <div className='guest-info'>
          <div className='guest-avatar'>
            {booking.guest?.firstName?.[0]}
            {booking.guest?.lastName?.[0]}
          </div>
          <div className='guest-details'>
            <h3>
              {booking.guest?.firstName} {booking.guest?.lastName}
            </h3>
            <p>{booking.guest?.email}</p>
          </div>
        </div>

        <div className={`booking-status ${getStatusColor(booking.status)}`}>
          {booking.status}
        </div>
      </div>

      <div className='booking-details'>
        <div className='booking-dates'>
          <div className='date-section'>
            <label>Check-in</label>
            <span>{formatDate(booking.checkIn)}</span>
          </div>
          <div className='date-section'>
            <label>Check-out</label>
            <span>{formatDate(booking.checkOut)}</span>
          </div>
          <div className='date-section'>
            <label>Duration</label>
            <span>
              {getDaysBetween(booking.checkIn, booking.checkOut)} nights
            </span>
          </div>
        </div>

        <div className='booking-meta'>
          <div className='meta-item'>
            <label>Guests</label>
            <span>
              {booking.guests} guest{booking.guests > 1 ? 's' : ''}
            </span>
          </div>
          <div className='meta-item'>
            <label>Total Price</label>
            <span className='price'>
              {formatCurrency(booking.totalPrice || 0)}
            </span>
          </div>
          <div className='meta-item'>
            <label>Booking Date</label>
            <span>{formatDate(booking.createdAt)}</span>
          </div>
        </div>

        {booking.specialRequests && (
          <div className='special-requests'>
            <label>Special Requests</label>
            <p>{booking.specialRequests}</p>
          </div>
        )}
      </div>

      {hasPermission('manage_bookings') && (
        <div className='booking-actions'>
          <div className='action-buttons'>
            {canUpdateStatus(booking.status, 'confirmed') && (
              <button
                onClick={() => onStatusUpdate(booking._id, 'confirmed')}
                className='action-btn confirm-btn'
              >
                Confirm
              </button>
            )}

            {canUpdateStatus(booking.status, 'completed') && (
              <button
                onClick={() => onStatusUpdate(booking._id, 'completed')}
                className='action-btn complete-btn'
              >
                Mark Complete
              </button>
            )}

            {canUpdateStatus(booking.status, 'cancelled') && (
              <button
                onClick={() => onStatusUpdate(booking._id, 'cancelled')}
                className='action-btn cancel-btn'
              >
                Cancel
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default PropertyBookings;
