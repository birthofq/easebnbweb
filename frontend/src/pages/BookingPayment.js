import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PaystackButton } from 'react-paystack';
import axios from 'axios';

const BookingPayment = () => {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paymentLoading, setPaymentLoading] = useState(false);

  const handlePaymentSuccess = async (response) => {
    try {
      console.log('✅ Payment successful:', response);

      // Verify payment with backend
      const verificationResult = await axios.post('/api/payments/verify', {
        reference: response.reference,
        bookingId: booking._id,
        paystackResponse: response,
      });

      if (verificationResult.data.success) {
        console.log('✅ Payment verified successfully');
        setPaymentLoading(false);
        navigate(`/bookings/${booking._id}/confirmation`);
      } else {
        console.error(
          '❌ Payment verification failed:',
          verificationResult.data.message
        );
        setError(
          verificationResult.data.message || 'Payment verification failed'
        );
        setPaymentLoading(false);
      }
    } catch (error) {
      console.error('❌ Payment verification error:', error);
      setError(error.response?.data?.message || 'Payment verification failed');
      setPaymentLoading(false);
    }
  };

  const handlePaymentClose = () => {
    console.log('❌ Payment closed');
    setPaymentLoading(false);
  };

  // Paystack configuration for PaystackButton
  const getPaystackProps = () => {
    if (!booking || !user) return null;

    return {
      reference: `booking-${booking._id}-${Date.now()}`,
      email: user.email,
      amount: Math.round(
        (booking.totalPrice + Math.round(booking.totalPrice * 0.015) + 100) *
          100
      ), // Convert to kobo
      publicKey: process.env.REACT_APP_PAYSTACK_PUBLIC_KEY,
      currency: 'NGN',
      metadata: {
        bookingId: booking._id,
        guestId: user._id,
        hostId: booking.property.host?._id || booking.property.host,
        propertyId: booking.property._id,
        propertyTitle: booking.property.title,
      },
      onSuccess: handlePaymentSuccess,
      onClose: handlePaymentClose,
      text: paymentLoading
        ? 'Processing...'
        : `Pay ₦${booking.totalPrice.toLocaleString()}`,
      className: 'btn-primary payment-btn',
    };
  };

  useEffect(() => {
    loadBooking();
  }, [bookingId]);

  const loadBooking = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`/api/bookings/${bookingId}/status`);
      const bookingData = response.data;

      // Verify this booking belongs to the user and is approved
      if (bookingData.guest._id !== user._id) {
        setError('Unauthorized access to this booking');
        return;
      }

      console.log('Booking validation check:', {
        hostApprovalStatus: bookingData.hostApprovalStatus,
        paymentStatus: bookingData.paymentStatus,
        bookingStatus: bookingData.status,
      });

      if (
        bookingData.hostApprovalStatus !== 'approved' ||
        bookingData.paymentStatus !== 'pending'
      ) {
        setError(
          `This booking is not available for payment. Host approval: ${bookingData.hostApprovalStatus}, Payment status: ${bookingData.paymentStatus}, Booking status: ${bookingData.status}`
        );
        return;
      }

      setBooking(bookingData);
      console.log('Loaded booking data:', bookingData);
    } catch (error) {
      console.error('Error loading booking:', error);
      setError('Failed to load booking details');
    } finally {
      setLoading(false);
    }
  };

  // Payment is now handled directly by PaystackButton component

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
      <div className='payment-page'>
        <div className='loading'>
          <div className='spinner'></div>
          <p>Loading booking details...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className='payment-page'>
        <div className='error-state'>
          <h2>Unable to Load Payment</h2>
          <p>{error}</p>
          <button
            onClick={() => navigate('/bookings')}
            className='btn btn-secondary'
          >
            Go to My Bookings
          </button>
        </div>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className='payment-page'>
        <div className='error-state'>
          <h2>Booking Not Found</h2>
          <p>
            The booking you're looking for doesn't exist or is no longer
            available for payment.
          </p>
          <button
            onClick={() => navigate('/bookings')}
            className='btn btn-secondary'
          >
            Go to My Bookings
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className='payment-page'>
      <div className='payment-header'>
        <h1>🎉 Complete Your Booking Payment</h1>
        <p>
          Your host has approved your booking request. Complete the payment to
          confirm your stay.
        </p>
      </div>

      <div className='payment-content'>
        <div className='booking-summary'>
          <div className='property-info'>
            <h2>{booking.property.title}</h2>
            <p className='property-location'>
              {booking.property.location?.address}
            </p>
          </div>

          <div className='booking-details'>
            <div className='detail-group'>
              <h3>Stay Details</h3>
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
              <h3>Payment Summary</h3>
              <div className='detail-item'>
                <span className='label'>Total Amount:</span>
                <span className='value amount'>
                  ₦{booking.totalPrice.toLocaleString()}
                </span>
              </div>
              <div className='detail-item'>
                <span className='label'>Booking ID:</span>
                <span className='value'>{booking._id}</span>
              </div>
            </div>
          </div>
        </div>

        <div className='payment-section'>
          <div className='payment-card'>
            <h3>Payment Information</h3>
            <p>
              You'll be redirected to Paystack to complete your secure payment.
            </p>

            {error && (
              <div className='error-message'>
                <p>{error}</p>
              </div>
            )}

            <div className='payment-actions'>
              {booking && user && getPaystackProps() ? (
                <PaystackButton
                  {...getPaystackProps()}
                  disabled={paymentLoading}
                  onClick={() => {
                    console.log(
                      '💳 Initializing Paystack payment for booking:',
                      booking._id
                    );
                    setPaymentLoading(true);
                    setError(''); // Clear any previous errors
                  }}
                />
              ) : (
                <button className='btn-primary payment-btn' disabled>
                  Loading...
                </button>
              )}

              <button
                onClick={() => navigate('/bookings')}
                className='btn btn-secondary'
                disabled={paymentLoading}
              >
                Cancel
              </button>
            </div>

            <div className='payment-security'>
              <p>🔒 Your payment is secured by Paystack</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingPayment;
