import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProperty } from '../context/PropertyContext';

const AddProperty = () => {
  const navigate = useNavigate();
  const { createProperty } = useProperty();
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    propertyType: '',
    price: '',
    location: {
      address: '',
      city: '',
      country: '',
    },
    capacity: {
      guests: '',
      bedrooms: '',
      bathrooms: '',
    },
    amenities: [],
    rules: [],
    images: [],
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name.includes('.')) {
      const [parent, child] = name.split('.');
      setFormData((prev) => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value,
        },
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const handleArrayChange = (e, field) => {
    const { value } = e.target;
    const items = value
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item);
    setFormData((prev) => ({
      ...prev,
      [field]: items,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const propertyData = {
        ...formData,
        price: parseFloat(formData.price),
        capacity: {
          guests: parseInt(formData.capacity.guests),
          bedrooms: parseInt(formData.capacity.bedrooms),
          bathrooms: parseInt(formData.capacity.bathrooms),
        },
      };

      await createProperty(propertyData);
      navigate('/dashboard');
    } catch (error) {
      setError(error.response?.data?.message || 'Failed to create property');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className='add-property'>
      <div className='page-header'>
        <h1>Add New Property</h1>
        <p>List your property and start earning</p>
      </div>

      <form onSubmit={handleSubmit} className='property-form'>
        {error && <div className='error-message'>{error}</div>}

        <div className='form-section'>
          <h3>Basic Information</h3>

          <div className='form-group'>
            <label htmlFor='title'>Property Title</label>
            <input
              type='text'
              id='title'
              name='title'
              value={formData.title}
              onChange={handleChange}
              required
            />
          </div>

          <div className='form-group'>
            <label htmlFor='description'>Description</label>
            <textarea
              id='description'
              name='description'
              value={formData.description}
              onChange={handleChange}
              rows='4'
              required
            />
          </div>

          <div className='form-group'>
            <label htmlFor='propertyType'>Property Type</label>
            <select
              id='propertyType'
              name='propertyType'
              value={formData.propertyType}
              onChange={handleChange}
              required
            >
              <option value=''>Select Type</option>
              <option value='apartment'>Apartment</option>
              <option value='house'>House</option>
              <option value='villa'>Villa</option>
              <option value='studio'>Studio</option>
              <option value='loft'>Loft</option>
            </select>
          </div>

          <div className='form-group'>
            <label htmlFor='price'>Price per Night ($)</label>
            <input
              type='number'
              id='price'
              name='price'
              value={formData.price}
              onChange={handleChange}
              min='0'
              step='0.01'
              required
            />
          </div>
        </div>

        <div className='form-section'>
          <h3>Location</h3>

          <div className='form-group'>
            <label htmlFor='address'>Address</label>
            <input
              type='text'
              id='address'
              name='location.address'
              value={formData.location.address}
              onChange={handleChange}
              required
            />
          </div>

          <div className='form-row'>
            <div className='form-group'>
              <label htmlFor='city'>City</label>
              <input
                type='text'
                id='city'
                name='location.city'
                value={formData.location.city}
                onChange={handleChange}
                required
              />
            </div>

            <div className='form-group'>
              <label htmlFor='country'>Country</label>
              <input
                type='text'
                id='country'
                name='location.country'
                value={formData.location.country}
                onChange={handleChange}
                required
              />
            </div>
          </div>
        </div>

        <div className='form-section'>
          <h3>Capacity</h3>

          <div className='form-row'>
            <div className='form-group'>
              <label htmlFor='guests'>Max Guests</label>
              <input
                type='number'
                id='guests'
                name='capacity.guests'
                value={formData.capacity.guests}
                onChange={handleChange}
                min='1'
                required
              />
            </div>

            <div className='form-group'>
              <label htmlFor='bedrooms'>Bedrooms</label>
              <input
                type='number'
                id='bedrooms'
                name='capacity.bedrooms'
                value={formData.capacity.bedrooms}
                onChange={handleChange}
                min='0'
                required
              />
            </div>

            <div className='form-group'>
              <label htmlFor='bathrooms'>Bathrooms</label>
              <input
                type='number'
                id='bathrooms'
                name='capacity.bathrooms'
                value={formData.capacity.bathrooms}
                onChange={handleChange}
                min='0'
                required
              />
            </div>
          </div>
        </div>

        <div className='form-section'>
          <h3>Amenities</h3>
          <div className='form-group'>
            <label htmlFor='amenities'>Amenities (comma-separated)</label>
            <input
              type='text'
              id='amenities'
              value={formData.amenities.join(', ')}
              onChange={(e) => handleArrayChange(e, 'amenities')}
              placeholder='WiFi, Kitchen, Parking, Pool, etc.'
            />
          </div>
        </div>

        <div className='form-section'>
          <h3>House Rules</h3>
          <div className='form-group'>
            <label htmlFor='rules'>House Rules (comma-separated)</label>
            <input
              type='text'
              id='rules'
              value={formData.rules.join(', ')}
              onChange={(e) => handleArrayChange(e, 'rules')}
              placeholder='No smoking, No pets, Quiet hours after 10 PM, etc.'
            />
          </div>
        </div>

        <div className='form-actions'>
          <button type='submit' disabled={loading} className='submit-btn'>
            {loading ? 'Creating Property...' : 'Create Property'}
          </button>
          <button
            type='button'
            onClick={() => navigate('/dashboard')}
            className='cancel-btn'
          >
            Cancel
          </button>
        </div>
      </form>
    </div>
  );
};

export default AddProperty;
