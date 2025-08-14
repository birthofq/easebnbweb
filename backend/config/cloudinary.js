// backend/config/cloudinary.js
const cloudinary = require('cloudinary').v2;
const { CloudinaryStorage } = require('multer-storage-cloudinary');
const multer = require('multer');

// Configure Cloudinary with your credentials
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// Configure storage for different document types
const createCloudinaryStorage = (
  folder,
  allowedFormats = ['jpg', 'jpeg', 'png', 'pdf']
) => {
  return new CloudinaryStorage({
    cloudinary: cloudinary,
    params: {
      folder: folder,
      allowed_formats: allowedFormats,
      resource_type: 'auto', // Automatically detect file type
      unique_filename: true,
      use_filename: true,
      filename_override: (req, file) => {
        // Create unique filename with timestamp
        const timestamp = Date.now();
        const userId = req.user ? req.user._id : 'unknown';
        return `${userId}_${timestamp}_${file.originalname.split('.')[0]}`;
      },
    },
  });
};

// Storage configurations for different document types
const documentStorage = createCloudinaryStorage('khomphy/documents', [
  'jpg',
  'jpeg',
  'png',
  'pdf',
]);
const avatarStorage = createCloudinaryStorage('khomphy/avatars', [
  'jpg',
  'jpeg',
  'png',
]);
const propertyImageStorage = createCloudinaryStorage('khomphy/properties', [
  'jpg',
  'jpeg',
  'png',
]);

// Multer configurations
const documentUpload = multer({
  storage: documentStorage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    // Check file type
    const allowedTypes = [
      'image/jpeg',
      'image/jpg',
      'image/png',
      'application/pdf',
    ];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, and PDF files are allowed'), false);
    }
  },
});

const avatarUpload = multer({
  storage: avatarStorage,
  limits: {
    fileSize: 2 * 1024 * 1024, // 2MB limit for avatars
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG and PNG files are allowed for avatars'), false);
    }
  },
});

const propertyImageUpload = multer({
  storage: propertyImageStorage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit for property images
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(
        new Error('Only JPG and PNG files are allowed for property images'),
        false
      );
    }
  },
});

// Utility functions
const uploadToCloudinary = async (filePath, options = {}) => {
  try {
    const result = await cloudinary.uploader.upload(filePath, {
      folder: options.folder || 'khomphy/uploads',
      resource_type: 'auto',
      ...options,
    });
    return result;
  } catch (error) {
    console.error('Cloudinary upload error:', error);
    throw new Error('File upload failed');
  }
};

const deleteFromCloudinary = async (publicId) => {
  try {
    const result = await cloudinary.uploader.destroy(publicId);
    return result;
  } catch (error) {
    console.error('Cloudinary delete error:', error);
    throw new Error('File deletion failed');
  }
};

// Get optimized image URLs
const getOptimizedImageUrl = (publicId, options = {}) => {
  return cloudinary.url(publicId, {
    fetch_format: 'auto',
    quality: 'auto',
    ...options,
  });
};

// Generate signed URLs for secure access
const getSignedUrl = (publicId, options = {}) => {
  return cloudinary.url(publicId, {
    sign_url: true,
    type: 'authenticated',
    ...options,
  });
};

// Document verification helper
const extractDocumentInfo = (file) => {
  return {
    originalName: file.originalname,
    filename: file.filename,
    url: file.path,
    publicId: file.filename,
    format: file.format || file.mimetype.split('/')[1],
    size: file.size,
    uploadedAt: new Date(),
  };
};

module.exports = {
  cloudinary,
  documentUpload,
  avatarUpload,
  propertyImageUpload,
  uploadToCloudinary,
  deleteFromCloudinary,
  getOptimizedImageUrl,
  getSignedUrl,
  extractDocumentInfo,
};
