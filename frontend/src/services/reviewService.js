import axios from 'axios';

const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000';

// Helper function to get auth config
const getAuthConfig = () => {
  const token = localStorage.getItem('token');
  return {
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
  };
};

class ReviewService {
  // Create a new review
  async createReview(reviewData) {
    try {
      const response = await axios.post(
        `${API_URL}/api/reviews`,
        reviewData,
        getAuthConfig()
      );
      return {
        success: true,
        review: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to create review',
      };
    }
  }

  // Get reviews for a property
  async getPropertyReviews(propertyId, params = {}) {
    try {
      const { page = 1, limit = 10, sort = 'newest', rating = 'all' } = params;

      const response = await axios.get(
        `${API_URL}/api/reviews/property/${propertyId}`,
        {
          params: { page, limit, sort, rating },
        }
      );

      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to fetch reviews',
      };
    }
  }

  // Get rating breakdown for a property
  async getPropertyRatingBreakdown(propertyId) {
    try {
      const response = await axios.get(
        `${API_URL}/api/reviews/property/${propertyId}/breakdown`
      );

      return {
        success: true,
        breakdown: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error.response?.data?.message || 'Failed to fetch rating breakdown',
      };
    }
  }

  // Get current user's reviews
  async getMyReviews() {
    try {
      const response = await axios.get(
        `${API_URL}/api/reviews/my-reviews`,
        getAuthConfig()
      );

      return {
        success: true,
        reviews: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to fetch your reviews',
      };
    }
  }

  // Update a review
  async updateReview(reviewId, reviewData) {
    try {
      const response = await axios.put(
        `${API_URL}/api/reviews/${reviewId}`,
        reviewData,
        getAuthConfig()
      );

      return {
        success: true,
        review: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to update review',
      };
    }
  }

  // Delete a review
  async deleteReview(reviewId) {
    try {
      await axios.delete(`${API_URL}/api/reviews/${reviewId}`, getAuthConfig());

      return {
        success: true,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to delete review',
      };
    }
  }

  // Report a review
  async reportReview(reviewId, reason) {
    try {
      const response = await axios.post(
        `${API_URL}/api/reviews/${reviewId}/report`,
        { reason },
        getAuthConfig()
      );

      return {
        success: true,
        data: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.message || 'Failed to report review',
      };
    }
  }

  // Get reviews that can be written (completed bookings without reviews)
  async getReviewableBookings() {
    try {
      const response = await axios.get(
        `${API_URL}/api/reviews/reviewable-bookings`,
        getAuthConfig()
      );

      return {
        success: true,
        bookings: response.data,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error.response?.data?.message ||
          'Failed to fetch reviewable bookings',
      };
    }
  }

  // Check if a booking can be reviewed
  async canReviewBooking(bookingId) {
    try {
      const response = await axios.get(
        `${API_URL}/api/reviews/can-review/${bookingId}`,
        getAuthConfig()
      );

      return {
        success: true,
        canReview: response.data.canReview,
        reason: response.data.reason,
      };
    } catch (error) {
      return {
        success: false,
        error:
          error.response?.data?.message || 'Failed to check review eligibility',
      };
    }
  }
}

// Create and export a singleton instance
const reviewService = new ReviewService();
export default reviewService;
