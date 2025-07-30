const express = require('express');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { sendEmail } = require('../utils/emailService');
const router = express.Router();

// Get user profile
router.get('/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update user profile (enhanced with email support)
router.put('/profile', auth, async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      phone,
      avatar,
      email,
      bio,
      dateOfBirth,
      address,
    } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Handle email update separately as it requires re-confirmation
    if (email && email !== user.email) {
      // Check if email is already taken by another user
      const existingUser = await User.findOne({
        email: email.toLowerCase(),
        _id: { $ne: user._id },
      });

      if (existingUser) {
        return res.status(400).json({ message: 'Email is already in use' });
      }

      // Update email using the model method (requires re-confirmation)
      await user.updateEmail(email);

      // Generate new email confirmation token
      const confirmToken = user.createEmailConfirmationToken();
      await user.save();

      // In a real app, you would send confirmation email here
      // Send confirmation email
      const confirmURL = `${req.protocol}://${req.get(
        'host'
      )}/confirm-email?token=${confirmToken}`;

      await sendEmail({
        to: user.email,
        subject: 'Confirm Your Email Address',
        html: `
              <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                <h2>Email Confirmation</h2>
                <p>Hi ${user.firstName},</p>
                <p>Please confirm your email address by clicking the button below:</p>
                <div style="text-align: center; margin: 30px 0;">
                  <a href="${confirmURL}" 
                     style="background-color: #007bff; color: white; padding: 12px 30px; 
                            text-decoration: none; border-radius: 5px; display: inline-block;">
                    Confirm Email Address
                  </a>
                </div>
                <p>This link will expire in 24 hours.</p>
              </div>
            `,
      });

      res.json({ message: 'Confirmation email sent successfully!' });

      return res.json({
        message:
          'Profile updated. Please check your new email for confirmation.',
        emailChanged: true,
        user: {
          id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phone: user.phone,
          avatar: user.avatar,
          bio: user.bio,
          isHost: user.isHost,
          isEmailConfirmed: user.isEmailConfirmed,
        },
      });
    }

    // Update other profile fields
    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (phone) user.phone = phone;
    if (avatar) user.avatar = avatar;
    if (bio !== undefined) user.bio = bio;
    if (dateOfBirth) user.dateOfBirth = new Date(dateOfBirth);

    // Handle address update
    if (address && typeof address === 'object') {
      user.address = { ...user.address.toObject(), ...address };
    }

    await user.save();

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        avatar: user.avatar,
        bio: user.bio,
        dateOfBirth: user.dateOfBirth,
        address: user.address,
        isHost: user.isHost,
        isEmailConfirmed: user.isEmailConfirmed,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get bank details (hosts only)
router.get('/bank-details', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('bankDetails isHost');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.isHost) {
      return res
        .status(403)
        .json({ message: 'Only hosts can access bank details' });
    }

    res.json({
      bankDetails: user.bankDetails,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Add/Update payout bank details (hosts only)
router.put('/bank-details', auth, async (req, res) => {
  try {
    const {
      accountHolderName,
      bankName,
      accountNumber,
      routingNumber,
      swiftCode,
      iban,
      accountType,
    } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.isHost) {
      return res
        .status(403)
        .json({ message: 'Only hosts can update bank details' });
    }

    // Validate required fields
    if (!accountHolderName || !bankName || !accountNumber) {
      return res.status(400).json({
        message:
          'Account holder name, bank name, and account number are required',
      });
    }

    // Use the model method to update bank details
    await user.updateBankDetails({
      accountHolderName,
      bankName,
      accountNumber,
      routingNumber,
      swiftCode,
      iban,
      accountType,
    });

    res.json({
      message: 'Bank details updated successfully. Verification required.',
      bankDetails: {
        accountHolderName: user.bankDetails.accountHolderName,
        bankName: user.bankDetails.bankName,
        accountNumber: user.bankDetails.accountNumber
          ? '**** ' + user.bankDetails.accountNumber.slice(-4)
          : '', // Mask account number
        routingNumber: user.bankDetails.routingNumber,
        swiftCode: user.bankDetails.swiftCode,
        iban: user.bankDetails.iban,
        accountType: user.bankDetails.accountType,
        isVerified: user.bankDetails.isVerified,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete bank details (hosts only)
router.delete('/bank-details', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.isHost) {
      return res
        .status(403)
        .json({ message: 'Only hosts can delete bank details' });
    }

    // Reset bank details to default
    user.bankDetails = {
      accountHolderName: '',
      bankName: '',
      accountNumber: '',
      routingNumber: '',
      swiftCode: '',
      iban: '',
      accountType: 'checking',
      isVerified: false,
    };

    await user.save();

    res.json({
      message: 'Bank details deleted successfully',
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get tax information (hosts only)
router.get('/tax-info', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('taxInfo isHost');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.isHost) {
      return res
        .status(403)
        .json({ message: 'Only hosts can access tax information' });
    }

    res.json({
      taxInfo: {
        businessName: user.taxInfo.businessName,
        w9OnFile: user.taxInfo.w9OnFile,
        // Don't return actual tax ID for security
        hasTaxId: !!user.taxInfo.taxId,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update tax information (hosts only)
router.put('/tax-info', auth, async (req, res) => {
  try {
    const { taxId, businessName, w9OnFile } = req.body;

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!user.isHost) {
      return res
        .status(403)
        .json({ message: 'Only hosts can update tax information' });
    }

    // Update tax information
    if (taxId !== undefined) user.taxInfo.taxId = taxId;
    if (businessName !== undefined) user.taxInfo.businessName = businessName;
    if (w9OnFile !== undefined) user.taxInfo.w9OnFile = w9OnFile;

    await user.save();

    res.json({
      message: 'Tax information updated successfully',
      taxInfo: {
        businessName: user.taxInfo.businessName,
        w9OnFile: user.taxInfo.w9OnFile,
        hasTaxId: !!user.taxInfo.taxId,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Become a host (enhanced)
router.put('/become-host', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.isHost) {
      return res.status(400).json({ message: 'User is already a host' });
    }

    user.isHost = true;
    user.role = 'host'; // Update role as well
    await user.save();

    res.json({
      message: 'Successfully became a host',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        isHost: user.isHost,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Confirm email
router.post('/confirm-email/:token', async (req, res) => {
  try {
    const { token } = req.params;

    const user = await User.findByEmailConfirmationToken(token);
    if (!user) {
      return res
        .status(400)
        .json({ message: 'Invalid or expired confirmation token' });
    }

    user.isEmailConfirmed = true;
    user.emailConfirmationToken = undefined;
    user.emailConfirmationExpires = undefined;

    await user.save();

    res.json({
      message: 'Email confirmed successfully',
      user: {
        id: user._id,
        email: user.email,
        isEmailConfirmed: user.isEmailConfirmed,
      },
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
