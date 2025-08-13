import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useProperty } from '../context/PropertyContext';
import { useAuth } from '../context/AuthContext';

const MyProperties = () => {
  const navigate = useNavigate();
  const { user, hasPermission } = useAuth();
  const { getHostProperties } = useProperty();
  const [properties, setProperties] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all'); // all, active, inactive, archived
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    loadProperties();
  }, [filter]);

  const loadProperties = async () => {
    try {
      setLoading(true);
      const includeArchived = filter === 'archived';
      const data = await getHostProperties(includeArchived);
      setProperties(data || []);
    } catch (err) {
      setError('Failed to load properties');
      console.error('Error loading properties:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleArchiveProperty = async (propertyId) => {
    if (!window.confirm('Are you sure you want to archive this property?')) {
      return;
    }

    try {
      const response = await fetch(`/api/properties/${propertyId}/archive`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to archive property');
      }

      // Reload properties
      loadProperties();
    } catch (err) {
      setError('Failed to archive property');
      console.error('Error archiving property:', err);
    }
  };

  const handleDeleteProperty = async (propertyId) => {
    if (
      !window.confirm(
        'Are you sure you want to permanently delete this property? This action cannot be undone.'
      )
    ) {
      return;
    }

    try {
      const response = await fetch(`/api/properties/${propertyId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${localStorage.getItem('token')}`,
        },
      });

      if (!response.ok) {
        throw new Error('Failed to delete property');
      }

      // Reload properties
      loadProperties();
    } catch (err) {
      setError('Failed to delete property');
      console.error('Error deleting property:', err);
    }
  };

  const filteredProperties = properties.filter((property) => {
    // Filter by status
    let statusMatch = true;
    if (filter === 'active') {
      statusMatch = property.isActive && !property.isArchived;
    } else if (filter === 'inactive') {
      statusMatch = !property.isActive && !property.isArchived;
    } else if (filter === 'archived') {
      statusMatch = property.isArchived;
    }

    // Filter by search term
    const searchMatch =
      searchTerm === '' ||
      property.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      property.location?.city
        ?.toLowerCase()
        .includes(searchTerm.toLowerCase()) ||
      property.location?.state
        ?.toLowerCase()
        .includes(searchTerm.toLowerCase());

    return statusMatch && searchMatch;
  });

  const getPropertyStats = () => {
    const active = properties.filter((p) => p.isActive && !p.isArchived).length;
    const inactive = properties.filter(
      (p) => !p.isActive && !p.isArchived
    ).length;
    const archived = properties.filter((p) => p.isArchived).length;

    return { active, inactive, archived, total: properties.length };
  };

  const stats = getPropertyStats();

  if (loading) {
    return (
      <div className='my-properties'>
        <div className='loading-spinner'>Loading your properties...</div>
      </div>
    );
  }

  return (
    <div className='my-properties'>
      <div className='page-header'>
        <div className='header-content'>
          <h1>My Properties</h1>
          <p>Manage your listings and track their performance</p>
        </div>

        {hasPermission('create_listing') && (
          <Link to='/add-property' className='add-property-btn'>
            + Add New Property
          </Link>
        )}
      </div>

      {error && <div className='error-message'>{error}</div>}

      {/* Statistics Cards */}
      <div className='stats-grid'>
        <div className='stat-card'>
          <div className='stat-number'>{stats.total}</div>
          <div className='stat-label'>Total Properties</div>
        </div>
        <div className='stat-card'>
          <div className='stat-number'>{stats.active}</div>
          <div className='stat-label'>Active</div>
        </div>
        <div className='stat-card'>
          <div className='stat-number'>{stats.inactive}</div>
          <div className='stat-label'>Inactive</div>
        </div>
        <div className='stat-card'>
          <div className='stat-number'>{stats.archived}</div>
          <div className='stat-label'>Archived</div>
        </div>
      </div>

      {/* Filters and Search */}
      <div className='controls-section'>
        <div className='filter-tabs'>
          <button
            className={`filter-tab ${filter === 'all' ? 'active' : ''}`}
            onClick={() => setFilter('all')}
          >
            All Properties
          </button>
          <button
            className={`filter-tab ${filter === 'active' ? 'active' : ''}`}
            onClick={() => setFilter('active')}
          >
            Active
          </button>
          <button
            className={`filter-tab ${filter === 'inactive' ? 'active' : ''}`}
            onClick={() => setFilter('inactive')}
          >
            Inactive
          </button>
          <button
            className={`filter-tab ${filter === 'archived' ? 'active' : ''}`}
            onClick={() => setFilter('archived')}
          >
            Archived
          </button>
        </div>

        <div className='search-box'>
          <input
            type='text'
            placeholder='Search properties by name or location...'
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      {/* Properties List */}
      {filteredProperties.length === 0 ? (
        <div className='empty-state'>
          {properties.length === 0 ? (
            <>
              <div className='empty-icon'>🏠</div>
              <h3>No properties yet</h3>
              <p>Start hosting by adding your first property</p>
              {hasPermission('create_listing') && (
                <Link to='/add-property' className='cta-button'>
                  Add Your First Property
                </Link>
              )}
            </>
          ) : (
            <>
              <div className='empty-icon'>🔍</div>
              <h3>No properties found</h3>
              <p>Try adjusting your filters or search terms</p>
            </>
          )}
        </div>
      ) : (
        <div className='properties-grid'>
          {filteredProperties.map((property) => (
            <PropertyCard
              key={property._id}
              property={property}
              onArchive={handleArchiveProperty}
              onDelete={handleDeleteProperty}
              hasPermission={hasPermission}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const PropertyCard = ({ property, onArchive, onDelete, hasPermission }) => {
  const navigate = useNavigate();
  const [showMenu, setShowMenu] = useState(false);

  const getStatusColor = () => {
    if (property.isArchived) return 'archived';
    if (property.isActive) return 'active';
    return 'inactive';
  };

  const getStatusText = () => {
    if (property.isArchived) return 'Archived';
    if (property.isActive) return 'Active';
    return 'Inactive';
  };

  return (
    <div className='property-card'>
      <div className='property-image'>
        {property.images && property.images.length > 0 ? (
          <img src={property.images[0]} alt={property.title} />
        ) : (
          <div className='placeholder-image'>
            <span>No Image</span>
          </div>
        )}

        <div className={`property-status ${getStatusColor()}`}>
          {getStatusText()}
        </div>

        <div className='property-menu'>
          <button
            className='menu-toggle'
            onClick={() => setShowMenu(!showMenu)}
          >
            ⋮
          </button>

          {showMenu && (
            <div className='property-menu-dropdown'>
              <button onClick={() => navigate(`/property/${property._id}`)}>
                View Details
              </button>

              {hasPermission('edit_listing', property) && (
                <button
                  onClick={() => navigate(`/property/${property._id}/edit`)}
                >
                  Edit Property
                </button>
              )}

              <button
                onClick={() => navigate(`/property/${property._id}/bookings`)}
              >
                View Bookings
              </button>

              {!property.isArchived &&
                hasPermission('edit_listing', property) && (
                  <button onClick={() => onArchive(property._id)}>
                    Archive
                  </button>
                )}

              {hasPermission('delete_listing', property) && (
                <button
                  onClick={() => onDelete(property._id)}
                  className='danger-action'
                >
                  Delete
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      <div className='property-info'>
        <h3>{property.title}</h3>

        <div className='property-location'>
          {property.location?.city}, {property.location?.state}
        </div>

        <div className='property-meta'>
          <span className='property-type'>{property.propertyType}</span>
          <span className='property-capacity'>
            {property.capacity?.guests} guests • {property.capacity?.bedrooms}{' '}
            bed • {property.capacity?.bathrooms} bath
          </span>
        </div>

        <div className='property-stats'>
          <div className='stat-item'>
            <span className='stat-value'>${property.price}</span>
            <span className='stat-label'>per night</span>
          </div>

          <div className='stat-item'>
            <span className='stat-value'>{property.reviewCount || 0}</span>
            <span className='stat-label'>reviews</span>
          </div>

          <div className='stat-item'>
            <span className='stat-value'>{property.viewCount || 0}</span>
            <span className='stat-label'>views</span>
          </div>
        </div>

        <div className='property-actions'>
          <button
            onClick={() => navigate(`/property/${property._id}`)}
            className='action-btn primary'
          >
            View
          </button>

          {hasPermission('edit_listing', property) && (
            <button
              onClick={() => navigate(`/property/${property._id}/edit`)}
              className='action-btn secondary'
            >
              Edit
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default MyProperties;
