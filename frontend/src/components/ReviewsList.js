import React, { useState, useEffect } from 'react';
import ReviewCard from './ReviewCard';
import reviewService from '../services/reviewService';

const ReviewsList = ({
  propertyId,
  onReviewUpdate,
  showFilters = true,
  initialLimit = 10,
}) => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState({
    page: 1,
    pages: 1,
    total: 0,
    hasMore: false,
  });

  const [filters, setFilters] = useState({
    sort: 'newest',
    rating: 'all',
    limit: initialLimit,
  });

  useEffect(() => {
    loadReviews();
  }, [propertyId, filters]);

  const loadReviews = async (reset = true) => {
    try {
      if (reset) {
        setLoading(true);
        setError('');
      }

      const params = {
        page: reset ? 1 : pagination.page + 1,
        limit: filters.limit,
        sort: filters.sort,
        rating: filters.rating,
      };

      const result = await reviewService.getPropertyReviews(propertyId, params);

      if (result.success) {
        const newReviews = result.data.reviews;

        if (reset) {
          setReviews(newReviews);
        } else {
          setReviews((prev) => [...prev, ...newReviews]);
        }

        setPagination(result.data.pagination);
      } else {
        setError(result.error);
      }
    } catch (error) {
      setError('Failed to load reviews');
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (filterType, value) => {
    setFilters((prev) => ({
      ...prev,
      [filterType]: value,
    }));
  };

  const handleLoadMore = () => {
    if (pagination.hasMore && !loading) {
      loadReviews(false);
    }
  };

  const handleReviewDeleted = (reviewId) => {
    setReviews((prev) => prev.filter((review) => review._id !== reviewId));
    setPagination((prev) => ({
      ...prev,
      total: prev.total - 1,
    }));

    if (onReviewUpdate) {
      onReviewUpdate('deleted', reviewId);
    }
  };

  const handleReviewUpdated = (review, action) => {
    if (action === 'edit') {
      // This would trigger edit mode in parent component
      if (onReviewUpdate) {
        onReviewUpdate('edit', review);
      }
    } else if (action === 'updated') {
      // Update the review in the list
      setReviews((prev) =>
        prev.map((r) => (r._id === review._id ? review : r))
      );

      if (onReviewUpdate) {
        onReviewUpdate('updated', review);
      }
    }
  };

  const sortOptions = [
    { value: 'newest', label: 'Newest first' },
    { value: 'oldest', label: 'Oldest first' },
    { value: 'highest', label: 'Highest rated' },
    { value: 'lowest', label: 'Lowest rated' },
  ];

  const ratingOptions = [
    { value: 'all', label: 'All ratings' },
    { value: '5', label: '5 stars' },
    { value: '4', label: '4 stars' },
    { value: '3', label: '3 stars' },
    { value: '2', label: '2 stars' },
    { value: '1', label: '1 star' },
  ];

  if (loading && reviews.length === 0) {
    return (
      <div className='reviews-list-loading'>
        <div className='loading-spinner'>
          <div className='spinner'></div>
        </div>
        <p>Loading reviews...</p>
      </div>
    );
  }

  if (error && reviews.length === 0) {
    return (
      <div className='reviews-list-error'>
        <p>{error}</p>
        <button onClick={() => loadReviews()} className='btn-secondary'>
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className='reviews-list'>
      {showFilters && (
        <div className='reviews-controls'>
          <div className='sort-controls'>
            <label htmlFor='sort-select'>Sort by:</label>
            <select
              id='sort-select'
              value={filters.sort}
              onChange={(e) => handleFilterChange('sort', e.target.value)}
              className='sort-select'
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className='filter-controls'>
            <label htmlFor='rating-filter'>Filter by rating:</label>
            <select
              id='rating-filter'
              value={filters.rating}
              onChange={(e) => handleFilterChange('rating', e.target.value)}
              className='rating-filter'
            >
              {ratingOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className='results-info'>
            <span>
              {pagination.total} review{pagination.total !== 1 ? 's' : ''}
              {filters.rating !== 'all' &&
                ` with ${filters.rating} star${
                  filters.rating !== '1' ? 's' : ''
                }`}
            </span>
          </div>
        </div>
      )}

      {reviews.length > 0 ? (
        <>
          <div className='reviews-grid'>
            {reviews.map((review) => (
              <ReviewCard
                key={review._id}
                review={review}
                onReviewUpdated={handleReviewUpdated}
                onReviewDeleted={handleReviewDeleted}
              />
            ))}
          </div>

          {pagination.hasMore && (
            <div className='load-more-section'>
              <button
                onClick={handleLoadMore}
                className='btn-secondary load-more-btn'
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className='loading-spinner'></span>
                    Loading more...
                  </>
                ) : (
                  `Load more reviews (${
                    pagination.total - reviews.length
                  } remaining)`
                )}
              </button>
            </div>
          )}
        </>
      ) : (
        <div className='no-reviews'>
          <div className='no-reviews-icon'>📝</div>
          <h3>No reviews yet</h3>
          <p>
            {filters.rating !== 'all' || filters.sort !== 'newest'
              ? 'No reviews match your current filters.'
              : 'Be the first to leave a review for this property!'}
          </p>
          {(filters.rating !== 'all' || filters.sort !== 'newest') && (
            <button
              onClick={() =>
                setFilters({
                  sort: 'newest',
                  rating: 'all',
                  limit: initialLimit,
                })
              }
              className='btn-secondary'
            >
              Clear Filters
            </button>
          )}
        </div>
      )}

      {error && reviews.length > 0 && (
        <div className='reviews-error-banner'>
          <p>Error loading more reviews: {error}</p>
          <button onClick={() => loadReviews(false)} className='btn-secondary'>
            Retry
          </button>
        </div>
      )}
    </div>
  );
};

export default ReviewsList;
