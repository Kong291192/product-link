const Video = require('../models/Video');
const Product = require('../models/Product');
const { body, validationResult } = require('express-validator');
const { parseVideoUrl, generateEmbedUrl, getVideoThumbnail } = require('../utils/videoUtils');

// @desc    Get all videos
// @route   GET api/videos
// @access  Public
exports.getVideos = async (req, res) => {
  try {
    const { page = 1, limit = 10, platform, status, search } = req.query;
    
    // Build filter object
    const filter = { isActive: true };
    if (platform) filter.platform = platform;
    if (status) filter.status = status;
    
    // Add search functionality
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    const videos = await Video.find(filter)
      .populate('products.productId', 'name imageUrl price')
      .populate('creatorId', 'username displayName avatar')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Video.countDocuments(filter);

    res.json({
      success: true,
      count: videos.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      data: videos
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).send('Server error');
  }
};

// @desc    Get video by ID
// @route   GET api/videos/:id
// @access  Public
exports.getVideoById = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id)
      .populate('products.productId', 'name imageUrl price affiliateLink platform')
      .populate('creatorId', 'username displayName avatar');

    if (!video || !video.isActive) {
      return res.status(404).json({ message: 'Video not found' });
    }

    res.json({
      success: true,
      data: video
    });
  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Video not found' });
    }
    res.status(500).send('Server error');
  }
};

// @desc    Create video
// @route   POST api/videos
// @access  Private
exports.createVideo = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, videoUrl, platform, products, tags } = req.body;

    // Validate video URL
    const parsedVideo = parseVideoUrl(videoUrl);
    if (!parsedVideo) {
      return res.status(400).json({ message: 'Invalid video URL' });
    }

    // Generate embed URL
    const embedUrl = generateEmbedUrl(videoUrl);
    if (!embedUrl) {
      return res.status(400).json({ message: 'Unable to generate embed URL for this video' });
    }

    // Get thumbnail
    const thumbnailUrl = getVideoThumbnail(videoUrl);

    // Check if products exist and user has permission to link them
    if (products && products.length > 0) {
      for (const productId of products) {
        const product = await Product.findById(productId);
        if (!product) {
          return res.status(400).json({ message: `Product with ID ${productId} not found` });
        }
        // In a real app, you might want to check if the user owns the product
      }
    }

    const video = new Video({
      title,
      description,
      videoUrl,
      embedUrl,
      thumbnailUrl,
      platform: platform || parsedVideo.platform,
      products: products ? products.map(productId => ({ productId })) : [],
      tags,
      creatorId: req.user.id
    });

    await video.save();

    // Populate the saved video before returning
    const populatedVideo = await Video.findById(video._id)
      .populate('products.productId', 'name imageUrl price')
      .populate('creatorId', 'username displayName avatar');

    res.status(201).json({
      success: true,
      data: populatedVideo
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).send('Server error');
  }
};

// @desc    Update video
// @route   PUT api/videos/:id
// @access  Private
exports.updateVideo = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, videoUrl, status, products, tags } = req.body;

    const video = await Video.findById(req.params.id);
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    // Check if user owns the video
    if (video.creatorId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'User not authorized' });
    }

    // If video URL is being updated, validate it
    if (videoUrl) {
      const parsedVideo = parseVideoUrl(videoUrl);
      if (!parsedVideo) {
        return res.status(400).json({ message: 'Invalid video URL' });
      }

      // Generate embed URL
      const embedUrl = generateEmbedUrl(videoUrl);
      if (!embedUrl) {
        return res.status(400).json({ message: 'Unable to generate embed URL for this video' });
      }

      // Get thumbnail
      const thumbnailUrl = getVideoThumbnail(videoUrl);

      video.videoUrl = videoUrl;
      video.embedUrl = embedUrl;
      video.thumbnailUrl = thumbnailUrl;
      video.platform = parsedVideo.platform;
    }

    // Update other fields if provided
    if (title) video.title = title;
    if (description) video.description = description;
    if (status) video.status = status;
    if (tags) video.tags = tags;

    // Update products if provided
    if (products) {
      // Validate products exist
      for (const productId of products) {
        const product = await Product.findById(productId);
        if (!product) {
          return res.status(400).json({ message: `Product with ID ${productId} not found` });
        }
      }
      video.products = products.map(productId => ({ productId }));
    }

    await video.save();

    // Populate the updated video before returning
    const populatedVideo = await Video.findById(video._id)
      .populate('products.productId', 'name imageUrl price')
      .populate('creatorId', 'username displayName avatar');

    res.json({
      success: true,
      data: populatedVideo
    });
  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Video not found' });
    }
    res.status(500).send('Server error');
  }
};

