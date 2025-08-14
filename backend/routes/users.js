const express = require('express');
const User = require('../models/User');
const { auth } = require('../middleware/auth');
const { sendEmail } = require('../utils/emailService');
const router = express.Router();
const {
  documentUpload,
  extractDocumentInfo,
  deleteFromCloudinary,
} = require('../config/cloudinary');
const crypto = require('crypto');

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

// Utility function to encrypt sensitive data
const encryptSensitiveData = (data) => {
  const algorithm = 'aes-256-cbc';
  const key = Buffer.from(
    process.env.ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex'),
    'hex'
  ).slice(0, 32);
  const iv = crypto.randomBytes(16);

  const cipher = crypto.createCipherGCM('aes-256-gcm', key);
  cipher.setAAD(Buffer.from('sensitive-data'));

  let encrypted = cipher.update(JSON.stringify(data), 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag();

  return {
    encryptedData: encrypted,
    iv: iv.toString('hex'),
    authTag: authTag.toString('hex'),
  };
};

// Document upload endpoint for host verification
router.post(
  '/upload-documents',
  auth,
  documentUpload.array('documents', 10),
  async (req, res) => {
    try {
      const user = await User.findById(req.user._id);
      if (!user) {
        return res.status(404).json({ message: 'User not found' });
      }

      if (!req.files || req.files.length === 0) {
        return res.status(400).json({ message: 'No files uploaded' });
      }

      const uploadedDocuments = [];

      for (const file of req.files) {
        const documentInfo = extractDocumentInfo(file);

        // Determine document type based on filename or metadata
        const documentType = req.body.documentTypes
          ? JSON.parse(req.body.documentTypes)[req.files.indexOf(file)]
          : 'government_id'; // default type

        const documentData = {
          type: documentType,
          documentName: documentInfo.originalName,
          cloudinaryUrl: documentInfo.url,
          cloudinaryPublicId: documentInfo.publicId,
          fileFormat: documentInfo.format,
        };

        // Add to user's verification documents
        user.verificationDocuments.push(documentData);
        uploadedDocuments.push(documentData);
      }

      await user.save();

      res.json({
        message: `${uploadedDocuments.length} document(s) uploaded successfully`,
        documents: uploadedDocuments.map((doc) => ({
          type: doc.type,
          documentName: doc.documentName,
          uploadDate: doc.uploadDate,
          verificationStatus: doc.verificationStatus,
        })),
      });
    } catch (error) {
      console.error('Document upload error:', error);

      // Clean up uploaded files if database save fails
      if (req.files) {
        for (const file of req.files) {
          try {
            await deleteFromCloudinary(file.filename);
          } catch (deleteError) {
            console.error('Error cleaning up file:', deleteError);
          }
        }
      }

      res.status(500).json({
        message: 'Document upload failed',
        error: error.message,
      });
    }
  }
);

// Delete uploaded document
router.delete('/documents/:documentId', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const documentIndex = user.verificationDocuments.findIndex(
      (doc) => doc._id.toString() === req.params.documentId
    );

    if (documentIndex === -1) {
      return res.status(404).json({ message: 'Document not found' });
    }

    const document = user.verificationDocuments[documentIndex];

    // Delete from Cloudinary
    await deleteFromCloudinary(document.cloudinaryPublicId);

    // Remove from user's documents
    user.verificationDocuments.splice(documentIndex, 1);
    await user.save();

    res.json({ message: 'Document deleted successfully' });
  } catch (error) {
    console.error('Document deletion error:', error);
    res.status(500).json({
      message: 'Failed to delete document',
      error: error.message,
    });
  }
});

