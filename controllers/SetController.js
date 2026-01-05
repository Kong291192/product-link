const ProductSet = require('../models/ProductSet');
const { body, validationResult } = require('express-validator');

// @desc    Get all product sets with search and filtering
// @route   GET api/sets
// @access  Public
exports.getProductSets = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 12, 
      search,
      category,
      creatorId,
      isFeatured = false,
      sortBy = 'createdAt', 
      sortOrder = 'desc' 
    } = req.query;

    // Build filter object
    const filter = { status: 'active', isActive: true };
    
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }
    
    if (category) {
      filter.category = { $regex: category, $options: 'i' };
    }
    
    if (creatorId) {
      filter.creatorId = creatorId;
    }
    
    if (isFeatured === 'true' || isFeatured === true) {
      filter.isFeatured = true;
    }

    // Define sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Calculate pagination
    const skip = (Number(page) - 1) * Number(limit);

    // Get product sets with filter, sort, and pagination
    const sets = await ProductSet.find(filter)
      .populate('creatorId', 'username displayName avatar')
      .populate('productIds', 'name price thumbnail platform')
      .populate('videoIds', 'title thumbnail')
      .sort(sort)
      .skip(skip)
      .limit(Number(limit));

    // Get total count for pagination
    const total = await ProductSet.countDocuments(filter);

    res.json({
      success: true,
      data: {
        sets,
        pagination: {
          current: Number(page),
          pages: Math.ceil(total / Number(limit)),
          total,
          hasNext: Number(page) * Number(limit) < total,
          hasPrev: Number(page) > 1
        }
      }
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get product set by ID
// @route   GET api/sets/:id
// @access  Public
exports.getProductSetById = async (req, res) => {
  try {
    const set = await ProductSet.findById(req.params.id)
      .populate('creatorId', 'username displayName avatar')
      .populate('productIds', 'name description price originalPrice thumbnail affiliateUrl platform brand')
      .populate('videoIds', 'title thumbnail');

    if (!set) {
      return res.status(404).json({ message: 'Product set not found' });
    }

    if (set.status !== 'active' || !set.isActive) {
      return res.status(404).json({ message: 'Product set not found' });
    }

    res.json({
      success: true,
      data: set
    });
  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Product set not found' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Create a new product set
// @route   POST api/sets
// @access  Private
exports.createProductSet = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      name,
      description,
      coverImage,
      thumbnail,
      productIds,
      videoIds,
      category,
      tags
    } = req.body;

    const set = new ProductSet({
      name,
      description,
      coverImage,
      thumbnail,
      productIds: productIds || [],
      videoIds: videoIds || [],
      category,
      tags: tags || [],
      creatorId: req.user.id
    });

    await set.save();

    res.status(201).json({
      success: true,
      data: set
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update a product set
// @route   PUT api/sets/:id
// @access  Private
exports.updateProductSet = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      name,
      description,
      coverImage,
      thumbnail,
      productIds,
      videoIds,
      category,
      tags,
      status,
      isFeatured
    } = req.body;

    const setFields = {};
    if (name) setFields.name = name;
    if (description) setFields.description = description;
    if (coverImage) setFields.coverImage = coverImage;
    if (thumbnail) setFields.thumbnail = thumbnail;
    if (productIds) setFields.productIds = productIds;
    if (videoIds) setFields.videoIds = videoIds;
    if (category) setFields.category = category;
    if (tags) setFields.tags = tags;
    if (status) setFields.status = status;
    if (isFeatured !== undefined) setFields.isFeatured = isFeatured;

    let set = await ProductSet.findById(req.params.id);

    if (!set) {
      return res.status(404).json({ message: 'Product set not found' });
    }

    // Check if user owns the set
    if (set.creatorId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    set = await ProductSet.findByIdAndUpdate(
      req.params.id,
      { $set: setFields },
      { new: true }
    );

    res.json({
      success: true,
      data: set
    });
  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Product set not found' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete a product set
// @route   DELETE api/sets/:id
// @access  Private
exports.deleteProductSet = async (req, res) => {
  try {
    const set = await ProductSet.findById(req.params.id);

    if (!set) {
      return res.status(404).json({ message: 'Product set not found' });
    }

    // Check if user owns the set
    if (set.creatorId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    await ProductSet.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Product set removed'
    });
  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Product set not found' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Add product to set
// @route   PUT api/sets/:id/add-product
// @access  Private
exports.addProductToSet = async (req, res) => {
  try {
    const { productId } = req.body;

    const set = await ProductSet.findById(req.params.id);

    if (!set) {
      return res.status(404).json({ message: 'Product set not found' });
    }

    // Check if user owns the set
    if (set.creatorId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    // Check if product is already in the set
    if (set.productIds.includes(productId)) {
      return res.status(400).json({ message: 'Product already in set' });
    }

    set.productIds.push(productId);
    await set.save();

    res.json({
      success: true,
      data: set
    });
  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Product set not found' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Remove product from set
// @route   PUT api/sets/:id/remove-product
// @access  Private
exports.removeProductFromSet = async (req, res) => {
  try {
    const { productId } = req.body;

    const set = await ProductSet.findById(req.params.id);

    if (!set) {
      return res.status(404).json({ message: 'Product set not found' });
    }

    // Check if user owns the set
    if (set.creatorId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    set.productIds = set.productIds.filter(id => id.toString() !== productId);
    await set.save();

    res.json({
      success: true,
      data: set
    });
  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Product set not found' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};