// backend/scripts/create-admin.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
require('dotenv').config();

async function createAdmin() {
  try {
    // Connect to MongoDB
    await mongoose.connect(
      process.env.MONGODB_URI || 'mongodb://localhost:27017/airbnb_clone'
    );
    console.log('✅ Connected to MongoDB');

    // Admin account details
    const adminData = {
      firstName: 'Admin',
      lastName: 'User',
      email: 'admin@khomphy.com',
      password: 'Admin123!',
      isEmailConfirmed: true,
      role: 'admin',
      isHost: false,
      verificationStatus: 'verified',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Check if admin already exists
    const existingAdmin = await User.findOne({
      $or: [{ email: adminData.email }, { role: 'admin' }],
    });

    if (existingAdmin) {
      console.log('⚠️  Admin account already exists!');
      console.log(`Email: ${existingAdmin.email}`);
      console.log(`Name: ${existingAdmin.firstName} ${existingAdmin.lastName}`);
      console.log(`Role: ${existingAdmin.role}`);

      // Ask if user wants to update the existing admin
      const readline = require('readline');
      const rl = readline.createInterface({
        input: process.stdin,
        output: process.stdout,
      });

      const answer = await new Promise((resolve) => {
        rl.question(
          'Do you want to reset the admin password? (y/n): ',
          resolve
        );
      });

      rl.close();

      if (answer.toLowerCase() === 'y') {
        // Update existing admin password
        existingAdmin.password = await bcrypt.hash(adminData.password, 12);
        existingAdmin.isEmailConfirmed = true;
        existingAdmin.role = 'admin';
        existingAdmin.updatedAt = new Date();

        await existingAdmin.save();

        console.log('✅ Admin password updated successfully!');
        console.log('\n📋 Admin Login Credentials:');
        console.log(`Email: ${existingAdmin.email}`);
        console.log(`Password: ${adminData.password}`);
      } else {
        console.log('❌ Admin creation cancelled');
      }

      process.exit(0);
    }

    // Create new admin user
    const admin = new User(adminData);
    await admin.save();

    console.log('✅ Admin account created successfully!');
    console.log('\n📋 Admin Login Credentials:');
    console.log(`Email: ${adminData.email}`);
    console.log(`Password: ${adminData.password}`);
    console.log(`Name: ${adminData.firstName} ${adminData.lastName}`);
    console.log(`Role: ${adminData.role}`);

    console.log('\n🔗 You can now login at: http://localhost:3000/login');
    console.log('\n📋 Admin Features Available:');
    console.log('- Host application review');
    console.log('- User management');
    console.log('- Document verification');
    console.log('- Platform analytics');
    console.log('- Bulk actions');

    console.log('\n⚠️  SECURITY REMINDER:');
    console.log('Please change the default password after first login!');
  } catch (error) {
    console.error('❌ Error creating admin account:', error);

    if (error.code === 11000) {
      console.log('\n💡 This error usually means the email already exists.');
      console.log(
        'Try using a different email or delete the existing user first.'
      );
    }

    process.exit(1);
  } finally {
    mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
  }
}

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n👋 Process interrupted. Exiting...');
  mongoose.connection.close();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n👋 Process terminated. Exiting...');
  mongoose.connection.close();
  process.exit(0);
});

// Run the script
console.log('🚀 Creating admin account...\n');
createAdmin();
