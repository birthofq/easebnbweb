// ===== REMAINING REACT PAGES =====

// src/pages/AddProperty.js
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProperty } from '../context/PropertyContext';

const AddProperty = () => {
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: {
      address: '',
      city: '',
      country: '',
      coordinates: {
        lat: 0,
        lng: 0
      }
    },
    price: '',
    capacity: {
      guests: '',
      bedrooms: '',
      bathrooms: ''
    },
    propertyType: '',
    amenities: [],
    images: [],
    rules: [],
    availability: []
  });
  const [amenityInput, setAmenityInput] = useState('');
  const [ruleInput, setRuleInput] = useState('');
  const [imageInput, setImageInput] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { createProperty } = useProperty();
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }));
    } else if (name.includes('capacity.')) {
      const field = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        capacity: {
          ...prev.capacity,
          [field]: value
        }
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const addAmenity = () => {
    if (amenityInput.trim()) {
      setFormData(prev => ({
        ...prev,
        amenities: [...prev.amenities, amenityInput.trim()]
      }));
      setAmenityInput('');
    }
  };

  const removeAmenity = (index) => {
    setFormData(prev => ({
      ...prev,
      amenities: prev.amenities.filter((_, i) => i !== index)
    }));
  };

  const addRule = () => {
    if (ruleInput.trim()) {
      setFormData(prev => ({
        ...prev,
        rules: [...prev.rules, ruleInput.trim()]
      }));
      setRuleInput('');
    }
  };

  const removeRule = (index) => {
    setFormData(prev => ({
      ...prev,
      rules: prev.rules.filter((_, i) => i !== index)
    }));
  };

  const addImage = () => {
    if (imageInput.trim()) {
      setFormData(prev => ({
        ...prev,
        images: [...prev.images, imageInput.trim()]
      }));
      setImageInput('');
    }
  };

  const removeImage = (index) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    // Convert string numbers to actual numbers
    const propertyData = {
      ...formData,
      price: parseFloat(formData.price),
      capacity: {
        guests: parseInt(formData.capacity.guests),
        bedrooms: parseInt(formData.capacity.bedrooms),
        bathrooms: parseInt(formData.capacity.bathrooms)
      }
    };

    const result = await createProperty(propertyData);
    
    if (result.success) {
      navigate('/dashboard');
    } else {
      setError(result.error);
    }
    
    setLoading(false);
  };

  return (
    <div className="add-property">
      <div className="page-header">
        <h1>Add New Property</h1>
        <p>List your space and start earning</p>
      </div>

      <form onSubmit={handleSubmit} className="property-form">
        {error && <div className="error-message">{error}</div>}

        <div className="form-section">
          <h2>Basic Information</h2>
          
          <div className="form-group">
            <label htmlFor="title">Property Title</label>
            <input
              type="text"
              id="title"
              name="title"
              value={formData.title}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              rows="4"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="propertyType">Property Type</label>
            <select
              id="propertyType"
              name="propertyType"
              value={formData.propertyType}
              onChange={handleChange}
              required
            >
              <option value="">Select type</option>
              <option value="apartment">Apartment</option>
              <option value="house">House</option>
              <option value="villa">Villa</option>
              <option value="studio">Studio</option>
              <option value="loft">Loft</option>
            </select>
          </div>
        </div>

        <div className="form-section">
          <h2>Location</h2>
          
          <div className="form-group">
            <label htmlFor="address">Address</label>
            <input
              type="text"
              id="address"
              name="location.address"
              value={formData.location.address}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="city">City</label>
              <input
                type="text"
                id="city"
                name="location.city"
                value={formData.location.city}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="country">Country</label>
              <input
                type="text"
                id="country"
                name="location.country"
                value={formData.location.country}
                onChange={handleChange}
                required
              />
            </div>
          </div>
        </div>

        <div className="form-section">
          <h2>Pricing & Capacity</h2>
          
          <div className="form-group">
            <label htmlFor="price">Price per night ($)</label>
            <input
              type="number"
              id="price"
              name="price"
              value={formData.price}
              onChange={handleChange}
              min="1"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="guests">Max Guests</label>
              <input
                type="number"
                id="guests"
                name="capacity.guests"
                value={formData.capacity.guests}
                onChange={handleChange}
                min="1"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="bedrooms">Bedrooms</label>
              <input
                type="number"
                id="bedrooms"
                name="capacity.bedrooms"
                value={formData.capacity.bedrooms}
                onChange={handleChange}
                min="1"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="bathrooms">Bathrooms</label>
              <input
                type="number"
                id="bathrooms"
                name="capacity.bathrooms"
                value={formData.capacity.bathrooms}
                onChange={handleChange}
                min="1"
                required
              />
            </div>
          </div>
        </div>

        <div className="form-section">
          <h2>Images</h2>
          <div className="dynamic-input-group">
            <input
              type="url"
              value={imageInput}
              onChange={(e) => setImageInput(e.target.value)}
              placeholder="Enter image URL"
            />
            <button type="button" onClick={addImage}>Add Image</button>
          </div>
          
          <div className="tags-list">
            {formData.images.map((image, index) => (
              <div key={index} className="tag-item">
                <img src={image} alt={`Property ${index + 1}`} className="image-preview" />
                <button type="button" onClick={() => removeImage(index)}>Remove</button>
              </div>
            ))}
          </div>
        </div>

        <div className="form-section">
          <h2>Amenities</h2>
          <div className="dynamic-input-group">
            <input
              type="text"
              value={amenityInput}
              onChange={(e) => setAmenityInput(e.target.value)}
              placeholder="Enter amenity"
            />
            <button type="button" onClick={addAmenity}>Add Amenity</button>
          </div>
          
          <div className="tags-list">
            {formData.amenities.map((amenity, index) => (
              <div key={index} className="tag-item">
                <span>{amenity}</span>
                <button type="button" onClick={() => removeAmenity(index)}>×</button>
              </div>
            ))}
          </div>
        </div>

        <div className="form-section">
          <h2>House Rules</h2>
          <div className="dynamic-input-group">
            <input
              type="text"
              value={ruleInput}
              onChange={(e) => setRuleInput(e.target.value)}
              placeholder="Enter house rule"
            />
            <button type="button" onClick={addRule}>Add Rule</button>
          </div>
          
          <div className="tags-list">
            {formData.rules.map((rule, index) => (
              <div key={index} className="tag-item">
                <span>{rule}</span>
                <button type="button" onClick={() => removeRule(index)}>×</button>
              </div>
            ))}
          </div>
        </div>

        <button type="submit" disabled={loading} className="submit-btn">
          {loading ? 'Creating Property...' : 'Create Property'}
        </button>
      </form>
    </div>
  );
};

