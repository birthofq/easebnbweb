const express = require('express');
const Property = require('../models/Property');
const mongoose = require('mongoose'); // Add this import
const {
  auth,
  isPropertyHost,
  filterSensitiveData,
} = require('../middleware/auth');
const { verifyEmail } = require('../middleware/verifyEmail');
const router = express.Router();

// IMPORTANT: SPECIFIC ROUTES MUST COME BEFORE PARAMETERIZED ROUTES
// Move all specific routes (test, search, suggestions, etc.) BEFORE /:id

// Test endpoint to verify server connectivity - FIRST
router.get('/test', async (req, res) => {
  try {
    console.log('🧪 Test endpoint hit');

    // Test database connection
    const count = await Property.countDocuments();

    res.json({
      message: 'Server is working perfectly! 🚀',
      timestamp: new Date().toISOString(),
      database: 'Connected ✅',
      propertiesCount: count,
      environment: process.env.NODE_ENV || 'development',
      mongoUri: process.env.MONGODB_URI ? 'Configured ✅' : 'Using default ⚠️',
    });
  } catch (error) {
    console.error('❌ Test endpoint error:', error);
    res.status(500).json({
      message: 'Server test failed',
      error: error.message,
      database: 'Connection failed ❌',
    });
  }
});

// Enhanced property search with filters - BEFORE /:id route
router.get('/search', async (req, res) => {
  try {
    console.log('🔍 Search request received:', {
      query: req.query,
      timestamp: new Date().toISOString(),
    });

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

    // Build search query with validation
    const query = {
      isActive: true,
      isArchived: false,
    };

    // Location filter with better error handling and case-insensitive search
    if (location && location.trim()) {
      const locationRegex = new RegExp(
        location.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        'i'
      );
      query.$or = [
        { 'location.city': locationRegex },
        { 'location.state': locationRegex },
        { 'location.country': locationRegex },
        { 'location.address': locationRegex },
      ];
      console.log('📍 Location filter applied:', location.trim());
    }

    // Guest capacity filter with validation
    if (guests && !isNaN(guests) && parseInt(guests) > 0) {
      query['capacity.guests'] = { $gte: parseInt(guests) };
      console.log('👥 Guests filter applied:', parseInt(guests));
    }

    // Price range filter with validation
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice && !isNaN(minPrice) && parseFloat(minPrice) >= 0) {
        query.price.$gte = parseFloat(minPrice);
        console.log('💰 Min price filter applied:', parseFloat(minPrice));
      }
      if (maxPrice && !isNaN(maxPrice) && parseFloat(maxPrice) >= 0) {
        query.price.$lte = parseFloat(maxPrice);
        console.log('💰 Max price filter applied:', parseFloat(maxPrice));
      }
    }

    // Property type filter with validation
    if (propertyType && propertyType.trim()) {
      query.propertyType = propertyType.trim().toLowerCase();
      console.log('🏠 Property type filter applied:', propertyType.trim());
    }

    // Amenities filter with proper array handling
    if (amenities) {
      let amenitiesArray;
      if (typeof amenities === 'string') {
        amenitiesArray = amenities
          .split(',')
          .map((a) => a.trim())
          .filter((a) => a);
      } else if (Array.isArray(amenities)) {
        amenitiesArray = amenities
          .filter((a) => a && a.trim())
          .map((a) => a.trim());
      }

      if (amenitiesArray && amenitiesArray.length > 0) {
        query.amenities = { $in: amenitiesArray };
        console.log('🎯 Amenities filter applied:', amenitiesArray);
      }
    }

    console.log('🔎 Final search query:', JSON.stringify(query, null, 2));

    // Build sort options with validation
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
        // For relevance, prioritize properties with more amenities and higher ratings
        sortOptions = { averageRating: -1, createdAt: -1 };
        break;
    }

    console.log('📊 Sort options:', sortOptions);

    // Pagination with validation
    const limitNum = Math.min(Math.max(parseInt(limit) || 12, 1), 50); // Between 1-50
    const pageNum = Math.max(parseInt(page) || 1, 1); // At least 1
    const skip = (pageNum - 1) * limitNum;

    console.log('📄 Pagination:', { page: pageNum, limit: limitNum, skip });

    // Execute the search query with timeout handling
    console.log('⚡ Executing database query...');

    const startTime = Date.now();

    const [properties, total] = await Promise.all([
      Property.find(query)
        .populate('host', 'firstName lastName avatar')
        .sort(sortOptions)
        .skip(skip)
        .limit(limitNum)
        .lean() // Use lean() for better performance
        .maxTimeMS(10000), // 10 second timeout
      Property.countDocuments(query).maxTimeMS(5000), // 5 second timeout
    ]);

    const queryTime = Date.now() - startTime;
    console.log(`⏱️ Query completed in ${queryTime}ms`);
    console.log(
      `📊 Found ${total} total properties, returning ${properties.length}`
    );

    // Enhance properties with additional data if needed
    const enhancedProperties = properties.map((property) => {
      const enhanced = {
        ...property,
        // Calculate distance if location search was performed
        distance:
          location && property.location
            ? calculateDistance(property.location, location)
            : null,
        // Add availability status (you can enhance this with actual booking checks)
        availabilityStatus: checkIn && checkOut ? 'available' : 'unknown',
      };

      // Ensure required fields are present
      enhanced.location = enhanced.location || {};
      enhanced.capacity = enhanced.capacity || {};
      enhanced.amenities = enhanced.amenities || [];
      enhanced.images = enhanced.images || [];

      return enhanced;
    });

    const response = {
      properties: enhancedProperties,
      total,
      totalPages: Math.ceil(total / limitNum),
      currentPage: pageNum,
      hasMore: skip + properties.length < total,
      queryTime: `${queryTime}ms`,
      filters: {
        location: location || null,
        checkIn: checkIn || null,
        checkOut: checkOut || null,
        guests: guests ? parseInt(guests) : null,
        minPrice: minPrice ? parseFloat(minPrice) : null,
        maxPrice: maxPrice ? parseFloat(maxPrice) : null,
        propertyType: propertyType || null,
        amenities: amenities || null,
        sortBy,
      },
    };

    console.log('✅ Sending successful response:', {
      propertiesCount: response.properties.length,
      total: response.total,
      currentPage: response.currentPage,
      totalPages: response.totalPages,
      queryTime: response.queryTime,
    });

    res.json(response);
  } catch (error) {
    console.error('❌ Search error details:', {
      message: error.message,
      stack: error.stack,
      query: req.query,
      timestamp: new Date().toISOString(),
    });

    // Enhanced error response
    const errorResponse = {
      message: 'Search failed',
      error: error.message,
      timestamp: new Date().toISOString(),
      requestId: req.headers['x-request-id'] || 'unknown',
    };

    // Add stack trace in development
    if (process.env.NODE_ENV === 'development') {
      errorResponse.stack = error.stack;
      errorResponse.query = req.query;
    }

    res.status(500).json(errorResponse);
  }
});

