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
    <div className='home'>
      <div className='hero-section'>
        <h1>Find Your Perfect Stay</h1>
        <p>Discover amazing places to stay around the world</p>
        <SearchFilters />
      </div>

      <div className='properties-section'>
        <h2>Available Properties</h2>

        {loading ? (
          <div className='application'>
            <div className='loading-container'>
              <div className='loading-spinner'>
                <div className='spinner'></div>
              </div>
              <p>Loading properties ...</p>
            </div>
          </div>
        ) : (
          <div className='properties-grid'>
            {properties.length > 0 ? (
              properties.map((property) => (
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