export default AddProperty;

// ===== COMPLETE CSS STYLING =====

/* src/App.css */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  line-height: 1.6;
  color: #333;
  background-color: #f8f9fa;
}

.App {
  min-height: 100vh;
}

/* ===== NAVBAR STYLES ===== */
.navbar {
  background: #fff;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  position: sticky;
  top: 0;
  z-index: 1000;
}

.nav-container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  height: 70px;
}

.nav-logo {
  font-size: 1.8rem;
  font-weight: bold;
  color: #ff5a5f;
  text-decoration: none;
}

.nav-menu {
  display: flex;
  align-items: center;
  gap: 30px;
}

.nav-link {
  color: #333;
  text-decoration: none;
  font-weight: 500;
  transition: color 0.3s;
}

.nav-link:hover {
  color: #ff5a5f;
}

.nav-button {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1rem;
  font-weight: 500;
}

.nav-user {
  color: #666;
  font-weight: 500;
}

/* ===== HOME PAGE STYLES ===== */
.home {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.hero-section {
  text-align: center;
  margin-bottom: 50px;
  padding: 60px 0;
  background: linear-gradient(135deg, #ff5a5f 0%, #ff7875 100%);
  color: white;
  border-radius: 12px;
}

.hero-section h1 {
  font-size: 3rem;
  margin-bottom: 20px;
}

.hero-section p {
  font-size: 1.2rem;
  margin-bottom: 40px;
}

.properties-section h2 {
  font-size: 2rem;
  margin-bottom: 30px;
  color: #333;
}

.properties-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 30px;
  margin-top: 30px;
}

/* ===== SEARCH FILTERS ===== */
.search-filters {
  display: flex;
  gap: 15px;
  flex-wrap: wrap;
  justify-content: center;
  max-width: 800px;
  margin: 0 auto;
}

.filter-group {
  display: flex;
  flex-direction: column;
}

.filter-group input,
.filter-group select {
  padding: 12px;
  border: 2px solid #ddd;
  border-radius: 8px;
  font-size: 1rem;
  background: white;
  transition: border-color 0.3s;
}

.filter-group input:focus,
.filter-group select:focus {
  outline: none;
  border-color: #ff5a5f;
}

.search-btn {
  padding: 12px 24px;
  background: #ff5a5f;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.3s;
}

.search-btn:hover {
  background: #e04348;
}

/* ===== PROPERTY CARD STYLES ===== */
.property-card {
  background: white;
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 4px 6px rgba(0,0,0,0.1);
  transition: transform 0.3s, box-shadow 0.3s;
}

.property-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 8px 25px rgba(0,0,0,0.15);
}