// Get property suggestions for autocomplete - BEFORE /:id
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

// Get popular destinations - BEFORE /:id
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

// Get property filters/facets for search refinement - BEFORE /:id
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

// Seed sample data endpoint - BEFORE /:id
router.post('/seed-sample-data', async (req, res) => {
  try {
    // Only allow in development
    if (process.env.NODE_ENV === 'production') {
      return res.status(403).json({ message: 'Not allowed in production' });
    }

    // Check if data already exists
    const existingCount = await Property.countDocuments();
    if (existingCount > 0) {
      return res.json({
        message: `Database already has ${existingCount} properties. No sample data created.`,
        existing: existingCount,
      });
    }

    const sampleProperties = [
      {
        title: 'Cozy Downtown Apartment',
        description:
          'Beautiful apartment in the heart of the city with modern amenities',
        location: {
          address: '123 Main St',
          city: 'Owerri',
          state: 'Imo',
          country: 'Nigeria',
          zipCode: '460001',
        },
        price: 75,
        capacity: {
          guests: 4,
          bedrooms: 2,
          bathrooms: 1,
        },
        propertyType: 'apartment',
        amenities: ['WiFi', 'Kitchen', 'Air Conditioning', 'Parking'],
        images: ['https://via.placeholder.com/400x300?text=Cozy+Apartment'],
        host: new mongoose.Types.ObjectId(),
        isActive: true,
        isArchived: false,
        averageRating: 4.5,
        reviewCount: 12,
      },
      {
        title: 'Spacious Family House',
        description: 'Perfect for families with kids, featuring a large garden',
        location: {
          address: '456 Oak Ave',
          city: 'Owerri',
          state: 'Imo',
          country: 'Nigeria',
          zipCode: '460002',
        },
        price: 120,
        capacity: {
          guests: 6,
          bedrooms: 3,
          bathrooms: 2,
        },
        propertyType: 'house',
        amenities: ['WiFi', 'Kitchen', 'Parking', 'Pool', 'Pet Friendly'],
        images: ['https://via.placeholder.com/400x300?text=Family+House'],
        host: new mongoose.Types.ObjectId(),
        isActive: true,
        isArchived: false,
        averageRating: 4.8,
        reviewCount: 8,
      },
      {
        title: 'Modern Studio Loft',
        description: 'Stylish studio perfect for business travelers',
        location: {
          address: '789 Tech Blvd',
          city: 'Lagos',
          state: 'Lagos',
          country: 'Nigeria',
          zipCode: '100001',
        },
        price: 90,
        capacity: {
          guests: 2,
          bedrooms: 1,
          bathrooms: 1,
        },
        propertyType: 'studio',
        amenities: ['WiFi', 'Kitchen', 'Air Conditioning', 'Gym'],
        images: ['https://via.placeholder.com/400x300?text=Modern+Studio'],
        host: new mongoose.Types.ObjectId(),
        isActive: true,
        isArchived: false,
        averageRating: 4.3,
        reviewCount: 15,
      },
      {
        title: 'Luxury Villa with Pool',
        description: 'Stunning villa with private pool and garden',
        location: {
          address: '101 Luxury Lane',
          city: 'Abuja',
          state: 'FCT',
          country: 'Nigeria',
          zipCode: '900001',
        },
        price: 200,
        capacity: {
          guests: 8,
          bedrooms: 4,
          bathrooms: 3,
        },
        propertyType: 'villa',
        amenities: ['WiFi', 'Kitchen', 'Pool', 'Gym', 'Hot Tub', 'Parking'],
        images: ['https://via.placeholder.com/400x300?text=Luxury+Villa'],
        host: new mongoose.Types.ObjectId(),
        isActive: true,
        isArchived: false,
        averageRating: 4.9,
        reviewCount: 25,
      },
    ];

    const created = await Property.insertMany(sampleProperties);
    console.log(`✅ Created ${created.length} sample properties`);

    res.json({
      message: `Successfully created ${created.length} sample properties`,
      properties: created,
    });
  } catch (error) {
    console.error('❌ Seed data error:', error);
    res.status(500).json({
      message: 'Failed to create sample data',
      error: error.message,
    });
  }
});

