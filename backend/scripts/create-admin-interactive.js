// backend/scripts/create-admin-interactive.js
const mongoose = require('mongoose');
const readline = require('readline');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
require('dotenv').config();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

// Helper function to ask questions
function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
}

// Helper function to ask for password (hidden input)
function askPassword(question) {
  return new Promise((resolve) => {
    const stdin = process.stdin;
    stdin.resume();
    stdin.setEncoding('utf8');
    stdin.setRawMode(true);

    process.stdout.write(question);

    let password = '';

    stdin.on('data', function (char) {
      char = char + '';

      switch (char) {
        case '\n':
        case '\r':
        case '\u0004':
          stdin.setRawMode(false);
          stdin.pause();
          process.stdout.write('\n');
          resolve(password);
          break;
        case '\u0003':
          process.exit();
          break;
        case '\u007f': // Backspace
          if (password.length > 0) {
            password = password.slice(0, -1);
            process.stdout.write('\b \b');
          }
          break;
        default:
          password += char;
          process.stdout.write('*');
          break;
      }
    });
  });
}

// Validate email format
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Validate password strength
function isValidPassword(password) {
  return password.length >= 6;
}

async function createAdminInteractive() {
  try {
    console.log('🚀 Interactive Admin Account Creator\n');
    console.log(
      'This script will help you create an admin account for Khomphy.\n'
    );

    // Connect to MongoDB
    await mongoose.connect(
      process.env.MONGODB_URI || 'mongodb://localhost:27017/airbnb_clone'
    );
    console.log('✅ Connected to MongoDB\n');

    // Get admin details interactively
    let firstName, lastName, email, password;

    // First Name
    do {
      firstName = await askQuestion('👤 Enter admin first name: ');
      if (!firstName.trim()) {
        console.log('❌ First name cannot be empty. Please try again.\n');
      }
    } while (!firstName.trim());

    // Last Name
    do {
      lastName = await askQuestion('👤 Enter admin last name: ');
      if (!lastName.trim()) {
        console.log('❌ Last name cannot be empty. Please try again.\n');
      }
    } while (!lastName.trim());

    // Email
    do {
      email = await askQuestion('📧 Enter admin email: ');
      if (!email.trim()) {
        console.log('❌ Email cannot be empty. Please try again.\n');
      } else if (!isValidEmail(email)) {
        console.log('❌ Invalid email format. Please try again.\n');
      } else {
        // Check if email already exists
        const existingUser = await User.findOne({ email: email.toLowerCase() });
        if (existingUser) {
          console.log(
            '❌ This email is already registered. Please use a different email.\n'
          );
          email = '';
        }
      }
    } while (!email.trim() || !isValidEmail(email));

    // Password
    do {
      password = await askPassword(
        '🔒 Enter admin password (min 6 characters): '
      );
      if (!password.trim()) {
        console.log('❌ Password cannot be empty. Please try again.\n');
      } else if (!isValidPassword(password)) {
        console.log(
          '❌ Password must be at least 6 characters long. Please try again.\n'
        );
      }
    } while (!password.trim() || !isValidPassword(password));

    // Confirm password
    let confirmPassword;
    do {
      confirmPassword = await askPassword('🔒 Confirm admin password: ');
      if (password !== confirmPassword) {
        console.log('❌ Passwords do not match. Please try again.\n');
      }
    } while (password !== confirmPassword);

    console.log('\n📋 Admin Account Summary:');
    console.log(`Name: ${firstName} ${lastName}`);
    console.log(`Email: ${email}`);
    console.log(`Role: admin`);

    const confirm = await askQuestion(
      '\n✅ Create this admin account? (y/n): '
    );

    if (confirm.toLowerCase() !== 'y') {
      console.log('❌ Admin creation cancelled');
      process.exit(0);
    }

    // Create admin account
    const adminData = {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.toLowerCase().trim(),
      password: password,
      isEmailConfirmed: true,
      role: 'admin',
      isHost: false,
      verificationStatus: 'verified',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const admin = new User(adminData);
    await admin.save();

    console.log('\n🎉 Admin account created successfully!\n');
    console.log('📋 Login Credentials:');
    console.log(`Email: ${adminData.email}`);
    console.log(`Password: ${password}`);
    console.log(`Name: ${adminData.firstName} ${adminData.lastName}`);
    console.log(`Role: ${adminData.role}`);

    console.log('\n🔗 Login URL: http://localhost:3000/login');
    console.log('\n📋 Admin Features Available:');
    console.log('- Host application review (/admin/host-applications)');
    console.log('- User management');
    console.log('- Document verification');
    console.log('- Platform analytics');
    console.log('- Bulk actions');

    console.log('\n⚠️  SECURITY REMINDERS:');
    console.log('1. Change the password after first login');
    console.log('2. Use a strong, unique password');
    console.log('3. Enable 2FA if available');
    console.log('4. Keep admin credentials secure');
  } catch (error) {
    console.error('\n❌ Error creating admin account:', error);

    if (error.code === 11000) {
      console.log('\n💡 This error usually means the email already exists.');
      console.log('Please try with a different email address.');
    }

    process.exit(1);
  } finally {
    rl.close();
    mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
    process.exit(0);
  }
}

// Handle process termination
process.on('SIGINT', () => {
  console.log('\n\n👋 Process interrupted. Exiting...');
  rl.close();
  mongoose.connection.close();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\n\n👋 Process terminated. Exiting...');
  rl.close();
  mongoose.connection.close();
  process.exit(0);
});

// Run the script
createAdminInteractive();