.property-image {
  width: 100%;
  height: 200px;
  position: relative;
  overflow: hidden;
}

.property-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.3s;
}

.property-card:hover .property-image img {
  transform: scale(1.05);
}

.property-info {
  padding: 20px;
}

.property-info h3 {
  font-size: 1.3rem;
  margin-bottom: 10px;
  color: #333;
}

.property-location {
  color: #666;
  margin-bottom: 8px;
}

.property-type {
  color: #999;
  font-size: 0.9rem;
  margin-bottom: 10px;
  text-transform: capitalize;
}

.property-capacity {
  color: #666;
  font-size: 0.9rem;
  margin-bottom: 15px;
}

.property-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.property-price {
  font-size: 1.2rem;
  font-weight: bold;
  color: #ff5a5f;
}

.view-details-btn {
  background: #ff5a5f;
  color: white;
  padding: 8px 16px;
  border-radius: 6px;
  text-decoration: none;
  font-weight: 500;
  transition: background 0.3s;
}

.view-details-btn:hover {
  background: #e04348;
}

/* ===== AUTHENTICATION STYLES ===== */
.auth-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: calc(100vh - 70px);
  padding: 20px;
}

.auth-form {
  background: white;
  padding: 40px;
  border-radius: 12px;
  box-shadow: 0 4px 6px rgba(0,0,0,0.1);
  width: 100%;
  max-width: 400px;
}

.auth-form h2 {
  text-align: center;
  margin-bottom: 30px;
  color: #333;
}

.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 5px;
  font-weight: 500;
  color: #333;
}

.form-group input,
.form-group textarea,
.form-group select {
  width: 100%;
  padding: 12px;
  border: 2px solid #ddd;
  border-radius: 8px;
  font-size: 1rem;
  transition: border-color 0.3s;
}

.form-group input:focus,
.form-group textarea:focus,
.form-group select:focus {
  outline: none;
  border-color: #ff5a5f;
}

.form-row {
  display: flex;
  gap: 15px;
}

.form-row .form-group {
  flex: 1;
}

.auth-button {
  width: 100%;
  padding: 12px;
  background: #ff5a5f;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.3s;
}

.auth-button:hover {
  background: #e04348;
}

.auth-button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.auth-switch {
  text-align: center;
  margin-top: 20px;
  color: #666;
}

.auth-switch a {
  color: #ff5a5f;
  text-decoration: none;
}

.auth-switch a:hover {
  text-decoration: underline;
}

/* ===== PROPERTY DETAILS STYLES ===== */
.property-details {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.property-header {
  margin-bottom: 30px;
}

.property-header h1 {
  font-size: 2.5rem;
  margin-bottom: 10px;
  color: #333;
}

.property-location {
  font-size: 1.1rem;
  color: #666;
  margin-bottom: 10px;
}

.property-rating {
  display: flex;
  align-items: center;
  gap: 10px;
}

.rating-value {
  color: #ff5a5f;
  font-weight: bold;
}

.review-count {
  color: #666;
}

.property-images {
  margin-bottom: 40px;
}

.image-gallery {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 15px;
  border-radius: 12px;
  overflow: hidden;
}

.property-image {
  width: 100%;
  height: 250px;
  object-fit: cover;
}

.property-content {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 40px;
  margin-bottom: 40px;
}

.property-info h2 {
  font-size: 1.8rem;
  margin-bottom: 20px;
  color: #333;
}

.property-meta {
  display: flex;
  gap: 20px;
  margin-bottom: 20px;
  color: #666;
}

.property-meta span {
  text-transform: capitalize;
}

.property-description {
  line-height: 1.8;
  color: #666;
  margin-bottom: 30px;
}

.property-amenities h3,
.property-rules h3 {
  font-size: 1.3rem;
  margin-bottom: 15px;
  color: #333;
}

.amenities-list,
.rules-list {
  list-style: none;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 10px;
}

.amenities-list li,
.rules-list li {
  padding: 8px 0;
  color: #666;
  border-bottom: 1px solid #eee;
}

.booking-card {
  background: white;
  padding: 30px;
  border-radius: 12px;
  box-shadow: 0 4px 6px rgba(0,0,0,0.1);
  position: sticky;
  top: 100px;
  height: fit-content;
}

.price-display {
  text-align: center;
  margin-bottom: 30px;
}

.price {
  font-size: 2rem;
  font-weight: bold;
  color: #ff5a5f;
}

.price-unit {
  color: #666;
  font-size: 1rem;
}

.book-button {
  width: 100%;
  padding: 15px;
  background: #ff5a5f;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 1.1rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.3s;
}

.book-button:hover {
  background: #e04348;
}

.login-prompt {
  text-align: center;
  color: #666;
  font-style: italic;
}

/* ===== REVIEWS SECTION ===== */
.reviews-section {
  margin-top: 40px;
}

.reviews-section h2 {
  font-size: 1.8rem;
  margin-bottom: 30px;
  color: #333;
}

.reviews-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
}

