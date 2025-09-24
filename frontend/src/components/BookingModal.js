import React, { useState, useEffect } from 'react';
import DatePicker from 'react-datepicker';
import { usePaystackPayment } from 'react-paystack';
import axios from 'axios';
import 'react-datepicker/dist/react-datepicker.css';
import { usePayment } from '../context/PaymentContext';
import { useAuth } from '../context/AuthContext';

const BookingModal = ({ property, isOpen, onClose, onBookingComplete, approvedBooking }) => {
  const [checkIn, setCheckIn] = useState(new Date());
  const [checkOut, setCheckOut] = useState(new Date());
  const [guests, setGuests] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [bookingStep, setBookingStep] = useState('booking'); // booking, approval-pending, payment, confirmed
  const [createdBooking, setCreatedBooking] = useState(null);
  const [approvalTimer, setApprovalTimer] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState(30 * 60); // 30 minutes in seconds

  const { user } = useAuth();
  const { initializePayment, paymentState, resetPayment, calculateFees } =
    usePayment();
  const initializePaystackPayment = usePaystackPayment();

  // Cleanup effects
  useEffect(() => {
    if (!isOpen) {
      // Reset state when modal closes
      setBookingStep(approvedBooking ? 'payment' : 'booking');
      if (!approvedBooking) {
        setCreatedBooking(null);
      }
      setError('');
      setTimeRemaining(30 * 60);
      resetPayment();
      if (approvalTimer) {
        clearInterval(approvalTimer);
        setApprovalTimer(null);
      }
    }
  }, [isOpen, resetPayment, approvalTimer]);

  // Handle approved booking for payment
  useEffect(() => {
    if (isOpen && approvedBooking) {
      // Set booking details from approved booking
      setCheckIn(new Date(approvedBooking.checkIn));
      setCheckOut(new Date(approvedBooking.checkOut));
      setGuests(approvedBooking.guests);
      setCreatedBooking(approvedBooking);
      setBookingStep('payment'); // Skip directly to payment step
    }
  }, [isOpen, approvedBooking]);

  // Timer for host approval
  useEffect(() => {
    if (bookingStep === 'approval-pending' && timeRemaining > 0) {
      const timer = setInterval(() => {
        setTimeRemaining((prev) => {
          if (prev <= 1) {
            setBookingStep('booking');
            setError('Host approval timed out. Please try booking again.');
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      setApprovalTimer(timer);
      return () => clearInterval(timer);
    }
  }, [bookingStep, timeRemaining]);

  // Add validation function
  const isValidBooking = () => {
    if (!checkOut) return false;
    const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
    return nights > 0;
  };

  const calculateTotalPrice = () => {
    const days = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
    return days * property.price;
  };

  // Format time remaining for display
  const formatTimeRemaining = () => {
    const minutes = Math.floor(timeRemaining / 60);
    const seconds = timeRemaining % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  };

  // Step 1: Create booking reservation (no payment yet)
  const handleBookingReservation = async (e) => {
    e.preventDefault();
    setError('');

    if (!isValidBooking()) {
      setError('Please select a valid check-out date');
      return;
    }

    if (guests < 1 || guests > property.capacity.guests) {
      setError(
        `Number of guests must be between 1 and ${property.capacity.guests}`
      );
      return;
    }

    if (loading) return;
    setLoading(true);

    try {
      // Create booking reservation without payment
      const reservationData = {
        propertyId: property._id,
        checkIn,
        checkOut,
        guests,
        totalPrice: calculateTotalPrice(),
        isReservation: true, // Flag to indicate this is just a reservation
      };

      const response = await axios.post(
        '/api/bookings/reserve',
        reservationData
      );
      setCreatedBooking(response.data);
      setBookingStep('approval-pending');
      setTimeRemaining(30 * 60); // Reset to 30 minutes

      // Start polling for host approval
      startApprovalPolling(response.data._id);
    } catch (error) {
      setError(error.response?.data?.message || 'Reservation failed');
    } finally {
      setLoading(false);
    }
  };

  // Poll for host approval status
  const startApprovalPolling = (bookingId) => {
    const pollInterval = setInterval(async () => {
      try {
        const response = await axios.get(`/api/bookings/${bookingId}/status`);
        const booking = response.data;

        if (
          booking.hostApprovalStatus === 'approved' &&
          booking.status === 'approved'
        ) {
          clearInterval(pollInterval);
          setCreatedBooking(booking);
          setBookingStep('payment');
        } else if (
          booking.hostApprovalStatus === 'rejected' ||
          booking.status === 'rejected'
        ) {
          clearInterval(pollInterval);
          setError('Host rejected your booking request');
          setBookingStep('booking');
        } else if (
          booking.hostApprovalStatus === 'timeout' ||
          booking.status === 'rejected'
        ) {
          clearInterval(pollInterval);
          setError('Host approval timed out. Please try booking again.');
          setBookingStep('booking');
        }
      } catch (error) {
        console.error('Error polling approval status:', error);
      }
    }, 5000); // Poll every 5 seconds

    // Clear polling after 30 minutes
    setTimeout(() => {
      clearInterval(pollInterval);
    }, 30 * 60 * 1000);
  };

  // Step 2: Handle payment after host approval
  const handlePayment = async () => {
    if (!createdBooking || !user) return;

    try {
      const bookingData = {
        bookingId: createdBooking._id,
        amount: createdBooking.totalPrice,
        guestEmail: user.email,
        guestId: user._id,
        hostId: property.host,
        propertyId: property._id,
        propertyTitle: property.title,
      };

      const paymentConfig = await initializePayment(bookingData);

      // Initialize Paystack payment
      const paymentHandler = initializePaystackPayment(paymentConfig);
      paymentHandler();
    } catch (error) {
      setError(error.message || 'Payment initialization failed');
    }
  };

  // Handle successful payment
  useEffect(() => {
    if (paymentState.status === 'success' && createdBooking) {
      setBookingStep('confirmed');
      onBookingComplete(createdBooking);
    }
  }, [paymentState.status, createdBooking, onBookingComplete]);

  if (!isOpen) return null;

  const getStepTitle = () => {
    switch (bookingStep) {
      case 'approval-pending':
        return 'Waiting for Host Approval';
      case 'payment':
        return 'Payment Required';
      case 'confirmed':
        return 'Booking Confirmed';
      default:
        return 'Book Your Stay';
    }
  };

  const feeBreakdown = calculateFees(calculateTotalPrice());

  return (
    <div className='modal-overlay'>
      <div className='modal-content'>
        <div className='modal-header'>
          <h2>{getStepTitle()}</h2>
          <button onClick={onClose} className='close-btn'>
            ×
          </button>
        </div>

        {/* Step 1: Initial Booking Form */}
        {bookingStep === 'booking' && (
          <form onSubmit={handleBookingReservation} className='booking-form'>
            <div className='form-group'>
              <label>Check-in Date</label>
              <DatePicker
                selected={checkIn}
                onChange={setCheckIn}
                minDate={new Date()}
                className='form-control'
              />
            </div>

            <div className='form-group'>
              <label>Check-out Date</label>
              <DatePicker
                selected={checkOut}
                onChange={setCheckOut}
                minDate={new Date(checkIn.getTime() + 24 * 60 * 60 * 1000)}
                placeholderText='Select check-out date'
                className='form-control'
                required
              />
            </div>

            <div className='form-group'>
              <label>Number of Guests</label>
              <input
                type='number'
                value={guests}
                onChange={(e) => setGuests(parseInt(e.target.value))}
                min='1'
                max={property.capacity?.guests || 10}
                className='form-control'
              />
            </div>

            <div className='booking-summary'>
              <p>Price per night: ₦{property.price?.toLocaleString()}</p>
              <p>
                Total nights:{' '}
                {checkOut
                  ? Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24))
                  : 0}
              </p>
              <p>
                <strong>
                  Booking Amount: ₦{calculateTotalPrice().toLocaleString()}
                </strong>
              </p>

              <div className='fee-breakdown'>
                <h4>Payment Breakdown:</h4>
                <p>
                  Booking Amount: ₦
                  {feeBreakdown.originalAmount.toLocaleString()}
                </p>
                <p>
                  Platform Fee (4%): ₦
                  {feeBreakdown.platformFee.toLocaleString()}
                </p>
                <p>
                  Payment Processing Fee: ₦
                  {feeBreakdown.paymentProcessingFee.toLocaleString()}
                </p>
                <p>
                  <strong>
                    Total You'll Pay: ₦
                    {feeBreakdown.guestTotal.toLocaleString()}
                  </strong>
                </p>
                <p>
                  <em>
                    Host will receive: ₦
                    {feeBreakdown.hostEarnings.toLocaleString()}
                  </em>
                </p>
              </div>

              <div className='booking-flow-info'>
                <h4>How it works:</h4>
                <ol>
                  <li>Submit your booking request</li>
                  <li>Host has 30 minutes to accept/reject</li>
                  <li>If approved, you'll be prompted to pay</li>
                  <li>Booking confirmed after payment</li>
                </ol>
              </div>
            </div>

            {error && <div className='error-message'>{error}</div>}

            <button
              type='submit'
              disabled={loading || !isValidBooking()}
              className={`book-btn ${!isValidBooking() ? 'disabled' : ''}`}
            >
              {loading ? 'Submitting Request...' : 'Request to Book'}
            </button>
          </form>
        )}

        {/* Step 2: Waiting for Host Approval */}
        {bookingStep === 'approval-pending' && (
          <div className='approval-pending'>
            <div className='approval-status'>
              <div className='spinner'></div>
              <h3>Waiting for host approval...</h3>
              <p>
                The host has <strong>{formatTimeRemaining()}</strong> to respond
                to your request.
              </p>
            </div>

            {createdBooking && (
              <div className='booking-details'>
                <h4>Your Request Details:</h4>
                <p>
                  Check-in:{' '}
                  {new Date(createdBooking.checkIn).toLocaleDateString()}
                </p>
                <p>
                  Check-out:{' '}
                  {new Date(createdBooking.checkOut).toLocaleDateString()}
                </p>
                <p>Guests: {createdBooking.guests}</p>
                <p>Total: ₦{createdBooking.totalPrice.toLocaleString()}</p>
              </div>
            )}

            <p className='approval-note'>
              You will be automatically notified when the host responds. If no
              response is received within 30 minutes, your request will expire.
            </p>

            {error && <div className='error-message'>{error}</div>}
          </div>
        )}

        {/* Step 3: Payment Required */}
        {bookingStep === 'payment' && (
          <div className='payment-section'>
            <div className='payment-approved'>
              <div className='success-icon'>✅</div>
              <h3>Host Approved Your Booking!</h3>
              <p>Complete your payment to confirm your reservation.</p>
            </div>

            {createdBooking && (
              <div className='payment-summary'>
                <h4>Payment Summary:</h4>
                <p>
                  Booking Amount: ₦
                  {feeBreakdown.originalAmount.toLocaleString()}
                </p>
                <p>
                  Platform Fee (4%): ₦
                  {feeBreakdown.platformFee.toLocaleString()}
                </p>
                <p>
                  Payment Processing Fee: ₦
                  {feeBreakdown.paymentProcessingFee.toLocaleString()}
                </p>
                <p className='total-amount'>
                  <strong>
                    Total to Pay: ₦{feeBreakdown.guestTotal.toLocaleString()}
                  </strong>
                </p>
              </div>
            )}

            {error && <div className='error-message'>{error}</div>}

            <button
              onClick={handlePayment}
              disabled={paymentState.isProcessing}
              className='payment-btn'
            >
              {paymentState.isProcessing ? 'Processing Payment...' : 'Pay Now'}
            </button>

            <p className='payment-note'>
              You will be redirected to Paystack to complete your payment
              securely.
            </p>
          </div>
        )}

        {/* Step 4: Booking Confirmed */}
        {bookingStep === 'confirmed' && (
          <div className='booking-confirmed'>
            <div className='success-icon'>🎉</div>
            <h3>Booking Confirmed!</h3>
            <p>Your payment has been processed successfully.</p>

            {createdBooking && (
              <div className='confirmation-details'>
                <h4>Booking Details:</h4>
                <p>Booking ID: {createdBooking._id}</p>
                <p>
                  Check-in:{' '}
                  {new Date(createdBooking.checkIn).toLocaleDateString()}
                </p>
                <p>
                  Check-out:{' '}
                  {new Date(createdBooking.checkOut).toLocaleDateString()}
                </p>
                <p>Guests: {createdBooking.guests}</p>
                <p>Amount Paid: ₦{feeBreakdown.guestTotal.toLocaleString()}</p>
              </div>
            )}

            <button onClick={onClose} className='confirm-btn'>
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default BookingModal;
