import React, { createContext, useState, useContext } from 'react';
import axios from 'axios';

const PropertyContext = createContext();

export const useProperty = () => {
  return useContext(PropertyContext);
};

// Configure axios defaults - Use proxy instead of direct baseURL
// axios.defaults.baseURL = process.env.REACT_APP_API_URL || 'http://localhost:6000';
axios.defaults.timeout = 15000; // 15 second timeout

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

  // Enhanced auth config with better error handling
  const getAuthConfig = () => {
    const token = localStorage.getItem('token');
    return token
      ? {
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      : {
          headers: {
            'Content-Type': 'application/json',
          },
        };
  };

  const fetchProperties = async (params = {}) => {
    setLoading(true);
    try {
      const config = getAuthConfig();
      const response = await axios.get('/api/properties', {
        ...config,
        params: { ...filters, ...params },
      });

      const data = response.data;
      setProperties(data.properties || data);
      return data;
    } catch (error) {
      console.error('Error fetching properties:', error);
      return { properties: [], totalProperties: 0 };
    } finally {
      setLoading(false);
    }
  };

  const searchProperties = async (searchParams) => {
    setLoading(true);
    try {
      console.log('🔍 Searching with params:', searchParams);

      // Clean up search parameters - remove empty values
      const cleanParams = {};
      Object.entries(searchParams).forEach(([key, value]) => {
        if (value !== null && value !== undefined && value !== '') {
          // Handle arrays (like amenities)
          if (Array.isArray(value)) {
            if (value.length > 0) {
              cleanParams[key] = value.join(',');
            }
          } else {
            cleanParams[key] = value;
          }
        }
      });

      console.log('🧹 Clean params:', cleanParams);

      const response = await axios.get('/api/properties/search', {
        params: cleanParams,
        headers: {
          'Content-Type': 'application/json',
        },
      });

      console.log('✅ Search response:', response.data);

      return {
        properties: response.data.properties || [],
        total: response.data.total || 0,
        totalPages: response.data.totalPages || 1,
        currentPage: response.data.currentPage || 1,
      };
    } catch (error) {
      console.error('❌ Error searching properties:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        url: error.config?.url,
      });

      // Return empty results instead of throwing to prevent UI crashes
      return {
        properties: [],
        total: 0,
        totalPages: 1,
        currentPage: 1,
      };
    } finally {
      setLoading(false);
    }
  };

  const getProperty = async (id) => {
    try {
      const config = getAuthConfig();
      const response = await axios.get(`/api/properties/${id}`, config);
      return response.data;
    } catch (error) {
      console.error('Error fetching property:', error);
      return null;
    }
  };

  const getHostProperties = async (includeArchived = false) => {
    try {
      const response = await axios.get('/api/properties/host/my-properties', {
        ...getAuthConfig(),
        params: { includeArchived },
      });
      return response.data;
    } catch (error) {
      console.error('Error fetching host properties:', error);
      throw error;
    }
  };

  const createProperty = async (propertyData) => {
    try {
      setLoading(true);
      setError(null);

      // Get current user from auth context
      const currentUser = JSON.parse(localStorage.getItem('user'));

      // Client-side validation: Check if user is a host
      if (!currentUser) {
        throw new Error('Authentication required');
      }

      const isHost =
        currentUser.isHost === true ||
        currentUser.role === 'host' ||
        currentUser.role === 'admin';

      if (!isHost) {
        const error = new Error('Only verified hosts can create properties.');
        error.redirectTo = '/become-host';
        throw error;
      }

      const response = await axios.post(
        '/api/properties',
        propertyData,
        getAuthConfig()
      );

      if (!response.ok) {
        // Handle specific host privileges error
        if (data.error === 'HOST_PRIVILEGES_REQUIRED') {
          const error = new Error(data.message);
          error.redirectTo = data.redirectTo || '/become-host';
          throw error;
        }
        throw new Error(data.message || 'Failed to create property');
      }

      // Update local properties state if needed
      setProperties((prev) => [...prev, response.data]);

      return { success: true, property: response.data };
    } catch (error) {
      console.error('Error creating property:', error);
      setError(error.message);

      return {
        success: false,
        error: error.response?.data?.message || 'Failed to create property',
      };
    }
  };

  const updateProperty = async (id, propertyData) => {
    try {
      const response = await axios.put(
        `/api/properties/${id}`,
        propertyData,
        getAuthConfig()
      );

      // Update local properties state
      setProperties((prev) =>
        prev.map((property) =>
          property._id === id
            ? response.data.property || response.data
            : property
        )
      );

      return {
        success: true,
        property: response.data.property || response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to update property',
      };
    }
  };

  const deleteProperty = async (id) => {
    try {
      await axios.delete(`/api/properties/${id}`, getAuthConfig());

      // Remove from local properties state
      setProperties((prev) => prev.filter((property) => property._id !== id));

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to delete property',
      };
    }
  };

  const archiveProperty = async (id) => {
    try {
      const response = await axios.put(
        `/api/properties/${id}/archive`,
        {},
        getAuthConfig()
      );

      // Update local properties state
      setProperties((prev) =>
        prev.map((property) =>
          property._id === id
            ? {
                ...property,
                isArchived: true,
                isActive: false,
                archivedAt: new Date(),
              }
            : property
        )
      );

      return { success: true, property: response.data.property };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to archive property',
      };
    }
  };

  const restoreProperty = async (id) => {
    try {
      const response = await axios.put(
        `/api/properties/${id}/restore`,
        {},
        getAuthConfig()
      );

      // Update local properties state
      setProperties((prev) =>
        prev.map((property) =>
          property._id === id
            ? {
                ...property,
                isArchived: false,
                isActive: true,
                archivedAt: null,
              }
            : property
        )
      );

      return { success: true, property: response.data.property };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to restore property',
      };
    }
  };

  const updatePropertyImages = async (id, images, action = 'replace') => {
    try {
      const response = await axios.put(
        `/api/properties/${id}/images`,
        { images, action },
        getAuthConfig()
      );

      // Update local properties state
      setProperties((prev) =>
        prev.map((property) =>
          property._id === id
            ? response.data.property || response.data
            : property
        )
      );

      return { success: true, property: response.data.property };
    } catch (error) {
      return {
        success: false,
        error:
          error.response?.data?.message || 'Failed to update property images',
      };
    }
  };

  const getPropertyBookings = async (propertyId) => {
    try {
      const response = await axios.get(
        `/api/bookings/property/${propertyId}`,
        getAuthConfig()
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching property bookings:', error);
      throw error;
    }
  };

  const getPropertyAnalytics = async (propertyId, period = '30d') => {
    try {
      const response = await axios.get(
        `/api/properties/${propertyId}/analytics`,
        {
          ...getAuthConfig(),
          params: { period },
        }
      );
      return response.data;
    } catch (error) {
      console.error('Error fetching property analytics:', error);
      throw error;
    }
  };

  const updateFilters = (newFilters) => {
    setFilters((prev) => ({ ...prev, ...newFilters }));
  };

  const clearFilters = () => {
    setFilters({
      city: '',
      minPrice: '',
      maxPrice: '',
      guests: '',
      propertyType: '',
    });
  };

  // Helper function to validate property data
  const validatePropertyData = (propertyData) => {
    const required = [
      'title',
      'description',
      'location',
      'price',
      'capacity',
      'propertyType',
    ];
    const missing = required.filter((field) => !propertyData[field]);

    if (missing.length > 0) {
      return {
        isValid: false,
        error: `Missing required fields: ${missing.join(', ')}`,
      };
    }

    if (propertyData.price <= 0) {
      return {
        isValid: false,
        error: 'Price must be greater than 0',
      };
    }

    if (!propertyData.location.city || !propertyData.location.country) {
      return {
        isValid: false,
        error: 'Location must include city and country',
      };
    }

    return { isValid: true };
  };

  const value = {
    properties,
    loading,
    filters,
    fetchProperties,
    searchProperties,
    getProperty,
    getHostProperties,
    createProperty,
    updateProperty,
    deleteProperty,
    archiveProperty,
    restoreProperty,
    updatePropertyImages,
    getPropertyBookings,
    getPropertyAnalytics,
    updateFilters,
    clearFilters,
    validatePropertyData,
  };

  return (
    <PropertyContext.Provider value={value}>
      {children}
    </PropertyContext.Provider>
  );
};
