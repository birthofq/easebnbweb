import React from 'react';

const ReviewCard = ({ review }) => {
  const renderStars = (rating) => {
    return [...Array(5)].map((_, i) => (
      <span key={i} className={i < rating ? 'star filled' : 'star'}>
        ★
      </span>
    ));
  };

  return (
    <div className='review-card'>
      <div className='review-header'>
        <div className='reviewer-info'>
          <img
            src={review.guest.avatar || '/default-avatar.png'}
            alt={`${review.guest.firstName} ${review.guest.lastName}`}
            className='reviewer-avatar'
          />
          <div>
            <h4>
              {review.guest.firstName} {review.guest.lastName}
            </h4>
            <div className='rating'>{renderStars(review.rating)}</div>
          </div>
        </div>
        <span className='review-date'>
          {new Date(review.createdAt).toLocaleDateString()}
        </span>
      </div>

      <p className='review-comment'>{review.comment}</p>
    </div>
  );
};

export default ReviewCard;
