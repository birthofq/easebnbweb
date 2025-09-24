import { createContext, useContext, useState, useCallback } from 'react';
import axios from 'axios';

const PaymentContext = createContext(null);

export const PaymentProvider = ({ children }) => {
  const [paymentState, setPaymentState] = useState({
    isProcessing: false,
    error: null,
    reference: null,
    bookingId: null,
    amount: 0,
    status: 'idle', // idle, pending, processing, success, failed
  });

  // Initialize Paystack payment
  const initializePayment = useCallback(async (bookingData) => {
    try {
      setPaymentState(prev => ({ 
        ...prev, 
        isProcessing: true, 
        error: null,
        status: 'processing'
      }));

      // Generate payment reference
      const reference = `booking-${bookingData.bookingId}-${Date.now()}`;
      
      // Calculate fees (4% platform fee + payment processing)
      const platformFee = Math.round(bookingData.amount * 0.04); // 4%
      const paymentProcessingFee = Math.round(bookingData.amount * 0.015) + 100; // 1.5% + ₦1
      const totalAmount = bookingData.amount + paymentProcessingFee; // Guest pays processing fee

      // Validate required environment variable
      console.log('🔑 Paystack environment check:', {
        hasKey: !!process.env.REACT_APP_PAYSTACK_PUBLIC_KEY,
        keyLength: process.env.REACT_APP_PAYSTACK_PUBLIC_KEY?.length,
        keyPreview: process.env.REACT_APP_PAYSTACK_PUBLIC_KEY?.substring(0, 10) + '...'
      });
      
      if (!process.env.REACT_APP_PAYSTACK_PUBLIC_KEY) {
        throw new Error('Paystack public key is not configured');
      }

      // Validate required fields
      console.log('📋 Payment data validation:', {
        bookingId: bookingData.bookingId,
        amount: bookingData.amount,
        guestEmail: bookingData.guestEmail,
        totalAmount: totalAmount,
        totalAmountKobo: totalAmount * 100
      });
      
      if (!bookingData.bookingId || !bookingData.amount || !bookingData.guestEmail) {
        throw new Error('Invalid transaction parameters');
      }

      const config = {
        reference,
        email: bookingData.guestEmail,
        amount: totalAmount * 100, // Convert to kobo
        key: process.env.REACT_APP_PAYSTACK_PUBLIC_KEY, // Paystack expects 'key' not 'publicKey'
        currency: 'NGN',
        metadata: {
          bookingId: bookingData.bookingId,
          guestId: bookingData.guestId,
          hostId: bookingData.hostId,
          propertyId: bookingData.propertyId,
          platformFee,
          paymentProcessingFee,
          originalAmount: bookingData.amount,
          custom_fields: [
            {
              display_name: "Booking ID",
              variable_name: "booking_id",
              value: bookingData.bookingId
            },
            {
              display_name: "Property",
              variable_name: "property",
              value: bookingData.propertyTitle
            }
          ]
        },
        onSuccess: (response) => handlePaymentSuccess(response, bookingData),
        onClose: () => handlePaymentClose(),
      };

      setPaymentState(prev => ({ 
        ...prev, 
        reference,
        amount: totalAmount,
        bookingId: bookingData.bookingId,
        status: 'pending'
      }));

      console.log('💳 Final Paystack config:', {
        reference: config.reference,
        email: config.email,
        amount: config.amount,
        key: config.key?.substring(0, 10) + '...',
        currency: config.currency
      });

      return config;

    } catch (error) {
      setPaymentState(prev => ({ 
        ...prev, 
        isProcessing: false, 
        error: error.message,
        status: 'failed'
      }));
      throw error;
    }
  }, []);

  // Handle successful payment
  const handlePaymentSuccess = useCallback(async (response, bookingData) => {
    try {
      setPaymentState(prev => ({ 
        ...prev, 
        status: 'processing'
      }));

      // Verify payment on backend
      const verificationResult = await axios.post('/api/payments/verify', {
        reference: response.reference,
        bookingId: bookingData.bookingId,
        paystackResponse: response
      });

      if (verificationResult.data.success) {
        setPaymentState(prev => ({ 
          ...prev, 
          isProcessing: false, 
          status: 'success',
          error: null
        }));

        return {
          success: true,
          booking: verificationResult.data.booking,
          transaction: verificationResult.data.transaction
        };
      } else {
        throw new Error(verificationResult.data.message || 'Payment verification failed');
      }

    } catch (error) {
      setPaymentState(prev => ({ 
        ...prev, 
        isProcessing: false, 
        error: error.message,
        status: 'failed'
      }));
      
      return {
        success: false,
        error: error.message
      };
    }
  }, []);

  // Handle payment closure/cancellation
  const handlePaymentClose = useCallback(() => {
    setPaymentState(prev => ({ 
      ...prev, 
      isProcessing: false,
      status: 'idle'
    }));
  }, []);

  // Reset payment state
  const resetPayment = useCallback(() => {
    setPaymentState({
      isProcessing: false,
      error: null,
      reference: null,
      bookingId: null,
      amount: 0,
      status: 'idle',
    });
  }, []);

  // Get payment fees breakdown
  const calculateFees = useCallback((amount) => {
    const platformFee = Math.round(amount * 0.04); // 4% platform fee
    const paymentProcessingFee = Math.round(amount * 0.015) + 100; // 1.5% + ₦1
    const hostEarnings = amount - platformFee;
    const guestTotal = amount + paymentProcessingFee;

    return {
      originalAmount: amount,
      platformFee,
      paymentProcessingFee,
      hostEarnings,
      guestTotal,
      feeBreakdown: {
        'Booking Amount': amount,
        'Platform Fee (4%)': platformFee,
        'Payment Processing Fee': paymentProcessingFee,
        'Total Amount': guestTotal
      }
    };
  }, []);

  const contextValue = {
    paymentState,
    initializePayment,
    handlePaymentSuccess,
    handlePaymentClose,
    resetPayment,
    calculateFees,
    // Backward compatibility
    paymentStatus: paymentState,
    setPaymentStatus: setPaymentState,
  };

  return (
    <PaymentContext.Provider value={contextValue}>
      {children}
    </PaymentContext.Provider>
  );
};

export const usePayment = () => {
  const context = useContext(PaymentContext);
  if (!context) {
    throw new Error('usePayment must be used within a PaymentProvider');
  }
  return context;
};
