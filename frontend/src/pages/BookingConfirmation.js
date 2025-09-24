import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const BookingConfirmation = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadBooking();
  }, [bookingId]);

  const loadBooking = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/bookings/${bookingId}/status`);
      const bookingData = response.data;

      // Verify this booking belongs to the user
      if (bookingData.guest._id !== user._id) {
        setError('Unauthorized access to this booking');
        return;
      }

      setBooking(bookingData);
    } catch (error) {
      console.error('Error loading booking:', error);
      setError('Failed to load booking details');
    } finally {
      setLoading(false);
    }
  };

  const calculateNights = () => {
    if (!booking) return 0;
    const checkIn = new Date(booking.checkIn);
    const checkOut = new Date(booking.checkOut);
    const diffTime = Math.abs(checkOut - checkIn);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className='confirmation-page'>
        <div className='loading'>
          <div className='spinner'></div>
          <p>Loading booking confirmation...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className='confirmation-page'>
        <div className='error-state'>
          <h2>Unable to Load Confirmation</h2>
          <p>{error}</p>
          <button
            onClick={() => navigate('/bookings')}
            className='btn-secondary'
          >
            Go to My Bookings
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className='confirmation-page'>
      <div className='confirmation-header'>
        <div className='success-icon'>✅</div>
        <h1>Booking Confirmed!</h1>
        <p>Thank you for your payment. Your booking has been confirmed.</p>
      </div>

      <div className='confirmation-content'>
        <div className='booking-card'>
          <div className='property-info'>
            <h2>{booking.property.title}</h2>
            <p className='property-location'>
              {booking.property.location?.address}
            </p>
          </div>

          <div className='booking-details'>
            <div className='detail-group'>
              <h3>Your Stay</h3>
              <div className='detail-item'>
                <span className='label'>Check-in:</span>
                <span className='value'>{formatDate(booking.checkIn)}</span>
              </div>
              <div className='detail-item'>
                <span className='label'>Check-out:</span>
                <span className='value'>{formatDate(booking.checkOut)}</span>
              </div>
              <div className='detail-item'>
                <span className='label'>Nights:</span>
                <span className='value'>{calculateNights()}</span>
              </div>
              <div className='detail-item'>
                <span className='label'>Guests:</span>
                <span className='value'>{booking.guests}</span>
              </div>
            </div>

            <div className='detail-group'>
              <h3>Payment Details</h3>
              <div className='detail-item'>
                <span className='label'>Total Paid:</span>
                <span className='value amount'>
                  ₦{booking.totalPrice.toLocaleString()}
                </span>
              </div>
              <div className='detail-item'>
                <span className='label'>Booking ID:</span>
                <span className='value'>{booking._id}</span>
              </div>
              <div className='detail-item'>
                <span className='label'>Status:</span>
                <span className='value status confirmed'>{booking.status}</span>
              </div>
            </div>
          </div>
        </div>

        <div className='next-steps'>
          <h3>What's Next?</h3>
          <div className='steps'>
            <div className='step'>
              <div className='step-number'>1</div>
              <div className='step-content'>
                <h4>Check your email</h4>
                <p>
                  You should receive a confirmation email with all booking
                  details and check-in instructions.
                </p>
              </div>
            </div>
            <div className='step'>
              <div className='step-number'>2</div>
              <div className='step-content'>
                <h4>Contact your host</h4>
                <p>
                  Your host may reach out with additional details about your
                  stay.
                </p>
              </div>
            </div>
            <div className='step'>
              <div className='step-number'>3</div>
              <div className='step-content'>
                <h4>Prepare for your trip</h4>
                <p>Plan your journey and get ready for an amazing stay!</p>
              </div>
            </div>
          </div>
        </div>

        <div className='confirmation-actions'>
          <button
            onClick={() => navigate('/bookings')}
            className='btn btn-primary'
          >
            View My Bookings
          </button>
          <button
            onClick={() => navigate(`/property/${booking.property._id}`)}
            className='btn btn-secondary'
          >
            Back to Property
          </button>
        </div>
      </div>
    </div>
  );
};

export default BookingConfirmation;