// Enhanced become-host endpoint (POST for full application)
router.post('/become-host', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.isHost) {
      return res.status(400).json({ message: 'User is already a host' });
    }

    if (!user.canBecomeHost()) {
      return res.status(400).json({
        message: 'Email confirmation required or application already pending',
      });
    }

    // Extract and validate host application data
    const {
      phoneNumber,
      about,
      bankDetails,
      address,
      emergencyContact,
      hostProfile,
      taxInfo,
      agreementAccepted,
    } = req.body;

    // Validate required fields
    const requiredFields = {
      phoneNumber: phoneNumber,
      about: about,
      'address.street': address?.street,
      'address.city': address?.city,
      'address.state': address?.state,
      'address.country': address?.country,
      'emergencyContact.name': emergencyContact?.name,
      'emergencyContact.phone': emergencyContact?.phone,
      'emergencyContact.relationship': emergencyContact?.relationship,
    };

    const missingFields = Object.entries(requiredFields)
      .filter(([key, value]) => !value)
      .map(([key]) => key);

    if (missingFields.length > 0) {
      return res.status(400).json({
        message: `Missing required fields: ${missingFields.join(', ')}`,
        missingFields,
      });
    }

    if (!agreementAccepted) {
      return res.status(400).json({
        message: 'Host agreement must be accepted',
      });
    }

    // Update user with host application data
    user.phoneNumber = phoneNumber;
    user.about = about;
    user.address = { ...user.address, ...address };
    user.emergencyContact = emergencyContact;

    if (hostProfile) {
      user.hostProfile = { ...user.hostProfile, ...hostProfile };
    }

    if (taxInfo) {
      user.taxInfo = { ...user.taxInfo, ...taxInfo };
    }

    // Handle bank details with encryption
    if (bankDetails) {
      try {
        // Encrypt sensitive bank information
        const encryptedBankData = encryptSensitiveData(bankDetails);

        user.bankDetails = {
          accountHolderName: bankDetails.accountHolderName,
          bankName: bankDetails.bankName,
          accountType: bankDetails.accountType || 'checking',
          encryptedDetails: JSON.stringify(encryptedBankData), // Store as JSON string
          isVerified: false,
        };
      } catch (encryptionError) {
        console.error('Bank details encryption error:', encryptionError);
        // Fall back to storing non-sensitive fields only
        user.bankDetails = {
          accountHolderName: bankDetails.accountHolderName,
          bankName: bankDetails.bankName,
          accountType: bankDetails.accountType || 'checking',
          isVerified: false,
        };
      }
    }

    // Update application steps
    await user.updateApplicationStep('personalInfo');
    if (bankDetails) await user.updateApplicationStep('bankDetails');
    await user.updateApplicationStep('emergencyContact');
    if (user.verificationDocuments.length > 0) {
      await user.updateApplicationStep('documentVerification');
    }
    await user.updateApplicationStep('agreementSigned', {
      ipAddress: req.ip || req.connection.remoteAddress,
      userAgent: req.get('User-Agent'),
    });

    // Submit host application
    await user.submitHostApplication();

    // Log the application for admin review
    console.log('✅ New host application submitted:', {
      userId: user._id,
      email: user.email,
      name: `${user.firstName} ${user.lastName}`,
      phoneNumber,
      city: address?.city,
      documentsSubmitted: user.verificationDocuments.length,
      applicationProgress: user.applicationProgress,
      timestamp: new Date().toISOString(),
    });

    res.json({
      message:
        'Host application submitted successfully! We will review your application and get back to you within 2-3 business days.',
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        isHost: user.isHost,
        role: user.role,
        hostApplicationStatus: user.hostApplicationStatus,
        applicationProgress: user.applicationProgress,
      },
    });
  } catch (error) {
    console.error('❌ Error processing host application:', error);
    res.status(500).json({
      message: 'Server error processing host application',
      error: error.message,
    });
  }
});

// Simple become-host endpoint (PUT for basic status update)
router.put('/become-host', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.isHost) {
      return res.status(400).json({ message: 'User is already a host' });
    }

    // Simple host status update (for backward compatibility)
    user.isHost = true;
    user.role = 'host';
    user.hostApplicationStatus = 'approved'; // Auto-approve for simple flow
    user.hostApprovedDate = new Date();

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
        hostApplicationStatus: user.hostApplicationStatus,
      },
    });
  } catch (error) {
    console.error('❌ Error updating host status:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message,
    });
  }
});

// Get host application status
router.get('/host-application-status', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select(
      'hostApplicationStatus applicationSteps verificationDocuments hostApplicationDate applicationProgress'
    );

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      hostApplicationStatus: user.hostApplicationStatus,
      applicationDate: user.hostApplicationDate,
      applicationProgress: user.applicationProgress,
      applicationSteps: user.applicationSteps,
      documentsUploaded: user.verificationDocuments.length,
      documents: user.verificationDocuments.map((doc) => ({
        id: doc._id,
        type: doc.type,
        documentName: doc.documentName,
        uploadDate: doc.uploadDate,
        verificationStatus: doc.verificationStatus,
        rejectionReason: doc.rejectionReason,
      })),
    });
  } catch (error) {
    console.error('❌ Error fetching application status:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message,
    });
  }
});

// Update application step
router.patch('/host-application/step/:stepName', auth, async (req, res) => {
  try {
    const { stepName } = req.params;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const validSteps = [
      'personalInfo',
      'bankDetails',
      'emergencyContact',
      'documentVerification',
      'agreementSigned',
    ];

    if (!validSteps.includes(stepName)) {
      return res.status(400).json({ message: 'Invalid step name' });
    }

    await user.updateApplicationStep(stepName, req.body);

    res.json({
      message: `Step ${stepName} updated successfully`,
      applicationProgress: user.applicationProgress,
      applicationSteps: user.applicationSteps,
    });
  } catch (error) {
    console.error('❌ Error updating application step:', error);
    res.status(500).json({
      message: 'Server error',
      error: error.message,
    });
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

    // Extract host application data from request body
    const {
      phoneNumber,
      about,
      bankDetails,
      documents,
      address,
      emergencyContact,
    } = req.body;

    // Update user with host information
    user.isHost = true;
    user.role = 'host';

    // Update additional host-specific fields if they exist in your User model
    if (phoneNumber) user.phoneNumber = phoneNumber;
    if (about) user.about = about;
    if (address) user.address = address;
    if (emergencyContact) user.emergencyContact = emergencyContact;

    // In a real app, you would:
    // 1. Save bankDetails securely (encrypted)
    // 2. Process document uploads
    // 3. Send for verification
    // 4. Set user status to 'pending_verification'

    // For now, we'll just save the basic host status
    await user.save();

    // Log the application for admin review
    console.log('New host application received:', {
      userId: user._id,
      email: user.email,
      name: `${user.firstName} ${user.lastName}`,
      phoneNumber,
      documentsCount: documents?.length || 0,
      timestamp: new Date().toISOString(),
    });

    res.json({
      message: 'Host application submitted successfully',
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
    console.error('Error processing host application:', error);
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
