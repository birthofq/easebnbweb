import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useProperty } from '../context/PropertyContext';

const SearchResults = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { searchProperties } = useProperty();

  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [totalResults, setTotalResults] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [hasSearched, setHasSearched] = useState(false); // Fixed: Added missing state

  // Search filters state
  const [filters, setFilters] = useState({
    location: '',
    checkIn: '',
    checkOut: '',
    guests: '',
    minPrice: '',
    maxPrice: '',
    propertyType: '',
    amenities: [],
    sortBy: 'relevance',
  });

  // Parse URL parameters on component mount
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const newFilters = {
      location: searchParams.get('location') || '',
      checkIn: searchParams.get('checkIn') || '',
      checkOut: searchParams.get('checkOut') || '',
      guests: searchParams.get('guests') || '',
      minPrice: searchParams.get('minPrice') || '',
      maxPrice: searchParams.get('maxPrice') || '',
      propertyType: searchParams.get('propertyType') || '',
      amenities: searchParams.get('amenities')
        ? searchParams.get('amenities').split(',')
        : [],
      sortBy: searchParams.get('sortBy') || 'relevance',
    };

    setFilters(newFilters);
    setCurrentPage(parseInt(searchParams.get('page')) || 1);

    // Set hasSearched to true if we have search parameters
    const hasParams = Object.values(newFilters).some((value) =>
      Array.isArray(value) ? value.length > 0 : value !== ''
    );
    setHasSearched(hasParams);
  }, [location.search]);

  // Enhanced search function with better error handling
  const performSearch = async () => {
    if (!hasSearched) return;

    setLoading(true);
    setError('');

    try {
      console.log('🔍 Starting search with filters:', filters);

      const searchParams = {
        ...filters,
        page: currentPage,
        limit: 12,
      };

      const data = await searchProperties(searchParams);

      console.log('✅ Search completed successfully:', data);

      setProperties(data.properties || []);
      setTotalResults(data.total || 0);
      setTotalPages(data.totalPages || 1);

      if (data.properties && data.properties.length === 0 && data.total === 0) {
        setError(
          'No properties found matching your criteria. Try adjusting your filters.'
        );
      }
    } catch (err) {
      console.error('❌ Search failed:', err);
      setError('Search failed. Please check your connection and try again.');
      setProperties([]);
      setTotalResults(0);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  // Perform search when filters change
  useEffect(() => {
    performSearch();
  }, [filters, currentPage, hasSearched]);

  const updateFilters = (newFilters) => {
    const updatedFilters = { ...filters, ...newFilters };
    setFilters(updatedFilters);
    setCurrentPage(1);

    // Update URL with new search parameters
    const searchParams = new URLSearchParams();
    Object.entries(updatedFilters).forEach(([key, value]) => {
      if (value && value !== '') {
        if (Array.isArray(value)) {
          if (value.length > 0) {
            searchParams.set(key, value.join(','));
          }
        } else {
          searchParams.set(key, value);
        }
      }
    });

    navigate(`/search?${searchParams.toString()}`, { replace: true });
  };

  const handlePageChange = (page) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const clearFilters = () => {
    const clearedFilters = {
      location: filters.location, // Keep location
      checkIn: filters.checkIn, // Keep dates
      checkOut: filters.checkOut,
      guests: filters.guests, // Keep guests
      minPrice: '',
      maxPrice: '',
      propertyType: '',
      amenities: [],
      sortBy: 'relevance',
    };
    updateFilters(clearedFilters);
  };

  const toggleAmenity = (amenity) => {
    const newAmenities = filters.amenities.includes(amenity)
      ? filters.amenities.filter((a) => a !== amenity)
      : [...filters.amenities, amenity];

    updateFilters({ amenities: newAmenities });
  };

  const commonAmenities = [
    'WiFi',
    'Kitchen',
    'Parking',
    'Pool',
    'Gym',
    'Pet Friendly',
    'Air Conditioning',
    'Heating',
    'Washer',
    'Dryer',
    'Hot Tub',
    'Balcony',
  ];

  const propertyTypes = [
    'apartment',
    'house',
    'condo',
    'villa',
    'studio',
    'loft',
    'cabin',
    'other',
  ];

  const sortOptions = [
    { value: 'relevance', label: 'Best Match' },
    { value: 'price_low', label: 'Price: Low to High' },
    { value: 'price_high', label: 'Price: High to Low' },
    { value: 'rating', label: 'Highest Rated' },
    { value: 'newest', label: 'Newest First' },
  ];

  // Debug panel for development
  // const DebugPanel = () => {
  //   if (process.env.NODE_ENV !== 'development') return null;

  //   return (
  //     <div
  //       style={{
  //         background: '#f0f0f0',
  //         padding: '10px',
  //         margin: '10px 0',
  //         fontSize: '12px',
  //         border: '1px solid #ccc',
  //       }}
  //     >
  //       <h4>🐛 Debug Info</h4>
  //       <p>
  //         <strong>Loading:</strong> {loading ? 'Yes' : 'No'}
  //       </p>
  //       <p>
  //         <strong>Has Searched:</strong> {hasSearched ? 'Yes' : 'No'}
  //       </p>
  //       <p>
  //         <strong>Error:</strong> {error || 'None'}
  //       </p>
  //       <p>
  //         <strong>Properties Count:</strong> {properties?.length || 0}
  //       </p>
  //       <p>
  //         <strong>Total Results:</strong> {totalResults}
  //       </p>
  //       <p>
  //         <strong>Current Filters:</strong>
  //       </p>
  //       <pre>{JSON.stringify(filters, null, 2)}</pre>
  //     </div>
  //   );
  // };

  return (
    <div className='search-results'>
      {/* <DebugPanel /> */}

      <div className='search-header'>
        <div className='search-info'>
          <h1>
            {filters.location
              ? `Properties in ${filters.location}`
              : 'Search Results'}
          </h1>
          <p>
            {loading ? 'Searching...' : `${totalResults} properties found`}
            {filters.checkIn && filters.checkOut && (
              <span>
                {' '}
                • {filters.checkIn} - {filters.checkOut}
              </span>
            )}
            {filters.guests && (
              <span>
                {' '}
                • {filters.guests} guest{filters.guests > 1 ? 's' : ''}
              </span>
            )}
          </p>
        </div>
      </div>

      <div className='search-layout'>
        {/* Filters Sidebar */}
        <div className='filters-sidebar'>
          <div className='filters-header'>
            <h3>Filters</h3>
            <button onClick={clearFilters} className='clear-filters'>
              Clear All
            </button>
          </div>

          {/* Price Filter */}
          <div className='filter-section'>
            <h4>Price Range</h4>
            <div className='price-inputs'>
              <input
                type='number'
                placeholder='Min price'
                value={filters.minPrice}
                onChange={(e) => updateFilters({ minPrice: e.target.value })}
              />
              <span>to</span>
              <input
                type='number'
                placeholder='Max price'
                value={filters.maxPrice}
                onChange={(e) => updateFilters({ maxPrice: e.target.value })}
              />
            </div>
          </div>

          {/* Property Type Filter */}
          <div className='filter-section'>
            <h4>Property Type</h4>
            <select
              value={filters.propertyType}
              onChange={(e) => updateFilters({ propertyType: e.target.value })}
            >
              <option value=''>Any type</option>
              {propertyTypes.map((type) => (
                <option key={type} value={type}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </option>
              ))}
            </select>
          </div>

          {/* Amenities Filter */}
          <div className='filter-section'>
            <h4>Amenities</h4>
            <div className='amenities-grid'>
              {commonAmenities.map((amenity) => (
                <label key={amenity} className='amenity-checkbox'>
                  <input
                    type='checkbox'
                    checked={filters.amenities.includes(amenity)}
                    onChange={() => toggleAmenity(amenity)}
                  />
                  <span>{amenity}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Results Content */}
        <div className='results-content'>
          {/* Sort and Results Count */}
          <div className='results-toolbar'>
            <div className='results-count'>
              {!loading && <span>{totalResults} properties</span>}
            </div>

            <div className='sort-options'>
              <label>Sort by:</label>
              <select
                value={filters.sortBy}
                onChange={(e) => updateFilters({ sortBy: e.target.value })}
              >
                {sortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Error Message */}
          {error && <div className='error-message'>{error}</div>}

          {/* Loading State */}
          {loading && (
            <div className='loading-grid'>
              {[...Array(6)].map((_, i) => (
                <div key={i} className='property-card-skeleton'>
                  <div className='skeleton-image'></div>
                  <div className='skeleton-content'>
                    <div className='skeleton-line'></div>
                    <div className='skeleton-line short'></div>
                    <div className='skeleton-line'></div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Properties Grid */}
          {!loading && properties.length > 0 && (
            <>
              <div className='properties-grid'>
                {properties.map((property) => (
                  <PropertyCard key={property._id} property={property} />
                ))}
              </div>

              {/* Pagination */}
              {totalPages > 1 && (
                <div className='pagination'>
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className='pagination-btn'
                  >
                    Previous
                  </button>

                  <div className='pagination-numbers'>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                      (page) => {
                        if (
                          page === 1 ||
                          page === totalPages ||
                          (page >= currentPage - 2 && page <= currentPage + 2)
                        ) {
                          return (
                            <button
                              key={page}
                              onClick={() => handlePageChange(page)}
                              className={`pagination-number ${
                                page === currentPage ? 'active' : ''
                              }`}
                            >
                              {page}
                            </button>
                          );
                        } else if (
                          page === currentPage - 3 ||
                          page === currentPage + 3
                        ) {
                          return (
                            <span key={page} className='pagination-ellipsis'>
                              ...
                            </span>
                          );
                        }
                        return null;
                      }
                    )}
                  </div>

                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className='pagination-btn'
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}

          {/* Empty State */}
          {!loading && properties.length === 0 && !error && hasSearched && (
            <div className='empty-state'>
              <div className='empty-icon'>🏠</div>
              <h3>No properties found</h3>
              <p>Try adjusting your search criteria or filters</p>
              <button onClick={clearFilters} className='cta-button'>
                Clear Filters and Try Again
              </button>
            </div>
          )}

          {/* Initial State - No Search Performed */}
          {!loading && !hasSearched && (
            <div className='empty-state'>
              <div className='empty-icon'>🔍</div>
              <h3>Start your search</h3>
              <p>Enter a location and dates to find available properties</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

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

  return (
    <Link to={`/property/${property._id}`} className='property-card'>
      <div className='property-image'>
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

        <h3 className='property-title'>{property.title}</h3>

        <div className='property-details'>
          <span className='property-type'>
            {property.propertyType?.charAt(0).toUpperCase() +
              property.propertyType?.slice(1)}
          </span>
          <span className='property-capacity'>
            {property.capacity?.guests} guests • {property.capacity?.bedrooms}{' '}
            bed • {property.capacity?.bathrooms} bath
          </span>
        </div>

        {property.amenities && property.amenities.length > 0 && (
          <div className='property-amenities'>
            {property.amenities.slice(0, 3).map((amenity) => (
              <span key={amenity} className='amenity-tag'>
                {amenity}
              </span>
            ))}
            {property.amenities.length > 3 && (
              <span className='amenity-tag more'>
                +{property.amenities.length - 3} more
              </span>
            )}
          </div>
        )}

        <div className='property-rating'>
          {property.averageRating && (
            <>
              <span className='rating-value'>
                ★ {property.averageRating.toFixed(1)}
              </span>
              <span className='rating-count'>
                ({property.reviewCount || 0} reviews)
              </span>
            </>
          )}
        </div>

        <div className='property-price'>
          <span className='price'>{formatPrice(property.price)}</span>
          <span className='price-unit'> / night</span>
        </div>
      </div>
    </Link>
  );
};

export default SearchResults;
