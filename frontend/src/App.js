// frontend/src/App.js - Updated with proper action props restored
import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { PropertyProvider } from './context/PropertyContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import PropertyDetails from './pages/PropertyDetails';
import Dashboard from './pages/Dashboard';
import BookingHistory from './pages/BookingHistory';
import AddProperty from './pages/AddProperty';
import Profile from './pages/Profile';
import BecomeHost from './pages/BecomeHost';
import MyProperties from './pages/MyProperties';
import SearchResults from './pages/SearchResults';
import EditProperty from './pages/EditProperty';
import PaymentInitiation from './components/payments/PaymentInitiation';
import PaymentProcessing from './components/payments/PaymentProcessing';
import PaymentHistory from './components/payments/PaymentHistory';
import './App.css';
import { PaymentProvider } from './context/PaymentContext';
import EmailVerification from './pages/EmailVerification';
import ResetPassword from './pages/ResetPassword';
import VerifyEmail from './pages/VerifyEmail';
import VerifiedRoute from './components/VerifiedRoute';
import AdminPanel from './pages/AdminPanel';
import AdminDashboard from './components/AdminDashboard'; // Using existing component
import AdminHostReview from './components/AdminHostReview';
import PropertyBookings from './pages/PropertyBookings';
import ManageUsers from './pages/ManageUsers';

function App() {
  return (
    <AuthProvider>
      <PropertyProvider>
        <PaymentProvider>
          <Router>
            <div className='App'>
              <Navbar />
              <div className='mobile-menu-overlay'></div>
              <Routes>
                <Route path='/' element={<Home />} />
                <Route path='/login' element={<Login />} />
                <Route path='/register' element={<Register />} />
                <Route path='/verify-email' element={<VerifyEmail />} />
                <Route path='/search' element={<SearchResults />} />
                <Route
                  path='/auth/verify-email/:token'
                  element={<EmailVerification />}
                />
                <Route
                  path='/auth/reset-password'
                  element={<ResetPassword />}
                />
                <Route
                  path='/auth/reset-password/:token'
                  element={<ResetPassword />}
                />
                <Route path='/property/:id' element={<PropertyDetails />} />

                {/* Protected User Routes with proper action props */}
                {/* <Route
                  path='/dashboard'
                  element={
                    <VerifiedRoute>
                      <Dashboard />
                    </VerifiedRoute>
                  }
                />
                  <Route
                    path='/profile'
                    element={
                      <VerifiedRoute requireVerification={false}>
                        <Profile />
                      </VerifiedRoute>
                    }
                  /> */}
                <Route
                  path='/dashboard'
                  element={
                    <VerifiedRoute>
                      <Profile />
                    </VerifiedRoute>
                  }
                />
                <Route
                  path='/bookings'
                  element={
                    <VerifiedRoute action='book_listing'>
                      <BookingHistory />
                    </VerifiedRoute>
                  }
                />
                <Route
                  path='/become-host'
                  element={
                    <VerifiedRoute action='become_host'>
                      <BecomeHost />
                    </VerifiedRoute>
                  }
                />
                <Route
                  path='/my-properties'
                  element={
                    <VerifiedRoute action='view_host_dashboard'>
                      <MyProperties />
                    </VerifiedRoute>
                  }
                />
                <Route
                  path='/add-property'
                  element={
                    <VerifiedRoute action='create_listing'>
                      <AddProperty />
                    </VerifiedRoute>
                  }
                />
                <Route
                  path='/property/:id/edit'
                  element={
                    <VerifiedRoute action='view_host_dashboard'>
                      <EditProperty />
                    </VerifiedRoute>
                  }
                />
                <Route
                  path='/property/:id/bookings'
                  element={
                    <VerifiedRoute action='view_host_dashboard'>
                      <PropertyBookings />
                    </VerifiedRoute>
                  }
                />

                {/* Payment Routes */}
                <Route
                  path='/payment/initiate'
                  element={
                    <VerifiedRoute>
                      <PaymentInitiation />
                    </VerifiedRoute>
                  }
                />
                <Route
                  path='/payment/initiate/:bookingId'
                  element={
                    <VerifiedRoute>
                      <PaymentInitiation />
                    </VerifiedRoute>
                  }
                />
                <Route
                  path='/payment/processing'
                  element={
                    <VerifiedRoute>
                      <PaymentProcessing />
                    </VerifiedRoute>
                  }
                />
                <Route
                  path='/payment/processing/:bookingId'
                  element={
                    <VerifiedRoute>
                      <PaymentProcessing />
                    </VerifiedRoute>
                  }
                />
                <Route
                  path='/payment/history'
                  element={
                    <VerifiedRoute>
                      <PaymentHistory />
                    </VerifiedRoute>
                  }
                />
                <Route
                  path='/payments/history'
                  element={
                    <VerifiedRoute>
                      <PaymentHistory />
                    </VerifiedRoute>
                  }
                />

                {/* Admin Routes - Using existing AdminDashboard component */}
                <Route
                  path='/admin'
                  element={
                    <VerifiedRoute>
                      <AdminDashboard />
                    </VerifiedRoute>
                  }
                />
                <Route
                  path='/admin/dashboard'
                  element={
                    <VerifiedRoute>
                      <AdminDashboard />
                    </VerifiedRoute>
                  }
                />
                <Route
                  path='/admin/panel'
                  element={
                    <VerifiedRoute>
                      <AdminPanel />
                    </VerifiedRoute>
                  }
                />
                <Route
                  path='/admin/users'
                  element={
                    <VerifiedRoute>
                      <ManageUsers />
                    </VerifiedRoute>
                  }
                />
                <Route
                  path='/admin/host-applications'
                  element={
                    <VerifiedRoute>
                      <AdminHostReview />
                    </VerifiedRoute>
                  }
                />
                <Route
                  path='/admin/host-review'
                  element={
                    <VerifiedRoute>
                      <AdminHostReview />
                    </VerifiedRoute>
                  }
                />
              </Routes>
            </div>
          </Router>
        </PaymentProvider>
      </PropertyProvider>
    </AuthProvider>
  );
}

export default App;
