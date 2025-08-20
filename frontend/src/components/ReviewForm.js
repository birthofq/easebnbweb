import React, { useState } from 'react';
import StarRating from './StarRating';
import reviewService from '../services/reviewService';

const ReviewForm = ({
  booking,
  property,
  onReviewSubmitted,
  onCancel,
  existingReview = null,
}) => {
  const [formData, setFormData] = useState({
    rating: existingReview?.rating || 0,
    comment: existingReview?.comment || '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isEditing = !!existingReview;
  const minCommentLength = 10;
  const maxCommentLength = 1000;

  const handleRatingChange = (rating) => {
    setFormData((prev) => ({ ...prev, rating }));
    setError('');
  };

  const handleCommentChange = (e) => {
    const comment = e.target.value;
    if (comment.length <= maxCommentLength) {
      setFormData((prev) => ({ ...prev, comment }));
      setError('');
    }
  };

  const validateForm = () => {
    if (formData.rating === 0) {
      setError('Please select a rating');
      return false;
    }

    if (formData.comment.trim().length < minCommentLength) {
      setError(`Comment must be at least ${minCommentLength} characters long`);
      return false;
    }

    if (formData.comment.trim().length > maxCommentLength) {
      setError(`Comment must be no more than ${maxCommentLength} characters`);
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      let result;

      if (isEditing) {
        result = await reviewService.updateReview(existingReview._id, {
          rating: formData.rating,
          comment: formData.comment.trim(),
        });
      } else {
        result = await reviewService.createReview({
          bookingId: booking._id,
          propertyId: property._id,
          rating: formData.rating,
          comment: formData.comment.trim(),
        });
      }

      if (result.success) {
        if (onReviewSubmitted) {
          onReviewSubmitted(result.review);
        }
      } else {
        setError(result.error);
      }
    } catch (error) {
      setError('An unexpected error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getRatingDescription = (rating) => {
    switch (rating) {
      case 1:
        return 'Poor - Significant issues';
      case 2:
        return 'Fair - Below expectations';
      case 3:
        return 'Good - Met expectations';
      case 4:
        return 'Very Good - Exceeded expectations';
      case 5:
        return 'Excellent - Outstanding experience';
      default:
        return 'Select a rating';
    }
  };

  const characterCount = formData.comment.length;
  const remainingChars = maxCommentLength - characterCount;

  return (
    <div className='review-form-container'>
      <div className='review-form-header'>
        <h3>{isEditing ? 'Edit Your Review' : 'Write a Review'}</h3>
        <div className='property-info'>
          <h4>{property.title}</h4>
          <p>
            {property.location?.city}, {property.location?.country}
          </p>
          {booking && (
            <p className='booking-dates'>
              Stay: {new Date(booking.checkIn).toLocaleDateString()} -{' '}
              {new Date(booking.checkOut).toLocaleDateString()}
            </p>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className='review-form'>
        {error && <div className='error-message'>{error}</div>}

        <div className='form-group'>
          <label htmlFor='rating'>Overall Rating *</label>
          <div className='rating-input-section'>
            <StarRating
              rating={formData.rating}
              onRatingChange={handleRatingChange}
              interactive={true}
              size='large'
              showValue={true}
            />
            <p className='rating-description'>
              {getRatingDescription(formData.rating)}
            </p>
          </div>
        </div>

        <div className='form-group'>
          <label htmlFor='comment'>Your Review *</label>
          <textarea
            id='comment'
            value={formData.comment}
            onChange={handleCommentChange}
            placeholder='Share your experience with this property. What did you like? What could be improved?'
            rows={6}
            className={`review-textarea ${
              characterCount > maxCommentLength ? 'error' : ''
            }`}
            required
          />
          <div className='character-count'>
            <span className={`count ${remainingChars < 50 ? 'warning' : ''}`}>
              {characterCount}/{maxCommentLength}
            </span>
            {characterCount < minCommentLength && (
              <span className='minimum-notice'>
                ({minCommentLength - characterCount} more characters needed)
              </span>
            )}
          </div>
        </div>

        <div className='review-guidelines'>
          <h4>Review Guidelines</h4>
          <ul>
            <li>Be honest and constructive in your feedback</li>
            <li>Focus on your actual experience with the property</li>
            <li>Avoid personal information or inappropriate content</li>
            <li>Help future guests make informed decisions</li>
          </ul>
        </div>

        <div className='form-actions'>
          <button
            type='button'
            onClick={onCancel}
            className='btn-secondary'
            disabled={loading}
          >
            Cancel
          </button>
          <button
            type='submit'
            className='btn-primary'
            disabled={
              loading ||
              formData.rating === 0 ||
              characterCount < minCommentLength
            }
          >
            {loading ? (
              <>
                <span className='loading-spinner'></span>
                {isEditing ? 'Updating...' : 'Submitting...'}
              </>
            ) : isEditing ? (
              'Update Review'
            ) : (
              'Submit Review'
            )}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ReviewForm;
