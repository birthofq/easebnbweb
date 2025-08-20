import React, { useState, useEffect } from 'react';
import StarRating from './StarRating';
import reviewService from '../services/reviewService';

const RatingSummary = ({ propertyId, reviewCount = 0, averageRating = 0 }) => {
  const [breakdown, setBreakdown] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadRatingBreakdown();
  }, [propertyId]);

  const loadRatingBreakdown = async () => {
    if (!propertyId) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const result = await reviewService.getPropertyRatingBreakdown(propertyId);

      if (result.success) {
        setBreakdown(result.breakdown);
      } else {
        setError(result.error);
      }
    } catch (error) {
      setError('Failed to load rating breakdown');
    } finally {
      setLoading(false);
    }
  };

  const getRatingPercentage = (rating) => {
    if (!breakdown[rating] || reviewCount === 0) return 0;
    return Math.round((breakdown[rating] / reviewCount) * 100);
  };

  const getRatingLabel = (rating) => {
    switch (rating) {
      case 5:
        return 'Excellent';
      case 4:
        return 'Very Good';
      case 3:
        return 'Good';
      case 2:
        return 'Fair';
      case 1:
        return 'Poor';
      default:
        return '';
    }
  };

  if (loading) {
    return (
      <div className='rating-summary loading'>
        <div className='loading-spinner'>
          <div className='spinner'></div>
        </div>
        <p>Loading ratings...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className='rating-summary error'>
        <p className='error-text'>Unable to load ratings</p>
      </div>
    );
  }

  // No reviews case
  if (reviewCount === 0) {
    return (
      <div className='rating-summary no-reviews'>
        <div className='no-reviews-content'>
          <div className='no-reviews-stars'>
            <StarRating rating={0} size='large' />
          </div>
          <h3>No reviews yet</h3>
          <p>Be the first to review this property!</p>
          <p className='no-reviews-text'>
            Reviews help other guests make informed decisions.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className='rating-summary'>
      <div className='rating-overview'>
        <div className='average-rating'>
          <span className='rating-number'>{averageRating.toFixed(1)}</span>
          <div className='rating-stars'>
            <StarRating rating={averageRating} size='medium' />
          </div>
          <div className='review-count'>
            {reviewCount} review{reviewCount !== 1 ? 's' : ''}
          </div>
        </div>

        <div className='rating-breakdown'>
          {[5, 4, 3, 2, 1].map((rating) => (
            <div key={rating} className='rating-bar-row'>
              <span className='star-label'>{rating}</span>
              <span className='star-icon'>★</span>
              <div className='rating-bar-container'>
                <div
                  className='rating-bar-fill'
                  style={{ width: `${getRatingPercentage(rating)}%` }}
                ></div>
              </div>
              <span className='rating-count'>{breakdown[rating] || 0}</span>
            </div>
          ))}
        </div>
      </div>

      <div className='rating-labels'>
        <div className='rating-label-row'>
          <span className='label-rating'>5.0</span>
          <span className='label-text'>Excellent</span>
        </div>
        <div className='rating-label-row'>
          <span className='label-rating'>4.0</span>
          <span className='label-text'>Very Good</span>
        </div>
        <div className='rating-label-row'>
          <span className='label-rating'>3.0</span>
          <span className='label-text'>Good</span>
        </div>
        <div className='rating-label-row'>
          <span className='label-rating'>2.0</span>
          <span className='label-text'>Fair</span>
        </div>
        <div className='rating-label-row'>
          <span className='label-rating'>1.0</span>
          <span className='label-text'>Poor</span>
        </div>
      </div>
    </div>
  );
};

export default RatingSummary;
