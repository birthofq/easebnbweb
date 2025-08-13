import { createContext, useContext, useState } from 'react';

const PaymentContext = createContext(null);

export const PaymentProvider = ({ children }) => {
  const [paymentStatus, setPaymentStatus] = useState({
    isProcessing: false,
    error: null,
    reference: null,
    bookingId: null,
  });

  return (
    <PaymentContext.Provider value={{ paymentStatus, setPaymentStatus }}>
      {children}
    </PaymentContext.Provider>
  );
};

export const usePayment = () => useContext(PaymentContext);
