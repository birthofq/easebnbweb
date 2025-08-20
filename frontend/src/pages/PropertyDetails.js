import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useProperty } from '../context/PropertyContext';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import BookingModal from '../components/BookingModal';
import ReviewCard from '../components/ReviewCard';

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

      // Fetch reviews - Fixed to handle paginated response
      const reviewsResponse = await axios.get(`/api/reviews/property/${id}`);

      // Check if the response is paginated (object with reviews array) or direct array
      if (reviewsResponse.data && typeof reviewsResponse.data === 'object') {
        if (Array.isArray(reviewsResponse.data)) {
          // Direct array response
          setReviews(reviewsResponse.data);
        } else if (
          reviewsResponse.data.reviews &&
          Array.isArray(reviewsResponse.data.reviews)
        ) {
          // Paginated response with reviews array
          setReviews(reviewsResponse.data.reviews);
        } else {
          // Fallback to empty array
          setReviews([]);
        }
      } else {
        // Fallback to empty array
        setReviews([]);
      }
    } catch (error) {
      console.error('Error loading property details:', error);
      // Set reviews to empty array on error to prevent slice error
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  const handleBookingComplete = (booking) => {
    alert('Booking created successfully!');
    // You can add more sophisticated notification here
  };

  if (loading)
    return (
      <div className='application'>
        <div className='loading-container'>
          <div className='loading-spinner'>
            <div className='spinner'></div>
          </div>
          <p>Loading property details ...</p>
        </div>
      </div>
    );
  if (!property) return <div className='error'>Property not found</div>;

  return (
    <div className='property-details'>
      <div className='property-header'>
        <h1>{property.title}</h1>
        <p className='property-location'>
          {property.location.address}, {property.location.city},{' '}
          {property.location.country}
        </p>
        <div className='property-rating'>
          <span className='rating-value'>★ {property.rating.toFixed(1)}</span>
          <span className='review-count'>({property.reviewCount} reviews)</span>
        </div>
      </div>

      <div className='property-images'>
        <div className='image-gallery'>
          {property.images &&
            property.images.map((image, index) => (
              <img
                key={index}
                src={image}
                alt={`${property.title} - ${index + 1}`}
                className='property-image'
              />
            ))}
        </div>
      </div>

      <div className='property-content'>
        <div className='property-info'>
          <div className='property-basics'>
            <h2>About this place</h2>
            <div className='property-meta'>
              <span>{property.propertyType}</span>
              <span>{property.capacity.guests} guests</span>
              <span>{property.capacity.bedrooms} bedrooms</span>
              <span>{property.capacity.bathrooms} bathrooms</span>
            </div>
            <p className='property-description'>{property.description}</p>
          </div>

          <div className='property-amenities'>
            <h3>Amenities</h3>
            <ul className='amenities-list'>
              {property.amenities &&
                property.amenities.map((amenity, index) => (
                  <li key={index}>{amenity}</li>
                ))}
            </ul>
          </div>

          <div className='property-rules'>
            <h3>House Rules</h3>
            <ul className='rules-list'>
              {property.rules &&
                property.rules.map((rule, index) => (
                  <li key={index}>{rule}</li>
                ))}
            </ul>
          </div>
        </div>

        <div className='booking-card'>
          <div className='price-display'>
            <span className='price'>${property.price}</span>
            <span className='price-unit'>per night</span>
          </div>

          {user ? (
            <button
              onClick={() => setShowBookingModal(true)}
              className='book-button'
            >
              Reserve
            </button>
          ) : (
            <p className='login-prompt'>Please log in to book this property</p>
          )}
        </div>
      </div>

      <div className='reviews-section'>
        <h2>Reviews ({reviews.length})</h2>
        <div className='reviews-grid'>
          {reviews && reviews.length > 0 ? (
            reviews.map((review) => (
              <ReviewCard key={review._id} review={review} />
            ))
          ) : (
            <p>No reviews yet.</p>
          )}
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
