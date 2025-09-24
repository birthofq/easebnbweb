const mongoose = require('mongoose');
const Booking = require('../models/Booking');

async function updateBookingStatuses() {
  try {
    // Connect to database (use the same connection as your main app)
    console.log('🔄 Updating booking statuses...');

    // Update all bookings with 'accepted' status to 'approved'
    const result = await Booking.updateMany(
      { status: 'accepted' },
      { 
        $set: { status: 'approved' },
        $push: {
          statusHistory: {
            status: 'accepted',
            changedAt: new Date(),
            reason: 'Status updated from accepted to approved for consistency'
          }
        }
      }
    );

    console.log(`✅ Updated ${result.modifiedCount} bookings from 'accepted' to 'approved'`);

    // Check for any remaining 'accepted' statuses
    const remainingAccepted = await Booking.countDocuments({ status: 'accepted' });
    console.log(`📊 Remaining bookings with 'accepted' status: ${remainingAccepted}`);

    // Show current status distribution
    const statusCounts = await Booking.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    console.log('📈 Current booking status distribution:');
    statusCounts.forEach(({ _id, count }) => {
      console.log(`  ${_id}: ${count}`);
    });

  } catch (error) {
    console.error('❌ Error updating booking statuses:', error);
  }
}

// Export for use as module or run directly
if (require.main === module) {
  // Running directly - need to connect to DB
  require('dotenv').config();
  
  mongoose.connect(process.env.MONGODB_URI || process.env.DB_CONNECTION_STRING)
    .then(() => {
      console.log('📡 Connected to database');
      return updateBookingStatuses();
    })
    .then(() => {
      console.log('✨ Status update completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Failed to update statuses:', error);
      process.exit(1);
    });
} else {
  // Being imported as module
  module.exports = updateBookingStatuses;
}