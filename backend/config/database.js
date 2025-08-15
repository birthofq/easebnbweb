const mongoose = require('mongoose');

// Database connection with optimization
// const connectDB = async () => {
//   try {
//     const conn = await mongoose.connect(process.env.MONGODB_URI, {
//       // Connection pool optimization
//       maxPoolSize: 10, // Maintain up to 10 socket connections
//       serverSelectionTimeoutMS: 5000, // Keep trying to send operations for 5 seconds
//       socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
//       bufferCommands: false, // Disable mongoose buffering
//       bufferMaxEntries: 0, // Disable mongoose buffering

//       // Performance optimizations
//       readPreference: 'primary', // Read from primary for consistency
//       writeConcern: {
//         w: 'majority',
//         j: true, // Wait for journaling
//         wtimeout: 5000,
//       },
//     });

//     console.log(`✅ MongoDB Connected: ${conn.connection.host}`);

//     // Create indexes after connection
//     // await createIndexes();

//     return conn;
//   } catch (error) {
//     console.error('❌ Database connection error:', error);
//     process.exit(1);
//   }
// };

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(
      process.env.MONGODB_URI || 'mongodb://localhost:27017/airbnb_clone',
      {
        useNewUrlParser: true,
        useUnifiedTopology: true,
      }
    );

    console.log(`✅ MongoDB connected: ${conn.connection.host}`);

    // Test the connection with a simple query
    try {
      const collections = await mongoose.connection.db
        .listCollections()
        .toArray();
      console.log(
        '📊 Available collections:',
        collections.map((c) => c.name)
      );
    } catch (error) {
      console.error('Error listing collections:', error.message);
    }
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    process.exit(1);
  }
};

// Handle MongoDB connection events
mongoose.connection.on('error', (error) => {
  console.error('❌ MongoDB connection error:', error);
});

mongoose.connection.on('disconnected', () => {
  console.log('⚠️ MongoDB disconnected');
});

mongoose.connection.on('reconnected', () => {
  console.log('✅ MongoDB reconnected');
});

// Index creation function
const createIndexes = async () => {
  try {
    console.log('📊 Creating database indexes...');

    // User model indexes
    await createUserIndexes();

    // Property model indexes
    await createPropertyIndexes();

    // Booking model indexes
    await createBookingIndexes();

    // Transaction model indexes
    await createTransactionIndexes();

    // Review model indexes
    await createReviewIndexes();

    console.log('✅ All database indexes created successfully');
  } catch (error) {
    console.error('❌ Error creating indexes:', error);
  }
};

// User collection indexes
const createUserIndexes = async () => {
  const User = mongoose.connection.collection('users');

  await Promise.all([
    // Unique email index for authentication
    User.createIndex({ email: 1 }, { unique: true, background: true }),

    // User role index for authorization
    User.createIndex({ role: 1 }, { background: true }),

    // Host status index for filtering
    User.createIndex({ isHost: 1 }, { background: true }),

    // Email verification index
    User.createIndex(
      { 'emailVerification.isVerified': 1 },
      { background: true }
    ),

    // Location-based search for hosts
    User.createIndex(
      { 'address.city': 1, 'address.country': 1 },
      { background: true }
    ),

    // Created date for user analytics
    User.createIndex({ createdAt: -1 }, { background: true }),

    // Compound index for host filtering
    User.createIndex(
      {
        isHost: 1,
        'hostProfile.status': 1,
        'emailVerification.isVerified': 1,
      },
      { background: true }
    ),

    // Text search index for user names
    User.createIndex(
      {
        firstName: 'text',
        lastName: 'text',
        email: 'text',
      },
      {
        background: true,
        name: 'user_text_search',
      }
    ),
  ]);

  console.log('✅ User indexes created');
};

// Property collection indexes
const createPropertyIndexes = async () => {
  const Property = mongoose.connection.collection('properties');

  await Promise.all([
    // Host reference index
    Property.createIndex({ host: 1 }, { background: true }),

    // Location-based search (most important for property search)
    Property.createIndex({ 'location.city': 1 }, { background: true }),
    Property.createIndex({ 'location.country': 1 }, { background: true }),

    // Geospatial index for location-based queries
    Property.createIndex(
      {
        'location.coordinates': '2dsphere',
      },
      { background: true }
    ),

    // Price range filtering
    Property.createIndex({ price: 1 }, { background: true }),

    // Property type filtering
    Property.createIndex({ propertyType: 1 }, { background: true }),

    // Capacity filtering
    Property.createIndex({ 'capacity.guests': 1 }, { background: true }),

    // Rating for sorting
    Property.createIndex({ rating: -1 }, { background: true }),

    // Created date for recent listings
    Property.createIndex({ createdAt: -1 }, { background: true }),

    // Compound index for common search patterns
    Property.createIndex(
      {
        'location.city': 1,
        propertyType: 1,
        price: 1,
        'capacity.guests': 1,
      },
      { background: true }
    ),

    // Compound index for host dashboard
    Property.createIndex(
      {
        host: 1,
        createdAt: -1,
      },
      { background: true }
    ),

    // Text search index for property search
    Property.createIndex(
      {
        title: 'text',
        description: 'text',
        'location.address': 'text',
        'location.city': 'text',
        amenities: 'text',
      },
      {
        background: true,
        name: 'property_text_search',
        weights: {
          title: 10,
          'location.city': 8,
          description: 5,
          'location.address': 3,
          amenities: 1,
        },
      }
    ),

    // Availability search index
    Property.createIndex(
      {
        'availability.startDate': 1,
        'availability.endDate': 1,
      },
      { background: true }
    ),
  ]);

  console.log('✅ Property indexes created');
};

