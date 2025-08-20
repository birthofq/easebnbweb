import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ReviewCard from '../components/ReviewCard';
import ReviewModal from '../components/ReviewModal';
import reviewService from '../services/reviewService';

const MyReviews = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [reviews, setReviews] = useState([]);
  const [reviewableBookings, setReviewableBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('written');
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [editingReview, setEditingReview] = useState(null);

  useEffect(() => {
    loadUserReviews();
    if (activeTab === 'pending') {
      loadReviewableBookings();
    }
  }, [activeTab]);

  const loadUserReviews = async () => {
    try {
      setLoading(true);
      const result = await reviewService.getMyReviews();

      if (result.success) {
        setReviews(result.reviews);
      } else {
        setError(result.error);
      }
    } catch (error) {
      setError('Failed to load your reviews');
    } finally {
      setLoading(false);
    }
  };

  const loadReviewableBookings = async () => {
    try {
      setLoading(true);
      const result = await reviewService.getReviewableBookings();

      if (result.success) {
        setReviewableBookings(result.bookings);
      } else {
        setError(result.error);
      }
    } catch (error) {
      setError('Failed to load pending reviews');
    } finally {
      setLoading(false);
    }
  };

  const handleWriteReview = (booking) => {
    setSelectedBooking(booking);
    setEditingReview(null);
    setShowReviewModal(true);
  };

  const handleEditReview = (review) => {
    setEditingReview(review);
    setSelectedBooking(review.booking);
    setShowReviewModal(true);
  };

  const handleReviewSubmitted = (review) => {
    if (editingReview) {
      // Update existing review
      setReviews((prev) =>
        prev.map((r) => (r._id === review._id ? review : r))
      );
    } else {
      // Add new review
      setReviews((prev) => [review, ...prev]);
      // Remove from reviewable bookings
      setReviewableBookings((prev) =>
        prev.filter((b) => b._id !== selectedBooking._id)
      );
    }

    setShowReviewModal(false);
    setSelectedBooking(null);
    setEditingReview(null);
  };

  const handleReviewDeleted = (reviewId) => {
    setReviews((prev) => prev.filter((r) => r._id !== reviewId));
  };

  const handleReviewUpdated = (review, action) => {
    if (action === 'edit') {
      handleEditReview(review);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const tabs = [
    { id: 'written', label: 'My Reviews', count: reviews.length },
    {
      id: 'pending',
      label: 'Pending Reviews',
      count: reviewableBookings.length,
    },
  ];

  return (
    <div className='my-reviews-page'>
      <div className='page-header'>
        <div className='header-content'>
          <h1>My Reviews</h1>
          <p>Manage your reviews and provide feedback on your stays</p>
        </div>
      </div>

      <div className='reviews-navigation'>
        <div className='reviews-tabs'>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              className={`reviews-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
              {tab.count > 0 && <span className='tab-count'>{tab.count}</span>}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className='error-message'>
          {error}
          <button
            onClick={() => {
              setError('');
              activeTab === 'written'
                ? loadUserReviews()
                : loadReviewableBookings();
            }}
            className='btn-secondary'
          >
            Try Again
          </button>
        </div>
      )}

      <div className='reviews-content'>
        {loading ? (
          <div className='application'>
            <div className='loading-container'>
              <div className='loading-spinner'>
                <div className='spinner'></div>
              </div>
              <p>
                Loading{' '}
                {activeTab === 'written' ? 'your reviews' : 'pending reviews'}
                ...
              </p>
            </div>
          </div>
        ) : (
          <>
            {activeTab === 'written' && (
              <div className='written-reviews'>
                {reviews.length > 0 ? (
                  <div className='reviews-grid'>
                    {reviews.map((review) => (
                      <ReviewCard
                        key={review._id}
                        review={review}
                        showProperty={true}
                        onReviewUpdated={handleReviewUpdated}
                        onReviewDeleted={handleReviewDeleted}
                      />
                    ))}
                  </div>
                ) : (
                  <div className='empty-state'>
                    <div className='empty-icon'>📝</div>
                    <h3>No reviews yet</h3>
                    <p>
                      You haven't written any reviews yet. After completing a
                      stay, you can write a review to help other travelers.
                    </p>
                    <button
                      onClick={() => navigate('/')}
                      className='btn-primary book-button'
                    >
                      Find Properties to Book
                    </button>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'pending' && (
              <div className='pending-reviews'>
                {reviewableBookings.length > 0 ? (
                  <div className='reviewable-bookings'>
                    <div className='section-header'>
                      <h3>Write Reviews for Your Recent Stays</h3>
                      <p>Help other travelers by sharing your experience</p>
                    </div>

                    <div className='bookings-grid'>
                      {reviewableBookings.map((booking) => (
                        <div
                          key={booking._id}
                          className='reviewable-booking-card'
                        >
                          <div className='booking-property'>
                            <div className='property-image'>
                              {booking.property.images &&
                              booking.property.images.length > 0 ? (
                                <img
                                  src={booking.property.images[0]}
                                  alt={booking.property.title}
                                />
                              ) : (
                                <div className='placeholder-image'>🏠</div>
                              )}
                            </div>

                            <div className='property-details'>
                              <h4>{booking.property.title}</h4>
                              <p className='property-location'>
                                {booking.property.location?.city},{' '}
                                {booking.property.location?.country}
                              </p>
                              <div className='booking-dates'>
                                <span>
                                  Stay: {formatDate(booking.checkIn)} -{' '}
                                  {formatDate(booking.checkOut)}
                                </span>
                              </div>
                              <div className='booking-info'>
                                <span>
                                  {booking.guests} guest
                                  {booking.guests !== 1 ? 's' : ''}
                                </span>
                                <span>•</span>
                                <span>${booking.totalPrice} total</span>
                              </div>
                            </div>
                          </div>

                          <div className='booking-actions'>
                            <button
                              onClick={() => handleWriteReview(booking)}
                              className='btn-primary write-review-btn'
                            >
                              Write Review
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className='empty-state'>
                    <div className='empty-icon'>✅</div>
                    <h3>All caught up!</h3>
                    <p>
                      You don't have any pending reviews. All your recent stays
                      have been reviewed.
                    </p>
                    <Link to='/bookings' className='btn-secondary'>
                      View Booking History
                    </Link>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>

      <ReviewModal
        isOpen={showReviewModal}
        onClose={() => {
          setShowReviewModal(false);
          setSelectedBooking(null);
          setEditingReview(null);
        }}
        booking={selectedBooking}
        property={selectedBooking?.property}
        existingReview={editingReview}
        onReviewSubmitted={handleReviewSubmitted}
      />
    </div>
  );
};

export default MyReviews;
