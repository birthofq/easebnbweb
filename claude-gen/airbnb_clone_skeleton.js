// MERN Stack Airbnb Clone - Project Structure & Implementation

// ===== BACKEND (Node.js/Express) =====

// server.js
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/users', require('./routes/users'));
app.use('/api/properties', require('./routes/properties'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/reviews', require('./routes/reviews'));

// MongoDB connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/airbnb_clone', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

// ===== MODELS =====

// models/User.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  avatar: { type: String, default: '' },
  phone: { type: String, default: '' },
  isHost: { type: Boolean, default: false },
  verificationStatus: { type: String, enum: ['pending', 'verified', 'rejected'], default: 'pending' },
  createdAt: { type: Date, default: Date.now },
});

userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);

// models/Property.js
const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  location: {
    address: { type: String, required: true },
    city: { type: String, required: true },
    country: { type: String, required: true },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true }
    }
  },
  price: { type: Number, required: true },
  capacity: {
    guests: { type: Number, required: true },
    bedrooms: { type: Number, required: true },
    bathrooms: { type: Number, required: true }
  },
  amenities: [{ type: String }],
  images: [{ type: String }],
  propertyType: { type: String, enum: ['apartment', 'house', 'villa', 'studio', 'loft'], required: true },
  availability: [{
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true }
  }],
  rules: [{ type: String }],
  rating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Property', propertySchema);

// models/Booking.js
const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  guest: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
  checkIn: { type: Date, required: true },
  checkOut: { type: Date, required: true },
  guests: { type: Number, required: true },
  totalPrice: { type: Number, required: true },
  status: { type: String, enum: ['pending', 'confirmed', 'cancelled', 'completed'], default: 'pending' },
  paymentStatus: { type: String, enum: ['pending', 'paid', 'refunded'], default: 'pending' },
  specialRequests: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Booking', bookingSchema);

// models/Review.js
const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
  property: { type: mongoose.Schema.Types.ObjectId, ref: 'Property', required: true },
  guest: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Review', reviewSchema);

// ===== ROUTES =====

// routes/auth.js
const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');
const router = express.Router();

