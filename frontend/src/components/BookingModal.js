import React, { useState } from 'react';
import DatePicker from 'react-datepicker';
import axios from 'axios';
import 'react-datepicker/dist/react-datepicker.css';

const BookingModal = ({ property, isOpen, onClose, onBookingComplete }) => {
  const [checkIn, setCheckIn] = useState(new Date());
  const [checkOut, setCheckOut] = useState(new Date());
  const [guests, setGuests] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const calculateTotalPrice = () => {
    const days = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
    return days * property.price;
  };

  const handleBooking = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const bookingData = {
        propertyId: property._id,
        checkIn,
        checkOut,
        guests,
        totalPrice: calculateTotalPrice(),
      };

      const response = await axios.post('/api/bookings', bookingData);
      onBookingComplete(response.data);
      onClose();
    } catch (error) {
      setError(error.response?.data?.message || 'Booking failed');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className='modal-overlay'>
      <div className='modal-content'>
        <div className='modal-header'>
          <h2>Book Your Stay</h2>
          <button onClick={onClose} className='close-btn'>
            ×
          </button>
        </div>

        <form onSubmit={handleBooking} className='booking-form'>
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
              minDate={checkIn}
              className='form-control'
            />
          </div>

          <div className='form-group'>
            <label>Number of Guests</label>
            <input
              type='number'
              value={guests}
              onChange={(e) => setGuests(parseInt(e.target.value))}
              min='1'
              max={property.capacity.guests}
              className='form-control'
            />
          </div>

          <div className='booking-summary'>
            <p>Price per night: ${property.price}</p>
            <p>
              Total nights:{' '}
              {Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24))}
            </p>
            <p>
              <strong>Total Price: ${calculateTotalPrice()}</strong>
            </p>
          </div>

          {error && <div className='error-message'>{error}</div>}

          <button type='submit' disabled={loading} className='book-btn'>
            {loading ? 'Processing...' : 'Book Now'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default BookingModal;
