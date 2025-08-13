import { useEffect, useState } from 'react';
import axios from 'axios';

const PaymentHistory = () => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchPaymentHistory = async () => {
      try {
        const response = await axios.get('/api/payments/history');
        setPayments(response.data.payments);
      } catch (err) {
        setError('Failed to fetch payment history');
      } finally {
        setLoading(false);
      }
    };

    fetchPaymentHistory();
  }, []);

  if (loading) return <div>Loading...</div>;
  if (error) return <div className='error'>{error}</div>;

  return (
    <div className='payment-history'>
      <h2>Payment History</h2>
      <div className='payments-list'>
        {payments.map((payment) => (
          <div key={payment._id} className='payment-item'>
            <h3>{payment.propertyId.name}</h3>
            <p>Amount: ₦{payment.totalPrice}</p>
            <p>Status: {payment.paymentStatus}</p>
            <p>Date: {new Date(payment.createdAt).toLocaleDateString()}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PaymentHistory;
