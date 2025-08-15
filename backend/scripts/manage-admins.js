// backend/scripts/manage-admins.js
// Comprehensive admin management script

const mongoose = require('mongoose');
const readline = require('readline');
const User = require('../models/User');
require('dotenv').config();

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function askQuestion(question) {
  return new Promise((resolve) => {
    rl.question(question, resolve);
  });
}

async function listAdmins() {
  try {
    const admins = await User.find({ role: 'admin' })
      .select('firstName lastName email isEmailConfirmed createdAt')
      .sort({ createdAt: -1 });

    if (admins.length === 0) {
      console.log('📭 No admin accounts found.');
      return;
    }

    console.log('\n👥 Current Admin Accounts:');
    console.log('═'.repeat(80));

    admins.forEach((admin, index) => {
      console.log(`${index + 1}. ${admin.firstName} ${admin.lastName}`);
      console.log(`   Email: ${admin.email}`);
      console.log(`   Verified: ${admin.isEmailConfirmed ? '✅' : '❌'}`);
      console.log(`   Created: ${admin.createdAt.toLocaleDateString()}`);
      console.log('─'.repeat(40));
    });

    console.log(`\nTotal: ${admins.length} admin account(s)`);
  } catch (error) {
    console.error('❌ Error listing admins:', error.message);
  }
}

async function deleteAdmin() {
  try {
    await listAdmins();

    const email = await askQuestion('\n📧 Enter email of admin to delete: ');

    if (!email.trim()) {
      console.log('❌ Email cannot be empty.');
      return;
    }

    const admin = await User.findOne({
      email: email.toLowerCase(),
      role: 'admin',
    });

    if (!admin) {
      console.log('❌ Admin not found with that email.');
      return;
    }

    console.log(`\n⚠️  You are about to delete admin account:`);
    console.log(`Name: ${admin.firstName} ${admin.lastName}`);
    console.log(`Email: ${admin.email}`);

    const confirm = await askQuestion(
      '\n❗ Are you absolutely sure? Type "DELETE" to confirm: '
    );

    if (confirm !== 'DELETE') {
      console.log('❌ Deletion cancelled.');
      return;
    }

    await User.findByIdAndDelete(admin._id);
    console.log('✅ Admin account deleted successfully.');
  } catch (error) {
    console.error('❌ Error deleting admin:', error.message);
  }
}

async function createQuickAdmin() {
  try {
    const defaultAdmin = {
      firstName: 'Test',
      lastName: 'Admin',
      email: 'test@admin.com',
      password: 'TestAdmin123!',
      isEmailConfirmed: true,
      role: 'admin',
      isHost: false,
      verificationStatus: 'verified',
    };

    // Check if email exists
    const existing = await User.findOne({ email: defaultAdmin.email });
    if (existing) {
      console.log('❌ Email already exists. Use a different email.');
      return;
    }

    const admin = new User(defaultAdmin);
    await admin.save();

    console.log('✅ Quick admin created!');
    console.log(`Email: ${defaultAdmin.email}`);
    console.log(`Password: ${defaultAdmin.password}`);
  } catch (error) {
    console.error('❌ Error creating admin:', error.message);
  }
}

async function showStats() {
  try {
    const stats = await User.aggregate([
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 },
        },
      },
    ]);

    const totalUsers = await User.countDocuments();
    const totalHosts = await User.countDocuments({ isHost: true });
    const pendingHosts = await User.countDocuments({
      hostApplicationStatus: 'pending',
    });
    const verifiedUsers = await User.countDocuments({ isEmailConfirmed: true });

    console.log('\n📊 Platform Statistics:');
    console.log('═'.repeat(40));
    console.log(`Total Users: ${totalUsers}`);
    console.log(`Total Hosts: ${totalHosts}`);
    console.log(`Pending Host Applications: ${pendingHosts}`);
    console.log(`Verified Users: ${verifiedUsers}`);

    console.log('\nUser Roles:');
    stats.forEach((stat) => {
      console.log(`  ${stat._id}: ${stat.count}`);
    });
  } catch (error) {
    console.error('❌ Error getting stats:', error.message);
  }
}

async function mainMenu() {
  console.log('\n🔧 Admin Management Tool');
  console.log('═'.repeat(30));
  console.log('1. List all admins');
  console.log('2. Create quick test admin');
  console.log('3. Delete admin account');
  console.log('4. Show platform stats');
  console.log('5. Exit');
  console.log('═'.repeat(30));

  const choice = await askQuestion('Choose an option (1-5): ');

  switch (choice) {
    case '1':
      await listAdmins();
      break;
    case '2':
      await createQuickAdmin();
      break;
    case '3':
      await deleteAdmin();
      break;
    case '4':
      await showStats();
      break;
    case '5':
      console.log('👋 Goodbye!');
      process.exit(0);
      break;
    default:
      console.log('❌ Invalid choice. Please try again.');
  }

  // Show menu again
  await mainMenu();
}

async function init() {
  try {
    console.log('🚀 Connecting to database...');
    await mongoose.connect(
      process.env.MONGODB_URI || 'mongodb://localhost:27017/airbnb_clone'
    );
    console.log('✅ Connected to MongoDB');

    await mainMenu();
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  } finally {
    rl.close();
    mongoose.connection.close();
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Exiting...');
  rl.close();
  mongoose.connection.close();
  process.exit(0);
});

init();
