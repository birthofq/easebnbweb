import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const SearchFilters = () => {
  const navigate = useNavigate();
  const [searchData, setSearchData] = useState({
    location: '',
    checkIn: '',
    checkOut: '',
    guests: 1,
  });

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setSearchData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSearch = (e) => {
    e.preventDefault();

    // Build search parameters
    const searchParams = new URLSearchParams();

    Object.entries(searchData).forEach(([key, value]) => {
      if (value && value !== '') {
        searchParams.set(key, value);
      }
    });

    // Navigate to search results page
    navigate(`/search?${searchParams.toString()}`);
  };

  // Get today's date for min date validation
  const today = new Date().toISOString().split('T')[0];

  return (
    <form onSubmit={handleSearch} className='search-filters'>
      <div className='filter-group'>
        <label htmlFor='location'>Where</label>
        <input
          type='text'
          id='location'
          name='location'
          placeholder='Search destinations'
          value={searchData.location}
          onChange={handleInputChange}
        />
      </div>

      <div className='filter-group'>
        <label htmlFor='checkIn'>Check in</label>
        <input
          type='date'
          id='checkIn'
          name='checkIn'
          min={today}
          value={searchData.checkIn}
          onChange={handleInputChange}
        />
      </div>

      <div className='filter-group'>
        <label htmlFor='checkOut'>Check out</label>
        <input
          type='date'
          id='checkOut'
          name='checkOut'
          min={searchData.checkIn || today}
          value={searchData.checkOut}
          onChange={handleInputChange}
        />
      </div>

      <div className='filter-group'>
        <label htmlFor='guests'>Guests</label>
        <select
          id='guests'
          name='guests'
          value={searchData.guests}
          onChange={handleInputChange}
        >
          {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
            <option key={num} value={num}>
              {num} guest{num > 1 ? 's' : ''}
            </option>
          ))}
        </select>
      </div>

      <button type='submit' className='search-btn'>
        🔍 Search
      </button>
    </form>
  );
};

export default SearchFilters;
