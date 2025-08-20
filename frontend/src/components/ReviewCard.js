import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import StarRating from './StarRating';
import reviewService from '../services/reviewService';

const ReviewCard = ({
  review,
  onReviewUpdated,
  onReviewDeleted,
  showProperty = false,
  allowEdit = true,
  allowReport = true,
}) => {
  const { user } = useAuth();
  const [expanded, setExpanded] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isOwnReview = user && review.guest._id === user._id;
  const isAdmin = user && user.role === 'admin';
  const canEdit = allowEdit && isOwnReview;
  const canDelete = isOwnReview || isAdmin;
  const canReport = allowReport && !isOwnReview && user;

  const commentLimit = 200;
  const needsExpansion = review.comment.length > commentLimit;
  const displayComment =
    expanded || !needsExpansion
      ? review.comment
      : review.comment.substring(0, commentLimit) + '...';

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this review?')) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await reviewService.deleteReview(review._id);

      if (result.success) {
        if (onReviewDeleted) {
          onReviewDeleted(review._id);
        }
      } else {
        setError(result.error);
      }
    } catch (error) {
      setError('Failed to delete review');
    } finally {
      setLoading(false);
    }
  };

  const handleReport = async () => {
    const reason = prompt('Please provide a reason for reporting this review:');
    if (!reason || reason.trim().length === 0) {
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await reviewService.reportReview(
        review._id,
        reason.trim()
      );

      if (result.success) {
        alert(
          'Review reported successfully. Thank you for helping maintain our community standards.'
        );
      } else {
        setError(result.error);
      }
    } catch (error) {
      setError('Failed to report review');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    } else if (diffDays < 30) {
      const weeks = Math.floor(diffDays / 7);
      return `${weeks} week${weeks > 1 ? 's' : ''} ago`;
    } else if (diffDays < 365) {
      const months = Math.floor(diffDays / 30);
      return `${months} month${months > 1 ? 's' : ''} ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  const getInitials = (firstName, lastName) => {
    return `${firstName?.charAt(0) || ''}${
      lastName?.charAt(0) || ''
    }`.toUpperCase();
  };

  return (
    <div className='review-card'>
      {error && <div className='review-error'>{error}</div>}

      <div className='review-header'>
        <div className='reviewer-info'>
          <div className='reviewer-avatar'>
            {review.guest.avatar ? (
              <img
                src={review.guest.avatar}
                alt={`${review.guest.firstName} ${review.guest.lastName}`}
                className='avatar-image'
              />
            ) : (
              <div className='avatar-placeholder'>
                {getInitials(review.guest.firstName, review.guest.lastName)}
              </div>
            )}
          </div>
          <div className='reviewer-details'>
            <h4>
              {review.guest.firstName} {review.guest.lastName}
            </h4>
            <div className='review-meta'>
              <StarRating rating={review.rating} size='small' />
              <span className='review-date'>
                {formatDate(review.createdAt)}
              </span>
            </div>
          </div>
        </div>

        <div className='review-actions'>
          <div className='review-rating-badge'>
            <span className='rating-number'>{review.rating.toFixed(1)}</span>
            <span className='rating-text'>★</span>
          </div>

          {(canEdit || canDelete || canReport) && (
            <div className='action-menu'>
              <button
                className='action-menu-trigger'
                onClick={() => setShowActions(!showActions)}
                aria-label='Review actions'
              >
                ⋮
              </button>

              {showActions && (
                <div className='action-menu-dropdown'>
                  {canEdit && (
                    <button
                      className='action-menu-item'
                      onClick={() => {
                        setShowActions(false);
                        // Trigger edit mode - this would be handled by parent component
                        if (onReviewUpdated) {
                          onReviewUpdated(review, 'edit');
                        }
                      }}
                      disabled={loading}
                    >
                      Edit Review
                    </button>
                  )}

                  {canDelete && (
                    <button
                      className='action-menu-item delete'
                      onClick={() => {
                        setShowActions(false);
                        handleDelete();
                      }}
                      disabled={loading}
                    >
                      Delete Review
                    </button>
                  )}

                  {canReport && (
                    <button
                      className='action-menu-item report'
                      onClick={() => {
                        setShowActions(false);
                        handleReport();
                      }}
                      disabled={loading}
                    >
                      Report Review
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {showProperty && review.property && (
        <div className='review-property-info'>
          <h5>{review.property.title}</h5>
          <p>
            {review.property.location?.city},{' '}
            {review.property.location?.country}
          </p>
        </div>
      )}

      <div className='review-content'>
        <p className='review-comment'>{displayComment}</p>

        {needsExpansion && (
          <button className='expand-btn' onClick={() => setExpanded(!expanded)}>
            {expanded ? 'Show less' : 'Show more'}
          </button>
        )}
      </div>

      {review.flagged && isAdmin && (
        <div className='review-admin-notice'>
          <span className='flag-icon'>⚠️</span>
          This review has been flagged for review
        </div>
      )}

      {loading && (
        <div className='review-loading-overlay'>
          <div className='loading-spinner'>
            <div className='spinner'></div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ReviewCard;
