const Product = require('../models/Product');
const { body, validationResult } = require('express-validator');

// @desc    Get all products with search, filtering, and pagination
// @route   GET api/products
// @access  Public
exports.getProducts = async (req, res) => {
  try {
    const { 
      page = 1, 
      limit = 12, 
      search, 
      category, 
      platform, 
      minPrice, 
      maxPrice, 
      sortBy = 'createdAt', 
      sortOrder = 'desc',
      creatorId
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
      filter.$or = [
        { category: { $regex: category, $options: 'i' } },
        { categories: { $in: [new RegExp(category, 'i')] } }
      ];
    }
    
    if (platform) {
      filter.platform = platform.toLowerCase();
    }
    
    if (minPrice || maxPrice) {
      filter.price = {};
      if (minPrice) filter.price.$gte = Number(minPrice);
      if (maxPrice) filter.price.$lte = Number(maxPrice);
    }
    
    if (creatorId) {
      filter.creatorId = creatorId;
    }

    // Define sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Calculate pagination
    const skip = (Number(page) - 1) * Number(limit);

    // Get products with filter, sort, and pagination
    const products = await Product.find(filter)
      .populate('creatorId', 'username displayName avatar')
      .sort(sort)
      .skip(skip)
      .limit(Number(limit));

    // Get total count for pagination
    const total = await Product.countDocuments(filter);

    res.json({
      success: true,
      data: {
        products,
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

// @desc    Get product by ID
// @route   GET api/products/:id
// @access  Public
exports.getProductById = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id)
      .populate('creatorId', 'username displayName avatar')
      .populate('videoIds', 'title thumbnail platform')
      .populate('setIds', 'name thumbnail');

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    if (product.status !== 'active' || !product.isActive) {
      return res.status(404).json({ message: 'Product not found' });
    }

    res.json({
      success: true,
      data: product
    });
  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Create a new product
// @route   POST api/products
// @access  Private
exports.createProduct = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      name,
      description,
      price,
      originalPrice,
      currency,
      images,
      thumbnail,
      productUrl,
      affiliateUrl,
      platform,
      brand,
      category,
      categories,
      tags
    } = req.body;

    const product = new Product({
      name,
      description,
      price,
      originalPrice,
      currency,
      images: images || [],
      thumbnail,
      productUrl,
      affiliateUrl,
      platform,
      brand,
      category,
      categories: categories || [],
      tags: tags || [],
      creatorId: req.user.id
    });

    await product.save();

    res.status(201).json({
      success: true,
      data: product
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Update a product
// @route   PUT api/products/:id
// @access  Private
exports.updateProduct = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      name,
      description,
      price,
      originalPrice,
      currency,
      images,
      thumbnail,
      productUrl,
      affiliateUrl,
      platform,
      brand,
      category,
      categories,
      tags,
      inStock,
      status
    } = req.body;

    const productFields = {};
    if (name) productFields.name = name;
    if (description) productFields.description = description;
    if (price) productFields.price = price;
    if (originalPrice) productFields.originalPrice = originalPrice;
    if (currency) productFields.currency = currency;
    if (images) productFields.images = images;
    if (thumbnail) productFields.thumbnail = thumbnail;
    if (productUrl) productFields.productUrl = productUrl;
    if (affiliateUrl) productFields.affiliateUrl = affiliateUrl;
    if (platform) productFields.platform = platform;
    if (brand) productFields.brand = brand;
    if (category) productFields.category = category;
    if (categories) productFields.categories = categories;
    if (tags) productFields.tags = tags;
    if (inStock !== undefined) productFields.inStock = inStock;
    if (status) productFields.status = status;

    let product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Check if user owns the product
    if (product.creatorId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    product = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: productFields },
      { new: true }
    );

    res.json({
      success: true,
      data: product
    });
  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Delete a product
// @route   DELETE api/products/:id
// @access  Private
exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Check if user owns the product
    if (product.creatorId.toString() !== req.user.id) {
      return res.status(401).json({ message: 'User not authorized' });
    }

    await Product.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Product removed'
    });
  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Product not found' });
    }
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get products by platform
// @route   GET api/products/platform/:platform
// @access  Public
exports.getProductsByPlatform = async (req, res) => {
  try {
    const { page = 1, limit = 12, search, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
    const platform = req.params.platform.toLowerCase();

    // Build filter object
    const filter = { 
      status: 'active', 
      isActive: true,
      platform: platform
    };
    
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    // Define sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Calculate pagination
    const skip = (Number(page) - 1) * Number(limit);

    // Get products with filter, sort, and pagination
    const products = await Product.find(filter)
      .populate('creatorId', 'username displayName avatar')
      .sort(sort)
      .skip(skip)
      .limit(Number(limit));

    // Get total count for pagination
    const total = await Product.countDocuments(filter);

    res.json({
      success: true,
      data: {
        products,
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

// @desc    Get products by category
// @route   GET api/products/category/:category
// @access  Public
exports.getProductsByCategory = async (req, res) => {
  try {
    const { page = 1, limit = 12, search, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;
    const category = req.params.category;

    // Build filter object
    const filter = { 
      status: 'active', 
      isActive: true,
      $or: [
        { category: { $regex: category, $options: 'i' } },
        { categories: { $in: [new RegExp(category, 'i')] } }
      ]
    };
    
    if (search) {
      filter.$or.push(
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      );
    }

    // Define sort object
    const sort = {};
    sort[sortBy] = sortOrder === 'asc' ? 1 : -1;

    // Calculate pagination
    const skip = (Number(page) - 1) * Number(limit);

    // Get products with filter, sort, and pagination
    const products = await Product.find(filter)
      .populate('creatorId', 'username displayName avatar')
      .sort(sort)
      .skip(skip)
      .limit(Number(limit));

    // Get total count for pagination
    const total = await Product.countDocuments(filter);

    res.json({
      success: true,
      data: {
        products,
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

// @desc    Get trending products (most clicked)
// @route   GET api/products/trending
// @access  Public
exports.getTrendingProducts = async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const products = await Product.find({ status: 'active', isActive: true })
      .populate('creatorId', 'username displayName avatar')
      .sort({ clicks: -1 })
      .limit(Number(limit));

    res.json({
      success: true,
      data: products
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server error' });
  }
};

// @desc    Get latest products
// @route   GET api/products/latest
// @access  Public
exports.getLatestProducts = async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    const products = await Product.find({ status: 'active', isActive: true })
      .populate('creatorId', 'username displayName avatar')
      .sort({ createdAt: -1 })
      .limit(Number(limit));

    res.json({
      success: true,
      data: products
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).json({ message: 'Server error' });
  }
};