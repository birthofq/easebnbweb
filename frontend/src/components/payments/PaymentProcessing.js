import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function PaymentProcessing() {
  const { bookingId } = useParams();
  const [status, setStatus] = useState('processing');
  const [message, setMessage] = useState('Verifying payment...');
  const navigate = useNavigate();

  useEffect(() => {
    const verifyPayment = async () => {
      try {
        const bookingRes = await axios.get(`/api/bookings/${bookingId}`);
        if (!bookingRes.data?.paymentReference) {
          setStatus('failed');
          setMessage('No payment reference found.');
          return;
        }

        const reference = bookingRes.data.paymentReference;
        const verifyRes = await axios.get(`/api/payments/verify/${reference}`);

        if (verifyRes.data.success) {
          setStatus('paid');
          setMessage('Payment successful. Awaiting host approval.');
          setTimeout(() => navigate(`/bookings/${bookingId}`), 3000);
        } else {
          setStatus('failed');
          setMessage('Payment failed. Please try again.');
        }
      } catch (error) {
        setStatus('failed');
        setMessage('Error verifying payment.');
      }
    };

    verifyPayment();
  }, [bookingId, navigate]);

  return (
    <div className='payment-processing'>
      <h1>{status === 'processing' ? 'Processing Payment...' : message}</h1>
      {status === 'processing' && (
        <p>Please wait while we verify your payment.</p>
      )}
    </div>
  );
}
