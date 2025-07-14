import React, { createContext, useState, useContext } from 'react';
import axios from 'axios';

const PropertyContext = createContext();

export const useProperty = () => {
  return useContext(PropertyContext);
};

export const PropertyProvider = ({ children }) => {
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    city: '',
    minPrice: '',
    maxPrice: '',
    guests: '',
    propertyType: '',
  });

  const fetchProperties = async (params = {}) => {
    setLoading(true);
    try {
      const response = await axios.get('/api/properties', {
        params: { ...filters, ...params },
      });
      setProperties(response.data.properties);
      return response.data;
    } catch (error) {
      console.error('Error fetching properties:', error);
      return { properties: [], totalProperties: 0 };
    } finally {
      setLoading(false);
    }
  };

  const getProperty = async (id) => {
    try {
      const response = await axios.get(`/api/properties/${id}`);
      return response.data;
    } catch (error) {
      console.error('Error fetching property:', error);
      return null;
    }
  };

  const createProperty = async (propertyData) => {
    try {
      const response = await axios.post('/api/properties', propertyData);
      return { success: true, property: response.data };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to create property',
      };
    }
  };

  const updateFilters = (newFilters) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
  };

  const value = {
    properties,
    loading,
    filters,
    fetchProperties,
    getProperty,
    createProperty,
    updateFilters,
  };

  return (
    <PropertyContext.Provider value={value}>
      {children}
    </PropertyContext.Provider>
  );
};
