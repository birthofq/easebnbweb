const express = require('express');
const Property = require('../models/Property');
const {
  auth,
  isPropertyHost,
  filterSensitiveData,
} = require('../middleware/auth');
const router = express.Router();

// Get all properties (with filtering and pagination)
router.get('/', async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      city,
      minPrice,
      maxPrice,
      guests,
      propertyType,
      includeArchived = false, // New parameter to include archived properties
    } = req.query;

    const filter = { isActive: true };

    // Only show archived properties if explicitly requested
    if (includeArchived === 'true') {
      delete filter.isActive;
    } else {
      filter.isArchived = false; // Exclude archived properties by default
    }

    if (city) filter['location.city'] = new RegExp(city, 'i');
    if (minPrice) filter.price = { ...filter.price, $gte: Number(minPrice) };
    if (maxPrice) filter.price = { ...filter.price, $lte: Number(maxPrice) };
    if (guests) filter['capacity.guests'] = { $gte: Number(guests) };
    if (propertyType) filter.propertyType = propertyType;

    const properties = await Property.find(filter)
      .populate('host', 'firstName lastName avatar')
      .limit(limit * 1)
      .skip((page - 1) * limit)
      .sort({ createdAt: -1 });

    const total = await Property.countDocuments(filter);

    res.json({
      properties,
      currentPage: page,
      totalPages: Math.ceil(total / limit),
      totalProperties: total,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get single property
// router.get('/:id', auth, filterSensitiveData, async (req, res) => {
router.get('/:id', async (req, res) => {
  try {
    const property = await Property.findById(req.params.id).populate(
      'host',
      'firstName lastName avatar'
    );
    if (!property) {
      return res.status(404).json({ message: 'Property not found' });
    }
    res.json(property);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get properties by host (including archived ones optionally)
router.get('/host/my-properties', auth, async (req, res) => {
  try {
    const { includeArchived = false } = req.query;
    const properties = await Property.findByHost(
      req.user._id,
      includeArchived === 'true'
    ).populate('host', 'firstName lastName avatar');

    res.json(properties);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Create property (host only)
router.post('/', auth, async (req, res) => {
  try {
    const property = new Property({
      ...req.body,
      host: req.user._id,
    });
    await property.save();
    await property.populate('host', 'firstName lastName avatar');
    res.status(201).json(property);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update property information (enhanced)
router.put('/:id', auth, isPropertyHost, async (req, res) => {
  try {
    // Property is already available from isPropertyHost middleware
    const property = req.property;

    // Apply updates using Object.assign (simpler since auth is handled by middleware)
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
    Object.keys(req.body).forEach((key) => {
      if (allowedUpdates.includes(key)) {
        if (key === 'location' && typeof req.body[key] === 'object') {
          property.location = {
            ...property.location.toObject(),
            ...req.body[key],
          };
        } else if (key === 'capacity' && typeof req.body[key] === 'object') {
          property.capacity = {
            ...property.capacity.toObject(),
            ...req.body[key],
          };
        } else {
          property[key] = req.body[key];
        }
      }
    });

    await property.save();
    await property.populate('host', 'firstName lastName avatar');

    res.json({
      message: 'Property updated successfully',
      property: property,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update property images/photos
router.put('/:id/images', auth, isPropertyHost, async (req, res) => {
  try {
    const { images, action = 'replace' } = req.body;

    if (!images || !Array.isArray(images)) {
      return res.status(400).json({ message: 'Images array is required' });
    }

    const property = req.property; // Available from isPropertyHost middleware

    switch (action) {
      case 'add':
        property.images = [...property.images, ...images];
        break;
      case 'remove':
        property.images = property.images.filter(
          (img) => !images.includes(img)
        );
        break;
      case 'replace':
      default:
        property.images = images;
        break;
    }

    await property.save();
    await property.populate('host', 'firstName lastName avatar');

    res.json({
      message: 'Property images updated successfully',
      property: property,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Archive property (soft delete)
router.put('/:id/archive', auth, isPropertyHost, async (req, res) => {
  try {
    const property = req.property; // Available from isPropertyHost middleware

    property.isArchived = true;
    property.isActive = false;
    property.archivedAt = new Date();

    await property.save();

    res.json({
      message: 'Property archived successfully',
      property: property,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Restore archived property
router.put('/:id/restore', auth, isPropertyHost, async (req, res) => {
  try {
    const property = req.property; // Available from isPropertyHost middleware

    if (!property.isArchived) {
      return res.status(400).json({ message: 'Property is not archived' });
    }

    property.isArchived = false;
    property.isActive = true;
    property.archivedAt = undefined;

    await property.save();
    await property.populate('host', 'firstName lastName avatar');

    res.json({
      message: 'Property restored successfully',
      property: property,
    });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete property permanently (hard delete)
router.delete('/:id', auth, isPropertyHost, async (req, res) => {
  try {
    const { permanent = false } = req.query;
    const property = req.property; // Available from isPropertyHost middleware

    if (permanent === 'true') {
      // Permanent deletion
      await property.deleteOne();
      res.json({ message: 'Property permanently deleted successfully' });
    } else {
      // Archive by default (soft delete)
      property.isArchived = true;
      property.isActive = false;
      property.archivedAt = new Date();
      await property.save();
      res.json({ message: 'Property archived successfully' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Get archived properties for host
router.get('/host/archived', auth, async (req, res) => {
  try {
    const archivedProperties = await Property.findArchived()
      .where('host')
      .equals(req.user._id)
      .populate('host', 'firstName lastName avatar');

    res.json(archivedProperties);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
