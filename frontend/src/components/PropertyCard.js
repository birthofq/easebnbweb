import React from 'react';
import { Link } from 'react-router-dom';

const PropertyCard = ({ property }) => {
  const formatPrice = (price) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0, // removes kobo decimals
    }).format(price);
  };

  const getMainImage = () => {
    return property.images && property.images.length > 0
      ? property.images[0]
      : '/placeholder-property.jpg';
  };

  const truncateTitle = (title, maxLength = 50) => {
    if (title.length <= maxLength) return title;
    return title.substring(0, maxLength) + '...';
  };

  return (
    <Link to={`/property/${property._id}`} className='property-card'>
      <div className='property-card-image'>
        <img
          src={getMainImage()}
          alt={property.title}
          onError={(e) => {
            e.target.src = '/placeholder-property.jpg';
          }}
        />
        {property.images && property.images.length > 1 && (
          <div className='image-count'>
            +{property.images.length - 1} photos
          </div>
        )}
      </div>

      <div className='property-info'>
        <div className='property-location'>
          {property.location?.city}, {property.location?.state}
        </div>

        <h3 className='property-title'>{truncateTitle(property.title)}</h3>

        <div className='property-type'>
          {property.propertyType?.charAt(0).toUpperCase() +
            property.propertyType?.slice(1)}
        </div>

        <div className='property-capacity'>
          {property.capacity?.guests} guests • {property.capacity?.bedrooms} bed
          • {property.capacity?.bathrooms} bath
        </div>

        {property.amenities && property.amenities.length > 0 && (
          <div className='property-amenities'>
            {property.amenities.slice(0, 3).join(' • ')}
            {property.amenities.length > 3 &&
              ` • +${property.amenities.length - 3} more`}
          </div>
        )}

        <div className='property-footer'>
          {property.averageRating && (
            <div className='property-rating'>
              <span className='rating-value'>
                ★ {property.averageRating.toFixed(1)}
              </span>
              <span className='rating-count'>
                ({property.reviewCount || 0})
              </span>
            </div>
          )}

          <div className='property-price'>
            <span className='price'>{formatPrice(property.price)}</span>
            <span className='price-unit'> / night</span>
          </div>
        </div>
      </div>
    </Link>
  );
};

export default PropertyCard;
