import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useProperty } from '../context/PropertyContext';
import { useAuth } from '../context/AuthContext';
import BookingModal from '../components/BookingModal';
import RatingSummary from '../components/RatingSummary';
import ReviewsList from '../components/ReviewsList';
import StarRating from '../components/StarRating';

const PropertyDetails = () => {
  const { id } = useParams();
  const { getProperty } = useProperty();
  const { user } = useAuth();
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [activeSection, setActiveSection] = useState('overview');

  useEffect(() => {
    loadPropertyDetails();
  }, [id]);

  const loadPropertyDetails = async () => {
    try {
      setLoading(true);
      setError('');
      const propertyData = await getProperty(id);
      setProperty(propertyData);
    } catch (error) {
      console.error('Error loading property details:', error);
      setError('Failed to load property details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleBookingComplete = (booking) => {
    // Handle successful booking
    setShowBookingModal(false);
    // You might want to show a success message or redirect
  };

  const handleReviewUpdate = (action, data) => {
    if (action === 'deleted' || action === 'updated') {
      // Refresh property data to update ratings
      loadPropertyDetails();
    }
  };

  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0, // removes kobo decimals
    }).format(price);
  };

  const sections = [
    { id: 'overview', label: 'Overview' },
    { id: 'amenities', label: 'Amenities' },
    { id: 'location', label: 'Location' },
    { id: 'reviews', label: `Reviews (${property?.reviewCount || 0})` },
  ];

  if (loading) {
    return (
      <div className='application'>
        <div className='loading-container'>
          <div className='loading-spinner'>
            <div className='spinner'></div>
          </div>
          <p>Loading property details...</p>
        </div>
      </div>
    );
  }

  if (error || !property) {
    return (
      <div className='property-details-page'>
        <div className='error-container'>
          <h2>Property Not Found</h2>
          <p>{error || 'The property you are looking for does not exist.'}</p>
          <button onClick={loadPropertyDetails} className='btn-primary'>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className='property-details-page'>
      {/* Property Header */}
      <div className='property-header'>
        <div className='property-title-section'>
          <h1>{property.title}</h1>
          <div className='property-meta'>
            <div className='rating-section'>
              {property.rating > 0 ? (
                <>
                  <StarRating rating={property.rating} size='small' />
                  <span className='rating-text'>
                    {property.rating.toFixed(1)} ({property.reviewCount} review
                    {property.reviewCount !== 1 ? 's' : ''})
                  </span>
                </>
              ) : (
                <span className='no-rating'>No reviews yet</span>
              )}
            </div>
            <div className='location'>
              📍 {property.location.city}, {property.location.country}
            </div>
          </div>
        </div>

        <div className='property-actions'>
          {/* <div className='price-section'>
            <span className='price'>{formatPrice(property.price)}</span>
            <span className='price-unit'>per night</span>
          </div>

          {user ? (
            <button
              onClick={() => setShowBookingModal(true)}
              className='btn-primary book-button'
            >
              Reserve
            </button>
          ) : (
            <p className='login-prompt'>
              <a href='/login'>Log in</a> to book this property
            </p>
          )} */}
        </div>
      </div>

      {/* Property Images */}
      <div className='property-images'>
        {property.images && property.images.length > 0 ? (
          <div className='images-grid'>
            <div className='main-image'>
              <img
                src={property.images[0]}
                alt={property.title}
                className='primary-image'
              />
            </div>
            {property.images.length > 1 && (
              <div className='secondary-images'>
                {property.images.slice(1, 5).map((image, index) => (
                  <div key={index} className='secondary-image'>
                    <img src={image} alt={`${property.title} - ${index + 2}`} />
                  </div>
                ))}
                {property.images.length > 5 && (
                  <div className='more-images-overlay'>
                    <span>+{property.images.length - 4} more</span>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className='no-images'>
            <span>📷</span>
            <p>No images available</p>
          </div>
        )}
      </div>

      {/* Property Navigation */}
      <div className='property-navigation'>
        {sections.map((section) => (
          <button
            key={section.id}
            className={`nav-section ${
              activeSection === section.id ? 'active' : ''
            }`}
            onClick={() => setActiveSection(section.id)}
          >
            {section.label}
          </button>
        ))}
      </div>

      {/* Property Content */}
      <div className='property-content'>
        <div className='content-main'>
          {/* Overview Section */}
          {activeSection === 'overview' && (
            <div className='overview-section'>
              <div className='property-basics'>
                <h2>About this place</h2>
                <div className='property-specs'>
                  <div className='spec-item'>
                    <span className='spec-label'>👥 Guests:</span>
                    <span>{property.capacity.guests}</span>
                  </div>
                  <div className='spec-item'>
                    <span className='spec-label'>🛏️ Bedrooms:</span>
                    <span>{property.capacity.bedrooms}</span>
                  </div>
                  <div className='spec-item'>
                    <span className='spec-label'>🚿 Bathrooms:</span>
                    <span>{property.capacity.bathrooms}</span>
                  </div>
                  <div className='spec-item'>
                    <span className='spec-label'>🏠 Type:</span>
                    <span className='property-type'>
                      {property.propertyType}
                    </span>
                  </div>
                </div>
              </div>

              <div className='property-description'>
                <h3>Description</h3>
                <p>{property.description}</p>
              </div>

              {property.rules && property.rules.length > 0 && (
                <div className='property-rules'>
                  <h3>House Rules</h3>
                  <ul>
                    {property.rules.map((rule, index) => (
                      <li key={index}>{rule}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Amenities Section */}
          {activeSection === 'amenities' && (
            <div className='amenities-section'>
              <h2>What this place offers</h2>
              {property.amenities && property.amenities.length > 0 ? (
                <div className='amenities-grid'>
                  {property.amenities.map((amenity, index) => (
                    <div key={index} className='amenity-item'>
                      <span className='amenity-icon'>✓</span>
                      <span>{amenity}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p>No amenities listed for this property.</p>
              )}
            </div>
          )}

          {/* Location Section */}
          {activeSection === 'location' && (
            <div className='location-section'>
              <h2>Where you'll be</h2>
              <div className='location-details'>
                <h3>
                  {property.location.city}, {property.location.country}
                </h3>
                <p className='address'>{property.location.address}</p>
                {/* You could add a map here */}
                <div className='map-placeholder'>
                  <span>🗺️</span>
                  <p>Map view would be displayed here</p>
                </div>
              </div>
            </div>
          )}

          {/* Reviews Section */}
          {activeSection === 'reviews' && (
            <div className='reviews-section'>
              <div className='reviews-header'>
                <h2>Guest Reviews</h2>
              </div>

              <RatingSummary
                propertyId={property._id}
                reviewCount={property.reviewCount || 0}
                averageRating={property.rating || 0}
              />

              <ReviewsList
                propertyId={property._id}
                onReviewUpdate={handleReviewUpdate}
                showFilters={true}
                initialLimit={10}
              />
            </div>
          )}
        </div>

        {/* Booking Sidebar */}
        <div className='booking-sidebar'>
          <div className='booking-card'>
            <div className='booking-price'>
              <span className='price'>{formatPrice(property.price)}</span>
              <span className='price-unit'>per night</span>
            </div>

            {property.rating > 0 && (
              <div className='booking-rating'>
                <StarRating rating={property.rating} size='small' />
                <span>
                  {property.rating.toFixed(1)} • {property.reviewCount} reviews
                </span>
              </div>
            )}

            <div className='booking-action'>
              {user ? (
                <button
                  onClick={() => setShowBookingModal(true)}
                  className='btn-primary book-button'
                >
                  Check Availability
                </button>
              ) : (
                <div className='login-required'>
                  <p>Please log in to book this property</p>
                  <a href='/login' className='btn-primary'>
                    Log In
                  </a>
                </div>
              )}
            </div>

            <div className='booking-note'>
              <p>You won't be charged yet</p>
            </div>
          </div>

          {/* Host Information */}
          <div className='host-card'>
            <div className='host-header'>
              <h3>Meet your host</h3>
            </div>
            <div className='host-info'>
              <div className='host-avatar'>
                {property.host?.avatar ? (
                  <img
                    src={property.host.avatar}
                    alt={property.host.firstName}
                  />
                ) : (
                  <div className='host-placeholder'>
                    {property.host?.firstName?.charAt(0)}
                    {property.host?.lastName?.charAt(0)}
                  </div>
                )}
              </div>
              <div className='host-details'>
                <h4>
                  {property.host?.firstName} {property.host?.lastName}
                </h4>
                <p>Joined {new Date(property.host?.createdAt).getFullYear()}</p>
              </div>
            </div>
          </div>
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
