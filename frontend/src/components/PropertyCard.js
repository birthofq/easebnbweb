import React from 'react';
import { Link } from 'react-router-dom';

const PropertyCard = ({ property }) => {
  return (
    <div className='property-card'>
      <div className='property-image'>
        <img
          src={property.images[0] || '/placeholder-image.jpg'}
          alt={property.title}
        />
      </div>

      <div className='property-info'>
        <h3>{property.title}</h3>
        <p className='property-location'>
          {property.location.city}, {property.location.country}
        </p>
        <p className='property-type'>{property.propertyType}</p>
        <p className='property-capacity'>
          {property.capacity.guests} guests • {property.capacity.bedrooms}{' '}
          bedrooms • {property.capacity.bathrooms} bathrooms
        </p>
        <div className='property-footer'>
          <span className='property-price'>${property.price}/night</span>
          <Link to={`/property/${property._id}`} className='view-details-btn'>
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
};

export default PropertyCard;
