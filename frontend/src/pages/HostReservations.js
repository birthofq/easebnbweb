import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import HostReservationManager from '../components/HostReservationManager';

const HostReservations = () => {
  const { user, isHost } = useAuth();
  const [searchParams] = useSearchParams();
  const [highlightedBooking, setHighlightedBooking] = useState(null);

  useEffect(() => {
    // Check if we have a specific booking to highlight from notification
    const bookingId = searchParams.get('booking');
    if (bookingId) {
      setHighlightedBooking(bookingId);
      
      // Clear the highlight after a few seconds
      const timer = setTimeout(() => {
        setHighlightedBooking(null);
      }, 5000);
      
      return () => clearTimeout(timer);
    }
  }, [searchParams]);

  if (!user) {
    return (
      <div className='booking-history'>
        <div className='error-message'>
          Please log in to view reservations
        </div>
      </div>
    );
  }

  if (!isHost()) {
    return (
      <div className='booking-history'>
        <div className='error-message'>
          Access denied. Only hosts can view reservations.
        </div>
      </div>
    );
  }

  return (
    <div className='booking-history'>
      <div className='booking-history-page-header'>
        <h1>Host Reservations</h1>
        <p>Manage your property bookings and reservation requests</p>
      </div>

      <HostReservationManager highlightedBooking={highlightedBooking} />
    </div>
  );
};

export default HostReservations;