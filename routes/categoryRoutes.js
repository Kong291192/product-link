const express = require('express');
const { body, validationResult } = require('express-validator');
const { auth } = require('../middleware/auth');
const Category = require('../models/Category');

const router = express.Router();

// @route   GET api/categories
// @desc    Get all categories
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 20, 
      search,
      creatorId,
      isActive = true,
      sortBy = 'name', 
      sortOrder = 'asc' 
    } = req.query;

    // Build filter object
    const filter = { isActive: isActive === 'true' || isActive === true };
    
    if (search) {
      filter.name = { $regex: search, $options: 'i' };
    }
    
    if (creatorId) {
      filter.creatorId = creatorId;
    }

    // Define sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Calculate pagination
    const skip = (Number(page) - 1) * Number(limit);

    // Get categories with filter, sort, and pagination
    const categories = await Category.find(filter)
      .populate('creatorId', 'username displayName')
      .sort(sort)
      .skip(skip)
      .limit(Number(limit));

    // Get total count for pagination
    const total = await Category.countDocuments(filter);

    res.json({
      categories,
      pagination: {
        current: Number(page),
        pages: Math.ceil(total / Number(limit)),
        total,
        hasNext: Number(page) * Number(limit) < total,
        hasPrev: Number(page) > 1
      }
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).send('Server error');
  }
});

// @route   GET api/categories/:id
// @desc    Get category by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const category = await Category.findById(req.params.id)
      .populate('creatorId', 'username displayName');

    if (!category || !category.isActive) {
      return res.status(404).json({ message: 'Category not found' });
    }

    res.json(category);
  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Category not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   POST api/categories
// @desc    Create a new category
// @access  Private
router.post('/', [
  auth,
  [
    body('name', 'Category name is required').not().isEmpty().isLength({ max: 100 }),
    body('slug', 'Category slug is required').not().isEmpty().matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  ]
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      name,
      slug,
      description,
      icon,
      color,
      parentCategory
    } = req.body;

    // Check if slug already exists
    let category = await Category.findOne({ slug, creatorId: req.user.id });
    if (category) {
      return res.status(400).json({ message: 'Category with this slug already exists' });
    }

    category = new Category({
      name,
      slug,
      description,
      icon,
      color,
      parentCategory,
      creatorId: req.user.id
    });

    await category.save();

    res.status(201).json(category);
  } catch (error) {
    console.error(error.message);
    res.status(500).send('Server error');
  }
});

// @route   PUT api/categories/:id
// @desc    Update a category
// @access  Private
router.put('/:id', [
  auth,
  [
    body('name', 'Category name must be at most 100 characters').optional().isLength({ max: 100 }),
    body('slug', 'Invalid slug format').optional().matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  ]
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      name,
      slug,
      description,
      icon,
      color,
      parentCategory,
      isActive
    } = req.body;

    const categoryFields = {};
    if (name) categoryFields.name = name;
    if (slug) categoryFields.slug = slug;
    if (description) categoryFields.description = description;
    if (icon) categoryFields.icon = icon;
    if (color) categoryFields.color = color;
    if (parentCategory) categoryFields.parentCategory = parentCategory;
    if (isActive !== undefined) categoryFields.isActive = isActive;

    let category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    // Check if user owns the category
    if (category.creatorId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    // Check if slug already exists for this user (excluding current category)
    if (slug) {
      const existingCategory = await Category.findOne({ 
        slug, 
        creatorId: req.user.id, 
        _id: { $ne: req.params.id } 
      });
      if (existingCategory) {
        return res.status(400).json({ message: 'Category with this slug already exists' });
      }
    }

    category = await Category.findByIdAndUpdate(
      req.params.id,
      { $set: categoryFields },
      { new: true }
    );

    res.json(category);
  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Category not found' });
    }
    res.status(500).send('Server error');
  }
});

// @route   DELETE api/categories/:id
// @desc    Delete a category
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const category = await Category.findById(req.params.id);

    if (!category) {
      return res.status(404).json({ message: 'Category not found' });
    }

    // Check if user owns the category
    if (category.creatorId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    await Category.findByIdAndRemove(req.params.id);

    res.json({ message: 'Category removed' });
  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Category not found' });
    }
    res.status(500).send('Server error');
  }
});

module.exports = router;