// Register
router.post('/register', async (req, res) => {
  try {
    const { firstName, lastName, email, password } = req.body;
    
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists' });
    }

    const user = new User({ firstName, lastName, email, password });
    await user.save();

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET || 'secret', { expiresIn: '7d' });
    
    res.status(201).json({
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        isHost: user.isHost
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user._id }, process.env.JWT_SECRET || 'secret', { expiresIn: '7d' });
    
    res.json({
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        isHost: user.isHost
      }
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get current user
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

// routes/properties.js
const express = require('express');
const Property = require('../models/Property');
const auth = require('../middleware/auth');
const router = express.Router();

// Get all properties (with filtering and pagination)
router.get('/', async (req, res) => {
  try {
    const { page = 1, limit = 10, city, minPrice, maxPrice, guests, propertyType } = req.query;
    
    const filter = { isActive: true };
    
    if (city) filter['location.city'] = new RegExp(city, 'i');
    if (minPrice) filter.price = { ...filter.price, $gte: Number(minPrice) };
    if (maxPrice) filter.price = { ...filter.price, $lte: Number(maxPrice) };
    if (guests) filter['capacity.guests'] = { $gte: Number(guests) };
    if (propertyType) filter.propertyType = propertyType;

    const properties = await Property.find(filter)
      .populate('host', 'firstName lastName avatar')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await Property.countDocuments(filter);

    res.json({
      properties,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalProperties: total
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get single property
router.get('/:id', async (req, res) => {
  try {
    const property = await Property.findById(req.params.id).populate('host', 'firstName lastName avatar');
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }
    res.json(property);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create property (host only)
router.post('/', auth, async (req, res) => {
  try {
    const property = new Property({
      ...req.body,
      host: req.user.userId
    });
    
    await property.save();
    await property.populate('host', 'firstName lastName avatar');
    
    res.status(201).json(property);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update property
router.put('/:id', auth, async (req, res) => {
  try {
    const property = await Property.findOne({ _id: req.params.id, host: req.user.userId });
    if (!property) {
      return res.status(404).json({ message: 'Property not found or unauthorized' });
    }

    Object.assign(property, req.body);
    await property.save();
    await property.populate('host', 'firstName lastName avatar');
    
    res.json(property);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete property
router.delete('/:id', auth, async (req, res) => {
  try {
    const property = await Property.findOne({ _id: req.params.id, host: req.user.userId });
    if (!property) {
      return res.status(404).json({ message: 'Property not found or unauthorized' });
    }

    await property.remove();
    res.json({ message: 'Property deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

// routes/bookings.js
const express = require('express');
const Booking = require('../models/Booking');
const Property = require('../models/Property');
const auth = require('../middleware/auth');
const router = express.Router();

// Create booking
router.post('/', auth, async (req, res) => {
  try {
    const { propertyId, checkIn, checkOut, guests, totalPrice } = req.body;
    
    // Check if property exists
    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }

    // Check for overlapping bookings
    const overlappingBooking = await Booking.findOne({
      property: propertyId,
      status: { $in: ['pending', 'confirmed'] },
      $or: [
        { checkIn: { $lte: checkOut }, checkOut: { $gte: checkIn } }
      ]
    });

    if (overlappingBooking) {
      return res.status(400).json({ message: 'Property is not available for selected dates' });
    }

    const booking = new Booking({
      guest: req.user.userId,
      property: propertyId,
      checkIn,
      checkOut,
      guests,
      totalPrice
    });

    await booking.save();
    await booking.populate([
      { path: 'property', select: 'title location images' },
      { path: 'guest', select: 'firstName lastName email' }
    ]);

    res.status(201).json(booking);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get user's bookings
router.get('/my-bookings', auth, async (req, res) => {
  try {
    const bookings = await Booking.find({ guest: req.user.userId })
      .populate('property', 'title location images')
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get bookings for host's properties
router.get('/host-bookings', auth, async (req, res) => {
  try {
    const userProperties = await Property.find({ host: req.user.userId });
    const propertyIds = userProperties.map(p => p._id);
    
    const bookings = await Booking.find({ property: { $in: propertyIds } })
      .populate([
        { path: 'property', select: 'title location' },
        { path: 'guest', select: 'firstName lastName email' }
      ])
      .sort({ createdAt: -1 });

    res.json(bookings);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

// ===== MIDDLEWARE =====

// middleware/auth.js
const jwt = require('jsonwebtoken');

module.exports = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');

  if (!token) {
    return res.status(401).json({ message: 'No token, authorization denied' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};

// ===== FRONTEND (React) =====

// src/App.js
import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { PropertyProvider } from './context/PropertyContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import PropertyDetails from './pages/PropertyDetails';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import BookingHistory from './pages/BookingHistory';
import AddProperty from './pages/AddProperty';
import ProtectedRoute from './components/ProtectedRoute';
import './App.css';

function App() {
  return (
    <AuthProvider>
      <PropertyProvider>
        <Router>
          <div className="App">
            <Navbar />
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
              <Route path="/property/:id" element={<PropertyDetails />} />
              <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
              <Route path="/bookings" element={<ProtectedRoute><BookingHistory /></ProtectedRoute>} />
              <Route path="/add-property" element={<ProtectedRoute><AddProperty /></ProtectedRoute>} />
            </Routes>
          </div>
        </Router>
      </PropertyProvider>
    </AuthProvider>
  );
}

export default App;

// src/context/AuthContext.js
import React, { createContext, useState, useContext, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();

export const useAuth = () => {
  return useContext(AuthContext);
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      // Verify token and get user info
      fetchUser();
    } else {
      setLoading(false);
    }
  }, []);

  const fetchUser = async () => {
    try {
      const response = await axios.get('/api/auth/me');
      setUser(response.data);
    } catch (error) {
      localStorage.removeItem('token');
      delete axios.defaults.headers.common['Authorization'];
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      const response = await axios.post('/api/auth/login', { email, password });
      const { token, user } = response.data;
      
      localStorage.setItem('token', token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setUser(user);
      
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || 'Login failed' };
    }
  };

  const register = async (userData) => {
    try {
      const response = await axios.post('/api/auth/register', userData);
      const { token, user } = response.data;
      
      localStorage.setItem('token', token);
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
      setUser(user);
      
      return { success: true };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || 'Registration failed' };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
  };

  const value = {
    user,
    login,
    register,
    logout,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

// src/context/PropertyContext.js
import React, { createContext, useState, useContext } from 'react';
import axios from 'axios';

const PropertyContext = createContext();

export const useProperty = () => {
  return useContext(PropertyContext);
};

export const PropertyProvider = ({ children }) => {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    city: '',
    minPrice: '',
    maxPrice: '',
    guests: '',
    propertyType: ''
  });

  const fetchProperties = async (params = {}) => {
    setLoading(true);
    try {
      const response = await axios.get('/api/properties', { params: { ...filters, ...params } });
      setProperties(response.data.properties);
      return response.data;
    } catch (error) {
      console.error('Error fetching properties:', error);
      return { properties: [], totalProperties: 0 };
    } finally {
      setLoading(false);
    }
  };

  const getProperty = async (id) => {
    try {
      const response = await axios.get(`/api/properties/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching property:', error);
      return null;
    }
  };

  const createProperty = async (propertyData) => {
    try {
      const response = await axios.post('/api/properties', propertyData);
      return { success: true, property: response.data };
    } catch (error) {
      return { success: false, error: error.response?.data?.message || 'Failed to create property' };
    }
  };

  const updateFilters = (newFilters) => {
    setFilters(prev => ({ ...prev, ...newFilters }));
  };

  const value = {
    properties,
    loading,
    filters,
    fetchProperties,
    getProperty,
    createProperty,
    updateFilters
  };

  return (
    <PropertyContext.Provider value={value}>
      {children}
    </PropertyContext.Provider>
  );
};

// src/components/Navbar.js
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="nav-container">
        <Link to="/" className="nav-logo">
          StayBooker
        </Link>
        
        <div className="nav-menu">
          <Link to="/" className="nav-link">Home</Link>
          
          {user ? (
            <>
              <Link to="/dashboard" className="nav-link">Dashboard</Link>
              <Link to="/bookings" className="nav-link">My Bookings</Link>
              <Link to="/add-property" className="nav-link">Add Property</Link>
              <button onClick={handleLogout} className="nav-link nav-button">
                Logout
              </button>
              <span className="nav-user">Hi, {user.firstName}!</span>
            </>
          ) : (
            <>
              <Link to="/login" className="nav-link">Login</Link>
              <Link to="/register" className="nav-link">Register</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;

// src/components/PropertyCard.js
import React from 'react';
import { Link } from 'react-router-dom';

const PropertyCard = ({ property }) => {
  return (
    <div className="property-card">
      <div className="property-image">
        <img 
          src={property.images[0] || '/placeholder-image.jpg'} 
          alt={property.title}
        />
      </div>
      
      <div className="property-info">
        <h3>{property.title}</h3>
        <p className="property-location">
          {property.location.city}, {property.location.country}
        </p>
        <p className="property-type">{property.propertyType}</p>
        <p className="property-capacity">
          {property.capacity.guests} guests • {property.capacity.bedrooms} bedrooms • {property.capacity.bathrooms} bathrooms
        </p>
        <div className="property-footer">
          <span className="property-price">${property.price}/night</span>
          <Link to={`/property/${property._id}`} className="view-details-btn">
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
};

export default PropertyCard;

// src/components/SearchFilters.js
import React from 'react';
import { useProperty } from '../context/PropertyContext';

const SearchFilters = () => {
  const { filters, updateFilters, fetchProperties } = useProperty();

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    updateFilters({ [name]: value });
  };

  const handleSearch = () => {
    fetchProperties();
  };

  return (
    <div className="search-filters">
      <div className="filter-group">
        <input
          type="text"
          name="city"
          placeholder="City"
          value={filters.city}
          onChange={handleFilterChange}
        />
      </div>
      
      <div className="filter-group">
        <input
          type="number"
          name="minPrice"
          placeholder="Min Price"
          value={filters.minPrice}
          onChange={handleFilterChange}
        />
      </div>
      
      <div className="filter-group">
        <input
          type="number"
          name="maxPrice"
          placeholder="Max Price"
          value={filters.maxPrice}
          onChange={handleFilterChange}
        />
      </div>
      
      <div className="filter-group">
        <input
          type="number"
          name="guests"
          placeholder="Guests"
          value={filters.guests}
          onChange={handleFilterChange}
        />
      </div>
      
      <div className="filter-group">
        <select
          name="propertyType"
          value={filters.propertyType}
          onChange={handleFilterChange}
        >
          <option value="">All Types</option>
          <option value="apartment">Apartment</option>
          <option value="house">House</option>
          <option value="villa">Villa</option>
          <option value="studio">Studio</option>
          <option value="loft">Loft</option>
        </select>
      </div>
      
      <button onClick={handleSearch} className="search-btn">
        Search
      </button>
    </div>
  );
};

export default SearchFilters;

// package.json (Backend)
{
  "name": "airbnb-clone-backend",
  "version": "1.0.0",
  "description": "Backend for Airbnb clone",
  "main": "server.js",
  "scripts": {
    "start": "node server.js",
    "dev": "nodemon server.js"
  },
  "dependencies": {
    "express": "^4.18.2",
    "mongoose": "^7.0.3",
    "bcryptjs": "^2.4.3",
    "jsonwebtoken": "^9.0.0",
    "cors": "^2.8.5",
    "dotenv": "^16.0.3",
    "multer": "^1.4.5-lts.1",
    "cloudinary": "^1.37.3"
  },
  "devDependencies": {
    "nodemon": "^2.0.22"
  }
}

// package.json (Frontend)
{
  "name": "airbnb-clone-frontend",
  "version": "0.1.0",
  "private": true,
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.10.0",
    "axios": "^1.3.6",
    "react-datepicker": "^4.10.0",
    "react-scripts": "5.0.1"
  },
  "scripts": {
    "start": "react-scripts start",
    "build": "react-scripts build",
    "test": "react-scripts test",
    "eject": "react-scripts eject"
  },
  "proxy": "http://localhost:5000",
  "browserslist": {
    "production": [
      ">0.2%",
      "not dead",
      "not op_mini all"
    ],
    "development": [
      "last 1 chrome version",
      "last 1 firefox version",
      "last 1 safari version"
    ]
  }
}

// .env (Backend)
MONGODB_URI=mongodb://localhost:27017/airbnb_clone
JWT_SECRET=your_jwt_secret_here
PORT=5000

// ===== ADDITIONAL ROUTES =====

// routes/reviews.js
const express = require('express');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Property = require('../models/Property');
const auth = require('../middleware/auth');
const router = express.Router();

// Create review
router.post('/', auth, async (req, res) => {
  try {
    const { bookingId, rating, comment } = req.body;
    
    const booking = await Booking.findOne({ 
      _id: bookingId, 
      guest: req.user.userId,
      status: 'completed'
    });
    
    if (!booking) {
      return res.status(404).json({ message: 'Booking not found or not completed' });
    }

    const existingReview = await Review.findOne({ booking: bookingId });
    if (existingReview) {
      return res.status(400).json({ message: 'Review already exists for this booking' });
    }

    const review = new Review({
      booking: bookingId,
      property: booking.property,
      guest: req.user.userId,
      rating,
      comment
    });

    await review.save();
    await review.populate('guest', 'firstName lastName avatar');

    // Update property rating
    const property = await Property.findById(booking.property);
    const reviews = await Review.find({ property: booking.property });
    const avgRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
    
    property.rating = avgRating;
    property.reviewCount = reviews.length;
    await property.save();

    res.status(201).json(review);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get reviews for a property
router.get('/property/:propertyId', async (req, res) => {
  try {
    const reviews = await Review.find({ property: req.params.propertyId })
      .populate('guest', 'firstName lastName avatar')
      .sort({ createdAt: -1 });
    
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

// routes/users.js
const express = require('express');
const User = require('../models/User');
const auth = require('../middleware/auth');
const router = express.Router();

// Update user profile
router.put('/profile', auth, async (req, res) => {
  try {
    const { firstName, lastName, phone, avatar } = req.body;
    
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.firstName = firstName || user.firstName;
    user.lastName = lastName || user.lastName;
    user.phone = phone || user.phone;
    user.avatar = avatar || user.avatar;

    await user.save();
    
    res.json({
      id: user._id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone,
      avatar: user.avatar,
      isHost: user.isHost
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Become a host
router.put('/become-host', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    user.isHost = true;
    await user.save();
    
    res.json({ message: 'You are now a host!', user });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;

// ===== REMAINING REACT COMPONENTS =====

// src/components/ProtectedRoute.js
import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children }) => {
  const { user } = useAuth();
  
  return user ? children : <Navigate to="/login" replace />;
};

export default ProtectedRoute;

// src/components/BookingModal.js
import React, { useState } from 'react';
import DatePicker from 'react-datepicker';
import axios from 'axios';
import "react-datepicker/dist/react-datepicker.css";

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
        totalPrice: calculateTotalPrice()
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
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>Book Your Stay</h2>
          <button onClick={onClose} className="close-btn">×</button>
        </div>
        
        <form onSubmit={handleBooking} className="booking-form">
          <div className="form-group">
            <label>Check-in Date</label>
            <DatePicker
              selected={checkIn}
              onChange={setCheckIn}
              minDate={new Date()}
              className="form-control"
            />
          </div>
          
          <div className="form-group">
            <label>Check-out Date</label>
            <DatePicker
              selected={checkOut}
              onChange={setCheckOut}
              minDate={checkIn}
              className="form-control"
            />
          </div>
          
          <div className="form-group">
            <label>Number of Guests</label>
            <input
              type="number"
              value={guests}
              onChange={(e) => setGuests(parseInt(e.target.value))}
              min="1"
              max={property.capacity.guests}
              className="form-control"
            />
          </div>
          
          <div className="booking-summary">
            <p>Price per night: ${property.price}</p>
            <p>Total nights: {Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24))}</p>
            <p><strong>Total Price: ${calculateTotalPrice()}</strong></p>
          </div>
          
          {error && <div className="error-message">{error}</div>}
          
          <button type="submit" disabled={loading} className="book-btn">
            {loading ? 'Processing...' : 'Book Now'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default BookingModal;

// src/components/ReviewCard.js
import React from 'react';

const ReviewCard = ({ review }) => {
  const renderStars = (rating) => {
    return [...Array(5)].map((_, i) => (
      <span key={i} className={i < rating ? 'star filled' : 'star'}>
        ★
      </span>
    ));
  };

  return (
    <div className="review-card">
      <div className="review-header">
        <div className="reviewer-info">
          <img 
            src={review.guest.avatar || '/default-avatar.png'} 
            alt={`${review.guest.firstName} ${review.guest.lastName}`}
            className="reviewer-avatar"
          />
          <div>
            <h4>{review.guest.firstName} {review.guest.lastName}</h4>
            <div className="rating">
              {renderStars(review.rating)}
            </div>
          </div>
        </div>
        <span className="review-date">
          {new Date(review.createdAt).toLocaleDateString()}
        </span>
      </div>
      
      <p className="review-comment">{review.comment}</p>
    </div>
  );
};

export default ReviewCard;

// ===== REACT PAGES =====

// src/pages/Home.js
import React, { useEffect } from 'react';
import { useProperty } from '../context/PropertyContext';
import SearchFilters from '../components/SearchFilters';
import PropertyCard from '../components/PropertyCard';

const Home = () => {
  const { properties, loading, fetchProperties } = useProperty();

  useEffect(() => {
    fetchProperties();
  }, []);

  return (
    <div className="home">
      <div className="hero-section">
        <h1>Find Your Perfect Stay</h1>
        <p>Discover amazing places to stay around the world</p>
        <SearchFilters />
      </div>
      
      <div className="properties-section">
        <h2>Available Properties</h2>
        
        {loading ? (
          <div className="loading">Loading properties...</div>
        ) : (
          <div className="properties-grid">
            {properties.length > 0 ? (
              properties.map(property => (
                <PropertyCard key={property._id} property={property} />
              ))
            ) : (
              <p>No properties found. Try adjusting your search filters.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Home;

// src/pages/PropertyDetails.js
import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useProperty } from '../context/PropertyContext';
import { useAuth } from '../context/AuthContext';
import BookingModal from '../components/BookingModal';
import ReviewCard from '../components/ReviewCard';
import axios from 'axios';

const PropertyDetails = () => {
  const { id } = useParams();
  const { getProperty } = useProperty();
  const { user } = useAuth();
  const [property, setProperty] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showBookingModal, setShowBookingModal] = useState(false);

  useEffect(() => {
    loadPropertyDetails();
  }, [id]);

  const loadPropertyDetails = async () => {
    try {
      const propertyData = await getProperty(id);
      setProperty(propertyData);
      
      // Fetch reviews
      const reviewsResponse = await axios.get(`/api/reviews/property/${id}`);
      setReviews(reviewsResponse.data);
    } catch (error) {
      console.error('Error loading property details:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleBookingComplete = (booking) => {
    alert('Booking created successfully!');
    // You can add more sophisticated notification here
  };

  if (loading) return <div className="loading">Loading property details...</div>;
  if (!property) return <div className="error">Property not found</div>;

  return (
    <div className="property-details">
      <div className="property-header">
        <h1>{property.title}</h1>
        <p className="property-location">
          {property.location.address}, {property.location.city}, {property.location.country}
        </p>
        <div className="property-rating">
          <span className="rating-value">★ {property.rating.toFixed(1)}</span>
          <span className="review-count">({property.reviewCount} reviews)</span>
        </div>
      </div>

      <div className="property-images">
        <div className="image-gallery">
          {property.images.map((image, index) => (
            <img 
              key={index} 
              src={image} 
              alt={`${property.title} - ${index + 1}`}
              className="property-image"
            />
          ))}
        </div>
      </div>

      <div className="property-content">
        <div className="property-info">
          <div className="property-basics">
            <h2>About this place</h2>
            <div className="property-meta">
              <span>{property.propertyType}</span>
              <span>{property.capacity.guests} guests</span>
              <span>{property.capacity.bedrooms} bedrooms</span>
              <span>{property.capacity.bathrooms} bathrooms</span>
            </div>
            <p className="property-description">{property.description}</p>
          </div>

          <div className="property-amenities">
            <h3>Amenities</h3>
            <ul className="amenities-list">
              {property.amenities.map((amenity, index) => (
                <li key={index}>{amenity}</li>
              ))}
            </ul>
          </div>

          <div className="property-rules">
            <h3>House Rules</h3>
            <ul className="rules-list">
              {property.rules.map((rule, index) => (
                <li key={index}>{rule}</li>
              ))}
            </ul>
          </div>
        </div>

        <div className="booking-card">
          <div className="price-display">
            <span className="price">${property.price}</span>
            <span className="price-unit">per night</span>
          </div>
          
          {user ? (
            <button 
              onClick={() => setShowBookingModal(true)}
              className="book-button"
            >
              Reserve
            </button>
          ) : (
            <p className="login-prompt">Please log in to book this property</p>
          )}
        </div>
      </div>

      <div className="reviews-section">
        <h2>Reviews ({reviews.length})</h2>
        <div className="reviews-grid">
          {reviews.map(review => (
            <ReviewCard key={review._id} review={review} />
          ))}
        </div>
      </div>

      <BookingModal
        property={property}
        isOpen={showBookingModal}
        onClose={() => setShowBookingModal(false)}
        onBookingComplete={handleBookingComplete}
      />
    </div>
  );
};

export default PropertyDetails;

// src/pages/Login.js
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const result = await login(formData.email, formData.password);
    
    if (result.success) {
      navigate('/');
    } else {
      setError(result.error);
    }
    
    setLoading(false);
  };

  return (
    <div className="auth-container">
      <div className="auth-form">
        <h2>Login to StayBooker</h2>
        
        {error && <div className="error-message">{error}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>
          
          <button type="submit" disabled={loading} className="auth-button">
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        
        <p className="auth-switch">
          Don't have an account? <Link to="/register">Register here</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;

// src/pages/Register.js
import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Register = () => {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    confirmPassword: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);

    const result = await register({
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      password: formData.password
    });
    
    if (result.success) {
      navigate('/');
    } else {
      setError(result.error);
    }
    
    setLoading(false);
  };

  return (
    <div className="auth-container">
      <div className="auth-form">
        <h2>Join StayBooker</h2>
        
        {error && <div className="error-message">{error}</div>}
        
        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label htmlFor="firstName">First Name</label>
              <input
                type="text"
                id="firstName"
                name="firstName"
                value={formData.firstName}
                onChange={handleChange}
                required
              />
            </div>
            
            <div className="form-group">
              <label htmlFor="lastName">Last Name</label>
              <input
                type="text"
                id="lastName"
                name="lastName"
                value={formData.lastName}
                onChange={handleChange}
                required
              />
            </div>
          </div>
          
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              type="email"
              id="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm Password</label>
            <input
              type="password"
              id="confirmPassword"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              required
            />
          </div>
          
          <button type="submit" disabled={loading} className="auth-button">
            {loading ? 'Creating account...' : 'Register'}
          </button>
        </form>
        
        <p className="auth-switch">
          Already have an account? <Link to="/login">Login here</Link>
        </p>
      </div>
    </div>
  );
};

export default Register;

// src/pages/Dashboard.js
import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState({
    totalBookings: 0,
    totalProperties: 0,
    totalRevenue: 0
  });
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const bookingsResponse = await axios.get('/api/bookings/my-bookings');
      const hostBookingsResponse = await axios.get('/api/bookings/host-bookings');
      
      setRecentBookings(bookingsResponse.data.slice(0, 5));
      
      // Calculate stats
      const totalBookings = bookingsResponse.data.length;
      const totalRevenue = hostBookingsResponse.data.reduce((sum, booking) => sum + booking.totalPrice, 0);
      
      setStats({
        totalBookings,
        totalProperties: 0, // You can fetch this from properties endpoint
        totalRevenue
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="loading">Loading dashboard...</div>;

  return (
    <div className="dashboard">
      <div className="dashboard-header">
        <h1>Welcome back, {user.firstName}!</h1>
        <p>Here's what's happening with your account</p>
      </div>

      <div className="dashboard-stats">
        <div className="stat-card">
          <h3>Total Bookings</h3>
          <p className="stat-number">{stats.totalBookings}</p>
        </div>
        
        <div className="stat-card">
          <h3>Properties Listed</h3>
          <p className="stat-number">{stats.totalProperties}</p>
        </div>
        
        <div className="stat-card">
          <h3>Total Revenue</h3>
          <p className="stat-number">${stats.totalRevenue}</p>
        </div>
      </div>

      <div className="recent-bookings">
        <h2>Recent Bookings</h2>
        {recentBookings.length > 0 ? (
          <div className="bookings-list">
            {recentBookings.map(booking => (
              <div key={booking._id} className="booking-item">
                <div className="booking-property">
                  <h4>{booking.property.title}</h4>
                  <p>{booking.property.location.city}</p>
                </div>
                <div className="booking-dates">
                  <p>Check-in: {new Date(booking.checkIn).toLocaleDateString()}</p>
                  <p>Check-out: {new Date(booking.checkOut).toLocaleDateString()}</p>
                </div>
                <div className="booking-status">
                  <span className={`status ${booking.status}`}>{booking.status}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p>No recent bookings</p>
        )}
      </div>
    </div>
  );
};

export default Dashboard;

// src/pages/BookingHistory.js
import React, { useState, useEffect } from 'react';
import axios from 'axios';

const BookingHistory = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadBookings();
  }, []);

  const loadBookings = async () => {
    try {
      const response = await axios.get('/api/bookings/my-bookings');
      setBookings(response.data);
    } catch (error) {
      console.error('Error loading bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredBookings = bookings.filter(booking => {
    if (filter === 'all') return true;
    return booking.status === filter;
  });

  const cancelBooking = async (bookingId) => {
    try {
      await axios.put(`/api/bookings/${bookingId}`, { status: 'cancelled' });
      loadBookings();
    } catch (error) {
      console.error('Error canceling booking:', error);
    }
  };

  if (loading) return <div className="loading">Loading bookings...</div>;

  return (
    <div className="booking-history">
      <div className="page-header">
        <h1>My Bookings</h1>
        <div className="filter-buttons">
          <button 
            className={filter === 'all' ? 'active' : ''}
            onClick={() => setFilter('all')}
          >
            All
          </button>
          <button 
            className={filter === 'pending' ? 'active' : ''}
            onClick={() => setFilter('pending')}
          >
            Pending
          </button>
          <button 
            className={filter === 'confirmed' ? 'active' : ''}
            onClick={() => setFilter('confirmed')}
          >
            Confirmed
          </button>
          <button 
            className={filter === 'completed' ? 'active' : ''}
            onClick={() => setFilter('completed')}
          >
            Completed
          </button>
        </div>
      </div>

      <div className="bookings-grid">
        {filteredBookings.length > 0 ? (
          filteredBookings.map(booking => (
            <div key={booking._id} className="booking-card">
              <div className="booking-image">
                <img 
                  src={booking.property.images[0] || '/placeholder-image.jpg'} 
                  alt={booking.property.title}
                />
              </div>
              
              <div className="booking-details">
                <h3>{booking.property.title}</h3>
                <p className="booking-location">
                  {booking.property.location.city}, {booking.property.location.country}
                </p>
                
                <div className="booking-dates">
                  <p>Check-
/*
airbnb-clone/
├── backend/
│   ├── models/
│   │   ├── User.js
│   │   ├── Property.js
│   │   ├── Booking.js
│   │   └── Review.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── users.js
│   │   ├── properties.js
│   │   ├── bookings.js
│   │   └── reviews.js
│   ├── middleware/
│   │   └── auth.js
│   ├── server.js
│   ├── package.json
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Navbar.js
│   │   │   ├── PropertyCard.js
│   │   │   ├── SearchFilters.js
│   │   │   ├── ProtectedRoute.js
│   │   │   ├── BookingModal.js
│   │   │   └── ReviewCard.js
│   │   ├── pages/
│   │   │   ├── Home.js
│   │   │   ├── PropertyDetails.js
│   │   │   ├── Login.js
│   │   │   ├── Register.js
│   │   │   ├── Dashboard.js
│   │   │   ├── BookingHistory.js
│   │   │   └── AddProperty.js
│   │   ├── context/
│   │   │   ├── AuthContext.js
│   │   │   └── PropertyContext.js
│   │   ├── App.js
│   │   └── App.css
│   └── package.json
└── README.md
*/