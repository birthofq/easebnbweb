const mongoose = require('mongoose');
const Notification = require('../models/Notification');

// Load environment variables
require('dotenv').config();

const fixNotificationUrls = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    // Find all notifications with the old URL format
    const notifications = await Notification.find({
      actionUrl: { $regex: '^/properties/' }
    });

    console.log(`Found ${notifications.length} notifications with old URL format`);

    // Update each notification
    for (const notification of notifications) {
      const oldUrl = notification.actionUrl;
      const newUrl = oldUrl.replace('/properties/', '/property/');
      
      await Notification.findByIdAndUpdate(notification._id, {
        actionUrl: newUrl
      });
      
      console.log(`Updated notification ${notification._id}: ${oldUrl} → ${newUrl}`);
    }

    console.log('✅ All notification URLs have been fixed');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error fixing notification URLs:', error);
    process.exit(1);
  }
};

fixNotificationUrls();