import React, { useState } from 'react';

const StarRating = ({
  rating = 0,
  onRatingChange = null,
  interactive = false,
  size = 'medium',
  showValue = false,
  className = '',
}) => {
  const [hoverRating, setHoverRating] = useState(0);
  const [tempRating, setTempRating] = useState(rating);

  const getSizeClass = () => {
    switch (size) {
      case 'small':
        return 'star-rating-small';
      case 'large':
        return 'star-rating-large';
      case 'xlarge':
        return 'star-rating-xlarge';
      default:
        return 'star-rating-medium';
    }
  };

  const handleStarClick = (starValue) => {
    if (interactive && onRatingChange) {
      setTempRating(starValue);
      onRatingChange(starValue);
    }
  };

  const handleStarHover = (starValue) => {
    if (interactive) {
      setHoverRating(starValue);
    }
  };

  const handleMouseLeave = () => {
    if (interactive) {
      setHoverRating(0);
    }
  };

  const getStarClass = (starIndex) => {
    const currentRating = interactive ? hoverRating || tempRating : rating;
    const starValue = starIndex + 1;

    let classes = 'rating-star';

    if (currentRating >= starValue) {
      classes += ' filled';
    } else if (currentRating > starIndex && currentRating < starValue) {
      classes += ' half-filled';
    }

    if (interactive) {
      classes += ' interactive';
    }

    return classes;
  };

  const formatRatingValue = (value) => {
    return Number(value).toFixed(1);
  };

  return (
    <div className={`star-rating-container ${getSizeClass()} ${className}`}>
      <div className='star-rating-stars' onMouseLeave={handleMouseLeave}>
        {[...Array(5)].map((_, index) => (
          <button
            key={index}
            type='button'
            className={getStarClass(index)}
            onClick={() => handleStarClick(index + 1)}
            onMouseEnter={() => handleStarHover(index + 1)}
            disabled={!interactive}
            aria-label={`${index + 1} star${index > 0 ? 's' : ''}`}
          >
            <span className='star-icon'>★</span>
          </button>
        ))}
      </div>

      {showValue && (
        <span className='rating-value'>
          {formatRatingValue(interactive ? hoverRating || tempRating : rating)}
        </span>
      )}
    </div>
  );
};

export default StarRating;