// Booking collection indexes
const createBookingIndexes = async () => {
  const Booking = mongoose.connection.collection('bookings');

  await Promise.all([
    // Guest reference index
    Booking.createIndex({ guest: 1 }, { background: true }),

    // Property reference index
    Booking.createIndex({ property: 1 }, { background: true }),

    // Booking status for filtering
    Booking.createIndex({ status: 1 }, { background: true }),

    // Payment status for payment processing
    Booking.createIndex({ paymentStatus: 1 }, { background: true }),

    // Date range indexes for availability checks
    Booking.createIndex({ checkIn: 1 }, { background: true }),
    Booking.createIndex({ checkOut: 1 }, { background: true }),

    // Compound index for date range queries
    Booking.createIndex(
      {
        property: 1,
        checkIn: 1,
        checkOut: 1,
        status: 1,
      },
      { background: true }
    ),

    // Guest booking history
    Booking.createIndex(
      {
        guest: 1,
        createdAt: -1,
      },
      { background: true }
    ),

    // Host booking management
    Booking.createIndex(
      {
        property: 1,
        status: 1,
        createdAt: -1,
      },
      { background: true }
    ),

    // Payment reference for webhook processing
    Booking.createIndex(
      { paymentReference: 1 },
      {
        background: true,
        sparse: true, // Only index documents that have this field
      }
    ),

    // Host approval workflow
    Booking.createIndex(
      {
        property: 1,
        hostApprovalStatus: 1,
        createdAt: -1,
      },
      { background: true }
    ),

    // Upcoming bookings for notifications
    Booking.createIndex(
      {
        status: 1,
        checkIn: 1,
      },
      { background: true }
    ),
  ]);

  console.log('✅ Booking indexes created');
};

// Transaction collection indexes
const createTransactionIndexes = async () => {
  const Transaction = mongoose.connection.collection('transactions');

  await Promise.all([
    // Transaction ID for lookups
    Transaction.createIndex(
      { transactionId: 1 },
      { unique: true, background: true }
    ),

    // Paystack reference for webhook processing
    Transaction.createIndex(
      { paystackReference: 1 },
      { unique: true, background: true }
    ),

    // Booking reference
    Transaction.createIndex({ booking: 1 }, { background: true }),

    // Guest transactions
    Transaction.createIndex({ guest: 1 }, { background: true }),

    // Host transactions
    Transaction.createIndex({ host: 1 }, { background: true }),

    // Property transactions
    Transaction.createIndex({ property: 1 }, { background: true }),

    // Transaction status
    Transaction.createIndex({ status: 1 }, { background: true }),

    // Transaction type and category
    Transaction.createIndex({ type: 1, category: 1 }, { background: true }),

    // Date for financial reporting
    Transaction.createIndex({ createdAt: -1 }, { background: true }),

    // Compound index for guest payment history
    Transaction.createIndex(
      {
        guest: 1,
        type: 1,
        status: 1,
        createdAt: -1,
      },
      { background: true }
    ),

    // Compound index for host earnings
    Transaction.createIndex(
      {
        host: 1,
        type: 1,
        status: 1,
        createdAt: -1,
      },
      { background: true }
    ),

    // Financial reporting index
    Transaction.createIndex(
      {
        createdAt: -1,
        status: 1,
        type: 1,
      },
      { background: true }
    ),
  ]);

  console.log('✅ Transaction indexes created');
};

// Review collection indexes
const createReviewIndexes = async () => {
  const Review = mongoose.connection.collection('reviews');

  await Promise.all([
    // Property reviews
    Review.createIndex({ property: 1 }, { background: true }),

    // Guest reviews
    Review.createIndex({ guest: 1 }, { background: true }),

    // Booking reference
    Review.createIndex({ booking: 1 }, { unique: true, background: true }),

    // Rating for filtering and sorting
    Review.createIndex({ rating: -1 }, { background: true }),

    // Date for recent reviews
    Review.createIndex({ createdAt: -1 }, { background: true }),

    // Compound index for property review listing
    Review.createIndex(
      {
        property: 1,
        createdAt: -1,
      },
      { background: true }
    ),

    // Text search for review content
    Review.createIndex(
      {
        comment: 'text',
      },
      {
        background: true,
        name: 'review_text_search',
      }
    ),
  ]);

  console.log('✅ Review indexes created');
};

// Index monitoring and maintenance
const getIndexStats = async () => {
  try {
    const collections = [
      'users',
      'properties',
      'bookings',
      'transactions',
      'reviews',
    ];
    const stats = {};

    for (const collectionName of collections) {
      const collection = mongoose.connection.collection(collectionName);
      const indexes = await collection.indexes();
      const collStats = await collection.stats();

      stats[collectionName] = {
        indexCount: indexes.length,
        totalSize: collStats.totalSize,
        totalIndexSize: collStats.totalIndexSize,
        indexes: indexes.map((idx) => ({
          name: idx.name,
          keys: idx.key,
          size: idx.size || 'unknown',
        })),
      };
    }

    return stats;
  } catch (error) {
    console.error('Error getting index stats:', error);
    return null;
  }
};

module.exports = {
  connectDB,
  createIndexes,
  getIndexStats,
};
