const express = require('express');
const Property = require('../models/Property');
const {
  auth,
  isPropertyHost,
  filterSensitiveData,
} = require('../middleware/auth');
const { verifyEmail } = require('../middleware/verifyEmail');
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
router.post('/', auth, verifyEmail('create_listing'), async (req, res) => {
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
router.put(
  '/:id',
  auth,
  verifyEmail('create_listing'),
  isPropertyHost,
  async (req, res) => {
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
  }
);

// Update property images/photos
router.put(
  '/:id/images',
  auth,
  verifyEmail('create_listing'),
  isPropertyHost,
  async (req, res) => {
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
  }
);

// Archive property (soft delete)
router.put(
  '/:id/archive',
  auth,
  verifyEmail('create_listing'),
  isPropertyHost,
  async (req, res) => {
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
  }
);

// Restore archived property
router.put(
  '/:id/restore',
  auth,
  verifyEmail('create_listing'),
  isPropertyHost,
  async (req, res) => {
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
  }
);

// Delete property permanently (hard delete)
router.delete(
  '/:id',
  auth,
  verifyEmail('create_listing'),
  isPropertyHost,
  async (req, res) => {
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
  }
);

// Get archived properties for host
router.get(
  '/host/archived',
  verifyEmail('create_listing'),
  auth,
  async (req, res) => {
    try {
      const archivedProperties = await Property.findArchived()
        .where('host')
        .equals(req.user._id)
        .populate('host', 'firstName lastName avatar');

      res.json(archivedProperties);
    } catch (error) {
      res.status(500).json({ message: 'Server error', error: error.message });
    }
  }
);

// Advanced property search with filters
router.get('/search', async (req, res) => {
  try {
    const {
      location,
      checkIn,
      checkOut,
      guests,
      minPrice,
      maxPrice,
      propertyType,
      amenities,
      sortBy = 'relevance',
      page = 1,
      limit = 12,
    } = req.query;

    // Build search query
    const query = {
      isActive: true,
      isArchived: false,
    };

    // Location filter (city, state, or country)
    if (location) {
      query.$or = [
        { 'location.city': { $regex: location, $options: 'i' } },
        { 'location.state': { $regex: location, $options: 'i' } },
        { 'location.country': { $regex: location, $options: 'i' } },
        { 'location.address': { $regex: location, $options: 'i' } },
      ];
    }

    // Guest capacity filter
    if (guests) {
      query['capacity.guests'] = { $gte: parseInt(guests) };
    }

    // Price range filter
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseFloat(minPrice);
      if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }

    // Property type filter
    if (propertyType) {
      query.propertyType = propertyType;
    }

    // Amenities filter
    if (amenities) {
      const amenitiesArray =
        typeof amenities === 'string' ? amenities.split(',') : amenities;
      query.amenities = { $all: amenitiesArray };
    }

    // Date availability filter (if dates provided)
    if (checkIn && checkOut) {
      const checkInDate = new Date(checkIn);
      const checkOutDate = new Date(checkOut);

      // Find properties that don't have conflicting bookings
      // This is a simplified version - in production you'd want more sophisticated availability checking
      const conflictingBookings = await require('../models/Booking')
        .find({
          $or: [
            {
              checkIn: { $lte: checkOutDate },
              checkOut: { $gte: checkInDate },
            },
          ],
          status: { $in: ['confirmed', 'checked_in'] },
        })
        .distinct('property');

      if (conflictingBookings.length > 0) {
        query._id = { $nin: conflictingBookings };
      }
    }

    // Build sort options
    let sortOptions = {};
    switch (sortBy) {
      case 'price_low':
        sortOptions = { price: 1 };
        break;
      case 'price_high':
        sortOptions = { price: -1 };
        break;
      case 'rating':
        sortOptions = { averageRating: -1, reviewCount: -1 };
        break;
      case 'newest':
        sortOptions = { createdAt: -1 };
        break;
      case 'relevance':
      default:
        // For relevance, we could implement a scoring system
        // For now, we'll sort by a combination of rating and recency
        sortOptions = { averageRating: -1, createdAt: -1 };
        break;
    }

    // Calculate pagination
    const skip = (page - 1) * limit;
    const limitNum = parseInt(limit);

    // Execute search query
    const [properties, total] = await Promise.all([
      Property.find(query)
        .populate('host', 'firstName lastName avatar')
        .sort(sortOptions)
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Property.countDocuments(query),
    ]);

    // Calculate additional metadata for each property
    const enhancedProperties = properties.map((property) => ({
      ...property,
      // Add computed fields if needed
      distanceFromSearch: location
        ? calculateDistance(property.location, location)
        : null,
      availabilityStatus: checkIn && checkOut ? 'available' : 'unknown',
    }));

    res.json({
      properties: enhancedProperties,
      total,
      totalPages: Math.ceil(total / limitNum),
      currentPage: parseInt(page),
      hasMore: skip + properties.length < total,
      filters: {
        location,
        checkIn,
        checkOut,
        guests,
        minPrice,
        maxPrice,
        propertyType,
        amenities,
        sortBy,
      },
    });
  } catch (error) {
    console.error('Search error:', error);
    res.status(500).json({
      message: 'Search failed',
      error: error.message,
    });
  }
});

// Helper function to calculate distance (simplified)
function calculateDistance(propertyLocation, searchLocation) {
  // This is a placeholder - in production you'd use proper geospatial calculations
  // or a service like Google Maps Distance Matrix API
  return 0;
}

// Get property suggestions for autocomplete
router.get('/suggestions', async (req, res) => {
  try {
    const { q } = req.query;

    if (!q || q.length < 2) {
      return res.json({ suggestions: [] });
    }

    // Get city suggestions
    const citySuggestions = await Property.aggregate([
      {
        $match: {
          isActive: true,
          isArchived: false,
          'location.city': { $regex: q, $options: 'i' },
        },
      },
      {
        $group: {
          _id: {
            city: '$location.city',
            state: '$location.state',
            country: '$location.country',
          },
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          suggestion: {
            $concat: ['$_id.city', ', ', '$_id.state', ', ', '$_id.country'],
          },
          type: 'city',
          count: 1,
        },
      },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]);

    res.json({
      suggestions: citySuggestions.map((item) => ({
        text: item.suggestion,
        type: item.type,
        count: item.count,
      })),
    });
  } catch (error) {
    console.error('Suggestions error:', error);
    res.status(500).json({
      message: 'Failed to get suggestions',
      error: error.message,
    });
  }
});

// Get popular destinations
router.get('/popular-destinations', async (req, res) => {
  try {
    const { limit = 6 } = req.query;

    const popularDestinations = await Property.aggregate([
      {
        $match: {
          isActive: true,
          isArchived: false,
        },
      },
      {
        $group: {
          _id: {
            city: '$location.city',
            state: '$location.state',
            country: '$location.country',
          },
          count: { $sum: 1 },
          averagePrice: { $avg: '$price' },
          sampleImage: { $first: { $arrayElemAt: ['$images', 0] } },
        },
      },
      {
        $project: {
          destination: {
            $concat: ['$_id.city', ', ', '$_id.state'],
          },
          country: '$_id.country',
          propertyCount: '$count',
          averagePrice: { $round: ['$averagePrice', 0] },
          image: '$sampleImage',
        },
      },
      { $sort: { propertyCount: -1 } },
      { $limit: parseInt(limit) },
    ]);

    res.json({
      destinations: popularDestinations,
    });
  } catch (error) {
    console.error('Popular destinations error:', error);
    res.status(500).json({
      message: 'Failed to get popular destinations',
      error: error.message,
    });
  }
});

// Get property filters/facets for search refinement
router.get('/filters', async (req, res) => {
  try {
    const { location } = req.query;

    // Build base query for active properties
    const baseQuery = {
      isActive: true,
      isArchived: false,
    };

    // Add location filter if provided
    if (location) {
      baseQuery.$or = [
        { 'location.city': { $regex: location, $options: 'i' } },
        { 'location.state': { $regex: location, $options: 'i' } },
        { 'location.country': { $regex: location, $options: 'i' } },
      ];
    }

    // Get aggregated filter data
    const [priceRange, propertyTypes, amenities] = await Promise.all([
      // Price range
      Property.aggregate([
        { $match: baseQuery },
        {
          $group: {
            _id: null,
            minPrice: { $min: '$price' },
            maxPrice: { $max: '$price' },
            avgPrice: { $avg: '$price' },
          },
        },
      ]),

      // Property types
      Property.aggregate([
        { $match: baseQuery },
        {
          $group: {
            _id: '$propertyType',
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
      ]),

      // Popular amenities
      Property.aggregate([
        { $match: baseQuery },
        { $unwind: '$amenities' },
        {
          $group: {
            _id: '$amenities',
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 20 },
      ]),
    ]);

    res.json({
      priceRange: priceRange[0] || {
        minPrice: 0,
        maxPrice: 1000,
        avgPrice: 150,
      },
      propertyTypes: propertyTypes.map((type) => ({
        type: type._id,
        count: type.count,
        label: type._id.charAt(0).toUpperCase() + type._id.slice(1),
      })),
      amenities: amenities.map((amenity) => ({
        amenity: amenity._id,
        count: amenity.count,
      })),
    });
  } catch (error) {
    console.error('Filters error:', error);
    res.status(500).json({
      message: 'Failed to get filters',
      error: error.message,
    });
  }
});

module.exports = router;
