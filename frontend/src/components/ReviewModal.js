import React, { useState, useEffect } from 'react';
import ReviewForm from './ReviewForm';

const ReviewModal = ({
  isOpen,
  onClose,
  booking,
  property,
  existingReview = null,
  onReviewSubmitted,
}) => {
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }

    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      setIsClosing(false);
      onClose();
    }, 300);
  };

  const handleOverlayClick = (e) => {
    if (e.target === e.currentTarget) {
      handleClose();
    }
  };

  const handleReviewSubmitted = (review) => {
    if (onReviewSubmitted) {
      onReviewSubmitted(review);
    }
    handleClose();
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Escape') {
      handleClose();
    }
  };

  if (!isOpen && !isClosing) {
    return null;
  }

  return (
    <div
      className={`modal-overlay ${isClosing ? 'closing' : ''}`}
      onClick={handleOverlayClick}
      onKeyDown={handleKeyDown}
      tabIndex={-1}
    >
      <div
        className={`modal-container review-modal ${isClosing ? 'closing' : ''}`}
      >
        <div className='modal-header'>
          <div className='modal-header-content'>
            <div className='modal-header-icon'>
              <span className='icon'>⭐</span>
            </div>
            <h3>{existingReview ? 'Edit Review' : 'Write a Review'}</h3>
          </div>
          <button
            className='modal-close'
            onClick={handleClose}
            aria-label='Close modal'
          >
            <span>×</span>
          </button>
        </div>

        <div className='modal-content'>
          <ReviewForm
            booking={booking}
            property={property}
            existingReview={existingReview}
            onReviewSubmitted={handleReviewSubmitted}
            onCancel={handleClose}
          />
        </div>
      </div>
    </div>
  );
};

export default ReviewModal;