// Get properties by host (including archived ones optionally) - BEFORE /:id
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

// Get archived properties for host - BEFORE /:id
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

// Get all properties (with filtering and pagination) - BEFORE /:id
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

// NOW ALL PARAMETERIZED ROUTES (:id) COME AFTER SPECIFIC ROUTES

// Get single property - MUST BE AFTER all specific routes
router.get('/:id', async (req, res) => {
  try {
    // Add ObjectId validation to prevent casting errors
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid property ID' });
    }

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

// Enhanced helper function to calculate distance
function calculateDistance(propertyLocation, searchLocation) {
  try {
    if (!propertyLocation || !searchLocation) return null;

    const propCity = (propertyLocation.city || '').toLowerCase().trim();
    const propState = (propertyLocation.state || '').toLowerCase().trim();
    const propCountry = (propertyLocation.country || '').toLowerCase().trim();
    const propAddress = (propertyLocation.address || '').toLowerCase().trim();

    const searchLower = searchLocation.toLowerCase().trim();

    // Exact matches get distance 0
    if (
      propCity === searchLower ||
      propState === searchLower ||
      propCountry === searchLower
    ) {
      return 0;
    }

    // Partial matches get low distance
    if (
      propCity.includes(searchLower) ||
      searchLower.includes(propCity) ||
      propAddress.includes(searchLower) ||
      searchLower.includes(propAddress)
    ) {
      return Math.floor(Math.random() * 10) + 1; // 1-10 km
    }

    // Same state/country gets medium distance
    if (propState.includes(searchLower) || propCountry.includes(searchLower)) {
      return Math.floor(Math.random() * 50) + 20; // 20-70 km
    }

    // Default random distance for demo
    return Math.floor(Math.random() * 100) + 50; // 50-150 km
  } catch (error) {
    console.error('Distance calculation error:', error);
    return null;
  }
}

module.exports = router;
