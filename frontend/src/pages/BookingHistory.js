import React, { useState, useEffect } from 'react';
import axios from 'axios';

const BookingHistory = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadBookings();
  }, []);

  const loadBookings = async () => {
    try {
      const response = await axios.get('/api/bookings/my-bookings');
      setBookings(response.data);
    } catch (error) {
      console.error('Error loading bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredBookings = bookings.filter((booking) => {
    if (filter === 'all') return true;
    return booking.status === filter;
  });

  const cancelBooking = async (bookingId) => {
    try {
      await axios.put(`/api/bookings/${bookingId}`, { status: 'cancelled' });
      loadBookings();
    } catch (error) {
      console.error('Error canceling booking:', error);
    }
  };

  if (loading) return <div className='loading'>Loading bookings...</div>;

  return (
    <div className='booking-history'>
      <div className='page-header'>
        <h1>My Bookings</h1>
        <div className='filter-buttons'>
          <button
            className={filter === 'all' ? 'active' : ''}
            onClick={() => setFilter('all')}
          >
            All
          </button>
          <button
            className={filter === 'pending' ? 'active' : ''}
            onClick={() => setFilter('pending')}
          >
            Pending
          </button>
          <button
            className={filter === 'confirmed' ? 'active' : ''}
            onClick={() => setFilter('confirmed')}
          >
            Confirmed
          </button>
          <button
            className={filter === 'completed' ? 'active' : ''}
            onClick={() => setFilter('completed')}
          >
            Completed
          </button>
        </div>
      </div>

      <div className='bookings-grid'>
        {filteredBookings.length > 0 ? (
          filteredBookings.map((booking) => (
            <div key={booking._id} className='booking-card'>
              <div className='booking-image'>
                <img
                  src={booking.property.images[0] || '/placeholder-image.jpg'}
                  alt={booking.property.title}
                />
              </div>

              <div className='booking-details'>
                <h3>{booking.property.title}</h3>
                <p className='booking-location'>
                  {booking.property.location.city},{' '}
                  {booking.property.location.country}
                </p>

                <div className='booking-dates'>
                  <p>
                    Check-in: {new Date(booking.checkIn).toLocaleDateString()}
                  </p>
                  <p>
                    Check-out: {new Date(booking.checkOut).toLocaleDateString()}
                  </p>
                </div>

                <div className='booking-info'>
                  <p>Guests: {booking.guests}</p>
                  <p>Total: ${booking.totalPrice}</p>
                  <span className={`status ${booking.status}`}>
                    {booking.status}
                  </span>
                </div>

                {booking.status === 'pending' && (
                  <button
                    onClick={() => cancelBooking(booking._id)}
                    className='cancel-btn'
                  >
                    Cancel Booking
                  </button>
                )}
              </div>
            </div>
          ))
        ) : (
          <p>No bookings found</p>
        )}
      </div>
    </div>
  );
};

export default BookingHistory;
