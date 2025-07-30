const mongoose = require('mongoose');

const propertySchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: { type: String, required: true },
  host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  location: {
    address: { type: String, required: true },
    city: { type: String, required: true },
    country: { type: String, required: true },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
  },
  price: { type: Number, required: true },
  capacity: {
    guests: { type: Number, required: true },
    bedrooms: { type: Number, required: true },
    bathrooms: { type: Number, required: true },
  },
  amenities: [{ type: String }],
  images: [{ type: String }],
  propertyType: {
    type: String,
    enum: ['apartment', 'house', 'villa', 'studio', 'loft'],
    required: true,
  },
  availability: [
    {
      startDate: { type: Date, required: true },
      endDate: { type: Date, required: true },
    },
  ],
  rules: [{ type: String }],
  rating: { type: Number, default: 0 },
  reviewCount: { type: Number, default: 0 },
  isActive: { type: Boolean, default: true },
  isArchived: { type: Boolean, default: false }, // New field for archive functionality
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }, // Track last update
  archivedAt: { type: Date }, // Track when property was archived
});

// Middleware to update the updatedAt field on save
propertySchema.pre('save', function (next) {
  if (this.isModified() && !this.isNew) {
    this.updatedAt = new Date();
  }
  next();
});

// Instance method to update property information
propertySchema.methods.updateProperty = async function (updateData, userId) {
  // Verify the user is the host of this property
  if (this.host.toString() !== userId.toString()) {
    throw new Error(
      'Unauthorized: Only the property host can update this listing'
    );
  }

  // Fields that can be updated
  const allowedUpdates = [
    'title',
    'description',
    'location',
    'price',
    'capacity',
    'amenities',
    'images',
    'propertyType',
    'availability',
    'rules',
  ];

  // Apply updates only for allowed fields
  Object.keys(updateData).forEach((key) => {
    if (allowedUpdates.includes(key)) {
      if (key === 'location' && typeof updateData[key] === 'object') {
        // Handle nested location updates
        this.location = { ...this.location.toObject(), ...updateData[key] };
      } else if (key === 'capacity' && typeof updateData[key] === 'object') {
        // Handle nested capacity updates
        this.capacity = { ...this.capacity.toObject(), ...updateData[key] };
      } else {
        this[key] = updateData[key];
      }
    }
  });

  return await this.save();
};

// Instance method to update only images/photos
propertySchema.methods.updateImages = async function (newImages, userId) {
  // Verify the user is the host of this property
  if (this.host.toString() !== userId.toString()) {
    throw new Error('Unauthorized: Only the property host can update images');
  }

  this.images = newImages;
  return await this.save();
};

// Instance method to add images to existing ones
propertySchema.methods.addImages = async function (additionalImages, userId) {
  // Verify the user is the host of this property
  if (this.host.toString() !== userId.toString()) {
    throw new Error('Unauthorized: Only the property host can add images');
  }

  this.images = [...this.images, ...additionalImages];
  return await this.save();
};

// Instance method to remove specific images
propertySchema.methods.removeImages = async function (imageUrls, userId) {
  // Verify the user is the host of this property
  if (this.host.toString() !== userId.toString()) {
    throw new Error('Unauthorized: Only the property host can remove images');
  }

  this.images = this.images.filter((img) => !imageUrls.includes(img));
  return await this.save();
};

// Instance method to archive property (soft delete)
propertySchema.methods.archiveProperty = async function (userId) {
  // Verify the user is the host of this property
  if (this.host.toString() !== userId.toString()) {
    throw new Error(
      'Unauthorized: Only the property host can archive this listing'
    );
  }

  this.isArchived = true;
  this.isActive = false;
  this.archivedAt = new Date();
  return await this.save();
};

// Instance method to restore archived property
propertySchema.methods.restoreProperty = async function (userId) {
  // Verify the user is the host of this property
  if (this.host.toString() !== userId.toString()) {
    throw new Error(
      'Unauthorized: Only the property host can restore this listing'
    );
  }

  this.isArchived = false;
  this.isActive = true;
  this.archivedAt = undefined;
  return await this.save();
};

// Instance method to permanently delete property (hard delete)
propertySchema.methods.deleteProperty = async function (userId) {
  // Verify the user is the host of this property
  if (this.host.toString() !== userId.toString()) {
    throw new Error(
      'Unauthorized: Only the property host can delete this listing'
    );
  }

  return await this.deleteOne();
};

// Static method to find active properties (not archived)
propertySchema.statics.findActive = function () {
  return this.find({ isActive: true, isArchived: false });
};

// Static method to find archived properties
propertySchema.statics.findArchived = function () {
  return this.find({ isArchived: true });
};

// Static method to find properties by host
propertySchema.statics.findByHost = function (hostId, includeArchived = false) {
  const query = { host: hostId };
  if (!includeArchived) {
    query.isArchived = false;
  }
  return this.find(query);
};

// Index for better query performance
propertySchema.index({ host: 1, isActive: 1, isArchived: 1 });
propertySchema.index({ location: '2dsphere' }); // For geospatial queries
propertySchema.index({ createdAt: -1 });

module.exports = mongoose.model('Property', propertySchema);
