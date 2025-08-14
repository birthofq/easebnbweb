const mongoose = require('mongoose');
const User = require('../models/User');
require('dotenv').config();

async function migrateUsers() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const users = await User.find({});
    console.log(`Found ${users.length} users to migrate`);

    for (let user of users) {
      // Add new fields with default values if they don't exist
      if (!user.hostApplicationStatus) {
        user.hostApplicationStatus = user.isHost ? 'approved' : 'not_applied';
      }

      if (!user.verificationDocuments) {
        user.verificationDocuments = [];
      }

      if (!user.applicationSteps) {
        user.applicationSteps = {
          personalInfo: {
            completed: user.isHost,
            completedDate: user.isHost ? user.createdAt : null,
          },
          bankDetails: {
            completed: user.isHost,
            completedDate: user.isHost ? user.createdAt : null,
          },
          emergencyContact: {
            completed: user.isHost,
            completedDate: user.isHost ? user.createdAt : null,
          },
          documentVerification: {
            completed: user.isHost,
            completedDate: user.isHost ? user.createdAt : null,
          },
          agreementSigned: {
            completed: user.isHost,
            completedDate: user.isHost ? user.createdAt : null,
          },
        };
      }

      if (!user.hostProfile) {
        user.hostProfile = {
          languages: [],
          responseTime: '',
          hostingExperience: user.isHost ? 'experienced' : 'new',
          specializations: [],
          hostingStyle: '',
        };
      }

      await user.save();
    }

    console.log('Migration completed successfully');
    process.exit(0);
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

migrateUsers();