// @desc    Delete video
// @route   DELETE api/videos/:id
// @access  Private
exports.deleteVideo = async (req, res) => {
  try {
    const video = await Video.findById(req.params.id);
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    // Check if user owns the video
    if (video.creatorId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'User not authorized' });
    }

    await Video.findByIdAndDelete(req.params.id);

    res.json({
      success: true,
      message: 'Video removed'
    });
  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Video not found' });
    }
    res.status(500).send('Server error');
  }
};

// @desc    Add product to video
// @route   PUT api/videos/:id/add-product
// @access  Private
exports.addProductToVideo = async (req, res) => {
  try {
    const { productId } = req.body;

    const video = await Video.findById(req.params.id);
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    // Check if user owns the video
    if (video.creatorId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'User not authorized' });
    }

    // Check if product exists
    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ message: 'Product not found' });
    }

    // Check if product is already linked to this video
    const existingProductIndex = video.products.findIndex(
      p => p.productId.toString() === productId
    );
    if (existingProductIndex > -1) {
      return res.status(400).json({ message: 'Product already linked to this video' });
    }

    // Add product to video
    video.products.push({ productId });
    await video.save();

    // Populate the updated video before returning
    const populatedVideo = await Video.findById(video._id)
      .populate('products.productId', 'name imageUrl price')
      .populate('creatorId', 'username displayName avatar');

    res.json({
      success: true,
      data: populatedVideo
    });
  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Video not found' });
    }
    res.status(500).send('Server error');
  }
};

// @desc    Remove product from video
// @route   PUT api/videos/:id/remove-product
// @access  Private
exports.removeProductFromVideo = async (req, res) => {
  try {
    const { productId } = req.body;

    const video = await Video.findById(req.params.id);
    if (!video) {
      return res.status(404).json({ message: 'Video not found' });
    }

    // Check if user owns the video
    if (video.creatorId.toString() !== req.user.id) {
      return res.status(403).json({ message: 'User not authorized' });
    }

    // Remove product from video
    video.products = video.products.filter(
      p => p.productId.toString() !== productId
    );
    await video.save();

    // Populate the updated video before returning
    const populatedVideo = await Video.findById(video._id)
      .populate('products.productId', 'name imageUrl price')
      .populate('creatorId', 'username displayName avatar');

    res.json({
      success: true,
      data: populatedVideo
    });
  } catch (error) {
    console.error(error.message);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Video not found' });
    }
    res.status(500).send('Server error');
  }
};

// @desc    Get videos by creator
// @route   GET api/videos/creator/:creatorId
// @access  Public
exports.getVideosByCreator = async (req, res) => {
  try {
    const { page = 1, limit = 10, status } = req.query;
    
    // Build filter object
    const filter = { 
      creatorId: req.params.creatorId,
      isActive: true 
    };
    if (status) filter.status = status;

    const videos = await Video.find(filter)
      .populate('products.productId', 'name imageUrl price')
      .populate('creatorId', 'username displayName avatar')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Video.countDocuments(filter);

    res.json({
      success: true,
      count: videos.length,
      total,
      page: Number(page),
      pages: Math.ceil(total / limit),
      data: videos
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).send('Server error');
  }
};

// @desc    Validate video URL
// @route   POST api/videos/validate-url
// @access  Private
exports.validateVideoUrl = async (req, res) => {
  try {
    const { videoUrl } = req.body;

    if (!videoUrl) {
      return res.status(400).json({ message: 'Video URL is required' });
    }

    const parsedVideo = parseVideoUrl(videoUrl);
    if (!parsedVideo) {
      return res.status(400).json({ message: 'Invalid video URL' });
    }

    const embedUrl = generateEmbedUrl(videoUrl);
    if (!embedUrl) {
      return res.status(400).json({ message: 'Unable to generate embed URL for this video' });
    }

    const thumbnailUrl = getVideoThumbnail(videoUrl);

    res.json({
      success: true,
      data: {
        isValid: true,
        platform: parsedVideo.platform,
        videoId: parsedVideo.videoId,
        embedUrl,
        thumbnailUrl
      }
    });
  } catch (error) {
    console.error(error.message);
    res.status(500).send('Server error');
  }
};