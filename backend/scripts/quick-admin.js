// backend/scripts/quick-admin.js
// Quick script to create a default admin account for testing

const mongoose = require('mongoose');
const User = require('../models/User');
require('dotenv').config();

async function quickCreateAdmin() {
  try {
    console.log('⚡ Quick Admin Creator - Creating default admin account...\n');

    // Connect to MongoDB
    await mongoose.connect(
      process.env.MONGODB_URI || 'mongodb://localhost:27017/airbnb_clone'
    );
    console.log('✅ Connected to MongoDB');

    // Default admin credentials (change these if needed)
    const defaultAdmin = {
      firstName: 'Super',
      lastName: 'Admin',
      email: 'admin@khomphy.com',
      password: 'Admin123!', // Change this in production!
      isEmailConfirmed: true,
      role: 'admin',
      isHost: false,
      verificationStatus: 'verified',
    };

    // Check if any admin exists
    const existingAdmin = await User.findOne({ role: 'admin' });

    if (existingAdmin) {
      console.log('⚠️  Admin account already exists!');
      console.log(
        `Existing admin: ${existingAdmin.firstName} ${existingAdmin.lastName}`
      );
      console.log(`Email: ${existingAdmin.email}`);
      console.log(
        `\n💡 Use the interactive script if you want to create another admin.`
      );
      process.exit(0);
    }

    // Check if email is already taken
    const existingUser = await User.findOne({ email: defaultAdmin.email });

    if (existingUser) {
      console.log('❌ Email already exists but user is not an admin.');
      console.log('Either delete the existing user or use a different email.');
      process.exit(1);
    }

    // Create admin
    const admin = new User(defaultAdmin);
    await admin.save();

    console.log('🎉 Default admin account created successfully!\n');

    console.log('╔══════════════════════════════════════╗');
    console.log('║            LOGIN CREDENTIALS         ║');
    console.log('╠══════════════════════════════════════╣');
    console.log(`║ Email:    ${defaultAdmin.email.padEnd(23)} ║`);
    console.log(`║ Password: ${defaultAdmin.password.padEnd(23)} ║`);
    console.log('╚══════════════════════════════════════╝');

    console.log('\n🔗 Login at: http://localhost:3000/login');
    console.log('\n📋 What you can do as admin:');
    console.log('  • Review host applications');
    console.log('  • Approve/reject verification documents');
    console.log('  • Manage users and properties');
    console.log('  • View platform analytics');
    console.log('  • Perform bulk operations');

    console.log(
      '\n⚠️  IMPORTANT: Change the default password after first login!'
    );
  } catch (error) {
    console.error('❌ Error creating admin:', error.message);
    process.exit(1);
  } finally {
    mongoose.connection.close();
  }
}

quickCreateAdmin();
