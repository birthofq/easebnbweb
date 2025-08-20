import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useProperty } from '../context/PropertyContext';
import { useAuth } from '../context/AuthContext';

const AddProperty = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Host validation on component mount
  useEffect(() => {
    if (user) {
      const isHost =
        user.isHost === true || user.role === 'host' || user.role === 'admin';
      if (!isHost) {
        navigate('/become-host', {
          state: {
            message: 'You need to become a host to create properties.',
            from: '/add-property',
          },
        });
      }
    }
  }, [user, navigate]);

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    location: {
      address: '',
      city: '',
      country: '',
      coordinates: {
        lat: 0,
        lng: 0,
      },
    },
    price: '',
    capacity: {
      guests: '',
      bedrooms: '',
      bathrooms: '',
    },
    propertyType: '',
    amenities: [],
    images: [],
    rules: [],
    availability: [],
  });
  const [amenityInput, setAmenityInput] = useState('');
  const [ruleInput, setRuleInput] = useState('');
  const [imageInput, setImageInput] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { createProperty } = useProperty();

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
    } else if (name.includes('capacity.')) {
      const field = name.split('.')[1];
      setFormData((prev) => ({
        ...prev,
        capacity: {
          ...prev.capacity,
          [field]: value,
        },
      }));
    } else {
      setFormData((prev) => ({
        ...prev,
        [name]: value,
      }));
    }
  };

  const addAmenity = () => {
    if (amenityInput.trim()) {
      setFormData((prev) => ({
        ...prev,
        amenities: [...prev.amenities, amenityInput.trim()],
      }));
      setAmenityInput('');
    }
  };

  const removeAmenity = (index) => {
    setFormData((prev) => ({
      ...prev,
      amenities: prev.amenities.filter((_, i) => i !== index),
    }));
  };

  const addRule = () => {
    if (ruleInput.trim()) {
      setFormData((prev) => ({
        ...prev,
        rules: [...prev.rules, ruleInput.trim()],
      }));
      setRuleInput('');
    }
  };

  const removeRule = (index) => {
    setFormData((prev) => ({
      ...prev,
      rules: prev.rules.filter((_, i) => i !== index),
    }));
  };

  const addImage = () => {
    if (imageInput.trim()) {
      setFormData((prev) => ({
        ...prev,
        images: [...prev.images, imageInput.trim()],
      }));
      setImageInput('');
    }
  };

  const removeImage = (index) => {
    setFormData((prev) => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index),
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
        bathrooms: parseInt(formData.capacity.bathrooms),
      },
    };

    try {
      // Validate required fields
      if (!formData.title || !formData.description || !formData.price) {
        throw new Error('Please fill in all required fields');
      }

      // Call createProperty which now includes host validation
      const result = await createProperty(propertyData);

      if (result.success) {
        // Success - redirect to property list or property details
        navigate('/my-properties', {
          state: { message: 'Property created successfully!' },
        });
      }
    } catch (error) {
      console.error('Error creating property:', error);

      // Handle host privileges error specifically
      if (error.redirectTo) {
        navigate(error.redirectTo, {
          state: {
            message: error.message,
            from: '/add-property',
          },
        });
      } else {
        setError(error.message || 'Failed to create property');
      }
    } finally {
      setLoading(false);
    }
  };

  const isHost =
    user &&
    (user.isHost === true || user.role === 'host' || user.role === 'admin');

  if (!isHost) {
    return (
      <div className='host-required-page'>
        <div className='host-required-content'>
          <h2>Host Access Required</h2>
          <p>You need to be a verified host to create properties.</p>
          <button
            onClick={() => navigate('/become-host')}
            className='become-host-btn'
          >
            Become a Host
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className='add-property'>
      <div className='page-header'>
        <h1>Add New Property</h1>
        <p>List your space and start earning</p>
      </div>

      <form onSubmit={handleSubmit} className='property-form'>
        {error && <div className='error-message'>{error}</div>}

        <div className='form-section'>
          <h2>Basic Information</h2>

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
              placeholder='tell us about your property'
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
              <option value=''>Select type</option>
              <option value='apartment'>Apartment</option>
              <option value='house'>House</option>
              <option value='villa'>Villa</option>
              <option value='studio'>Studio</option>
              <option value='loft'>Loft</option>
            </select>
          </div>
        </div>

        <div className='form-section'>
          <h2>Location</h2>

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
          <h2>Pricing & Capacity</h2>

          <div className='form-group'>
            <label htmlFor='price'>Price per night (₦)</label>
            <input
              type='number'
              id='price'
              name='price'
              value={formData.price}
              onChange={handleChange}
              min='1'
              required
            />
          </div>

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
                min='1'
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
                min='1'
                required
              />
            </div>
          </div>
        </div>

        <div className='form-section'>
          <h2>Images</h2>
          <div className='dynamic-input-group'>
            <input
              type='url'
              value={imageInput}
              onChange={(e) => setImageInput(e.target.value)}
              placeholder='Enter image URL'
            />
            <button type='button' onClick={addImage}>
              Add Image
            </button>
          </div>

          <div className='tags-list'>
            {formData.images.map((image, index) => (
              <div key={index} className='tag-item'>
                <img
                  src={image}
                  alt={`Property ${index + 1}`}
                  className='image-preview'
                />
                <button type='button' onClick={() => removeImage(index)}>
                  Remove
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className='form-section'>
          <h2>Amenities</h2>
          <div className='dynamic-input-group'>
            <input
              type='text'
              value={amenityInput}
              onChange={(e) => setAmenityInput(e.target.value)}
              placeholder='Enter amenity'
            />
            <button type='button' onClick={addAmenity}>
              Add Amenity
            </button>
          </div>

          <div className='tags-list'>
            {formData.amenities.map((amenity, index) => (
              <div key={index} className='tag-item'>
                <span>{amenity}</span>
                <button type='button' onClick={() => removeAmenity(index)}>
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className='form-section'>
          <h2>House Rules</h2>
          <div className='dynamic-input-group'>
            <input
              type='text'
              value={ruleInput}
              onChange={(e) => setRuleInput(e.target.value)}
              placeholder='Enter house rule'
            />
            <button type='button' onClick={addRule}>
              Add Rule
            </button>
          </div>

          <div className='tags-list'>
            {formData.rules.map((rule, index) => (
              <div key={index} className='tag-item'>
                <span>{rule}</span>
                <button type='button' onClick={() => removeRule(index)}>
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>

        <button type='submit' disabled={loading} className='submit-btn'>
          {loading ? 'Creating Property...' : 'Create Property'}
        </button>
      </form>
    </div>
  );
};

export default AddProperty;
