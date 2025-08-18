import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useProperty } from '../context/PropertyContext';
import { useAuth } from '../context/AuthContext';

const PropertyEdit = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getProperty } = useProperty();
  const { hasPermission } = useAuth();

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
  const [initialLoading, setInitialLoading] = useState(true);
  const [property, setProperty] = useState(null);

  // Load property data on component mount
  useEffect(() => {
    const loadProperty = async () => {
      try {
        const propertyData = await getProperty(id);
        if (!propertyData) {
          setError('Property not found');
          return;
        }

        // Check if user has permission to edit this property
        if (!hasPermission('edit_listing', propertyData)) {
          setError('You do not have permission to edit this property');
          return;
        }

        setProperty(propertyData);

        // Populate form with existing data
        setFormData({
          title: propertyData.title || '',
          description: propertyData.description || '',
          location: {
            address: propertyData.location?.address || '',
            city: propertyData.location?.city || '',
            country: propertyData.location?.country || '',
            coordinates: {
              lat: propertyData.location?.coordinates?.lat || 0,
              lng: propertyData.location?.coordinates?.lng || 0,
            },
          },
          price: propertyData.price?.toString() || '',
          capacity: {
            guests: propertyData.capacity?.guests?.toString() || '',
            bedrooms: propertyData.capacity?.bedrooms?.toString() || '',
            bathrooms: propertyData.capacity?.bathrooms?.toString() || '',
          },
          propertyType: propertyData.propertyType || '',
          amenities: propertyData.amenities || [],
          images: propertyData.images || [],
          rules: propertyData.rules || [],
          availability: propertyData.availability || [],
        });
      } catch (err) {
        setError('Failed to load property data');
        console.error('Error loading property:', err);
      } finally {
        setInitialLoading(false);
      }
    };

    if (id) {
      loadProperty();
    }
  }, [id, getProperty, hasPermission]);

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

  const updateProperty = async (propertyData) => {
    try {
      const response = await axios.post(`/api/properties/${id}`, propertyData);
      return { success: true, property: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to update property',
      };
    }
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

    const result = await updateProperty(propertyData);

    if (result.success) {
      navigate(`/property/${id}`);
    } else {
      setError(result.error);
    }

    setLoading(false);
  };

  if (initialLoading) {
    return (
      <div className='application'>
        <div className='loading-container'>
          <div className='loading-spinner'>
            <div className='spinner'></div>
          </div>
          <p>Loading property data ...</p>
        </div>
      </div>
    );
  }

  if (error && !property) {
    return (
      <div className='error-container'>
        <h2>Error</h2>
        <p>{error}</p>
        <button onClick={() => navigate('/dashboard')}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className='edit-property'>
      <div className='page-header'>
        <h1>Edit Property</h1>
        <p>Update your property details</p>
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
            <label htmlFor='price'>Price per night ($)</label>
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

        <div className='form-actions'>
          <button
            type='button'
            onClick={() => navigate(`/property/${id}`)}
            className='cancel-btn'
          >
            Cancel
          </button>
          <button type='submit' disabled={loading} className='submit-btn'>
            {loading ? 'Updating Property...' : 'Update Property'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PropertyEdit;
