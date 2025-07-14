import React from 'react';
import { useProperty } from '../context/PropertyContext';

const SearchFilters = () => {
  const { filters, updateFilters, fetchProperties } = useProperty();

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    updateFilters({ [name]: value });
  };

  const handleSearch = () => {
    fetchProperties();
  };

  return (
    <div className='search-filters'>
      <div className='filter-group'>
        <input
          type='text'
          name='city'
          placeholder='City'
          value={filters.city}
          onChange={handleFilterChange}
        />
      </div>

      <div className='filter-group'>
        <input
          type='number'
          name='minPrice'
          placeholder='Min Price'
          value={filters.minPrice}
          onChange={handleFilterChange}
        />
      </div>

      <div className='filter-group'>
        <input
          type='number'
          name='maxPrice'
          placeholder='Max Price'
          value={filters.maxPrice}
          onChange={handleFilterChange}
        />
      </div>

      <div className='filter-group'>
        <input
          type='number'
          name='guests'
          placeholder='Guests'
          value={filters.guests}
          onChange={handleFilterChange}
        />
      </div>

      <div className='filter-group'>
        <select
          name='propertyType'
          value={filters.propertyType}
          onChange={handleFilterChange}
        >
          <option value=''>All Types</option>
          <option value='apartment'>Apartment</option>
          <option value='house'>House</option>
          <option value='villa'>Villa</option>
          <option value='studio'>Studio</option>
          <option value='loft'>Loft</option>
        </select>
      </div>

      <button onClick={handleSearch} className='search-btn'>
        Search
      </button>
    </div>
  );
};

export default SearchFilters;
