const mongoose = require('mongoose');
const Booking = require('../models/Booking');
const User = require('../models/User');
const Property = require('../models/Property');

async function checkBooking(bookingId) {
  try {
    require('dotenv').config();
    
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('📡 Connected to database');

    const booking = await Booking.findById(bookingId)
      .populate('guest', 'firstName lastName email')
      .populate('property', 'title host')
      .exec();

    if (!booking) {
      console.log('❌ Booking not found');
      return;
    }

    console.log('📋 Booking Details:');
    console.log({
      _id: booking._id,
      status: booking.status,
      hostApprovalStatus: booking.hostApprovalStatus,
      paymentStatus: booking.paymentStatus,
      guest: booking.guest?.email,
      property: booking.property?.title,
      checkIn: booking.checkIn,
      checkOut: booking.checkOut,
      totalPrice: booking.totalPrice,
      createdAt: booking.createdAt,
      updatedAt: booking.updatedAt
    });

    console.log('\n🔍 Payment Eligibility Check:');
    console.log('- Host approval:', booking.hostApprovalStatus === 'approved' ? '✅' : '❌');
    console.log('- Payment pending:', booking.paymentStatus === 'pending' ? '✅' : '❌');
    console.log('- Overall eligibility:', 
      booking.hostApprovalStatus === 'approved' && booking.paymentStatus === 'pending' ? '✅ ELIGIBLE' : '❌ NOT ELIGIBLE'
    );

  } catch (error) {
    console.error('💥 Error:', error);
  } finally {
    await mongoose.disconnect();
  }
}

const bookingId = process.argv[2];
if (!bookingId) {
  console.log('Usage: node checkBooking.js <bookingId>');
  process.exit(1);
}

checkBooking(bookingId);