.review-card {
  background: white;
  padding: 20px;
  border-radius: 12px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.review-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
}

.reviewer-info {
  display: flex;
  align-items: center;
  gap: 15px;
}

.reviewer-avatar {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  object-fit: cover;
}

.reviewer-info h4 {
  margin-bottom: 5px;
  color: #333;
}

.rating {
  display: flex;
  gap: 2px;
}

.star {
  color: #ddd;
  font-size: 1.2rem;
}

.star.filled {
  color: #ff5a5f;
}

.review-date {
  color: #999;
  font-size: 0.9rem;
}

.review-comment {
  color: #666;
  line-height: 1.6;
}

/* ===== MODAL STYLES ===== */
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: rgba(0,0,0,0.5);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 2000;
}

.modal-content {
  background: white;
  padding: 30px;
  border-radius: 12px;
  width: 90%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
}

.modal-header h2 {
  color: #333;
}

.close-btn {
  background: none;
  border: none;
  font-size: 2rem;
  cursor: pointer;
  color: #999;
  line-height: 1;
}

.close-btn:hover {
  color: #333;
}

.booking-form .form-group {
  margin-bottom: 20px;
}

.booking-summary {
  background: #f8f9fa;
  padding: 20px;
  border-radius: 8px;
  margin: 20px 0;
}

.booking-summary p {
  margin-bottom: 10px;
  color: #666;
}

.booking-summary p:last-child {
  font-weight: bold;
  color: #333;
}

.book-btn {
  width: 100%;
  padding: 12px;
  background: #ff5a5f;
  color: white;
  border: none;
  border-radius: 8px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.3s;
}

.book-btn:hover {
  background: #e04348;
}

.book-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

/* ===== DASHBOARD STYLES ===== */
.dashboard {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.dashboard-header {
  margin-bottom: 40px;
}

.dashboard-header h1 {
  font-size: 2.5rem;
  margin-bottom: 10px;
  color: #333;
}

.dashboard-header p {
  color: #666;
  font-size: 1.1rem;
}

.dashboard-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 30px;
  margin-bottom: 40px;
}

.stat-card {
  background: white;
  padding: 30px;
  border-radius: 12px;
  box-shadow: 0 4px 6px rgba(0,0,0,0.1);
  text-align: center;
}

.stat-card h3 {
  font-size: 1.1rem;
  margin-bottom: 15px;
  color: #666;
}

.stat-number {
  font-size: 2.5rem;
  font-weight: bold;
  color: #ff5a5f;
  margin: 0;
}

.recent-bookings {
  background: white;
  padding: 30px;
  border-radius: 12px;
  box-shadow: 0 4px 6px rgba(0,0,0,0.1);
}

.recent-bookings h2 {
  font-size: 1.8rem;
  margin-bottom: 20px;
  color: #333;
}

.bookings-list {
  space-y: 15px;
}

.booking-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  border: 1px solid #eee;
  border-radius: 8px;
  margin-bottom: 15px;
}

.booking-property h4 {
  margin-bottom: 5px;
  color: #333;
}

.booking-property p {
  color: #666;
  font-size: 0.9rem;
}

.booking-dates p {
  color: #666;
  font-size: 0.9rem;
  margin-bottom: 2px;
}

.booking-status .status {
  padding: 5px 10px;
  border-radius: 20px;
  font-size: 0.8rem;
  font-weight: 500;
  text-transform: uppercase;
}

.status.pending {
  background: #fff3cd;
  color: #856404;
}

.status.confirmed {
  background: #d4edda;
  color: #155724;
}

.status.cancelled {
  background: #f8d7da;
  color: #721c24;
}

.status.completed {
  background: #cce5ff;
  color: #004085;
}

/* ===== BOOKING HISTORY STYLES ===== */
.booking-history {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 40px;
}

.page-header h1 {
  font-size: 2.5rem;
  color: #333;
}

.filter-buttons {
  display: flex;
  gap: 10px;
}

.filter-buttons button {
  padding: 8px 16px;
  border: 2px solid #ddd;
  background: white;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.
