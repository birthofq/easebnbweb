import { useState } from 'react';
import axios from 'axios';
import { usePayment } from '../../context/PaymentContext';

const PaymentInitiation = ({ bookingId, totalPrice }) => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { setPaymentStatus } = usePayment();

  const initiatePayment = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data } = await axios.post('/api/payments/initiate', {
        bookingId,
      });

      setPaymentStatus({
        isProcessing: true,
        bookingId,
        reference: data.reference,
        error: null,
      });

      // Redirect to Paystack
      window.location.href = data.authorization_url;
    } catch (err) {
      const errorMessage =
        err.response?.data?.message || 'Payment initiation failed';
      setError(errorMessage);
      setPaymentStatus({ isProcessing: false, error: errorMessage });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='payment-card'>
      <h2>Complete Your Booking</h2>
      <p>Total Amount: ₦{totalPrice}</p>
      <button onClick={initiatePayment} disabled={loading}>
        {loading ? 'Processing...' : 'Pay Now'}
      </button>
      {error && <p className='payment-error'>{error}</p>}
    </div>
  );
};

export default PaymentInitiation;
