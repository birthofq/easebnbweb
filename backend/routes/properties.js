const express = require('express');
const Property = require('../models/Property');
const auth = require('../middleware/auth');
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
    } = req.query;

    const filter = { isActive: true };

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

// Create property (host only)
router.post('/', auth, async (req, res) => {
  try {
    const property = new Property({
      ...req.body,
      host: req.user.userId,
    });

    await property.save();
    await property.populate('host', 'firstName lastName avatar');

    res.status(201).json(property);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Update property
router.put('/:id', auth, async (req, res) => {
  try {
    const property = await Property.findOne({
      _id: req.params.id,
      host: req.user.userId,
    });
    if (!property) {
      return res
        .status(404)
        .json({ message: 'Property not found or unauthorized' });
    }

    Object.assign(property, req.body);
    await property.save();
    await property.populate('host', 'firstName lastName avatar');

    res.json(property);
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

// Delete property
router.delete('/:id', auth, async (req, res) => {
  try {
    const property = await Property.findOne({
      _id: req.params.id,
      host: req.user.userId,
    });
    if (!property) {
      return res
        .status(404)
        .json({ message: 'Property not found or unauthorized' });
    }

    await property.remove();
    res.json({ message: 'Property deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error: error.message });
  }
});

module.exports = router;
