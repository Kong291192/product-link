const express = require('express');
const { body, validationResult } = require('express-validator');
const { auth } = require('../middleware/auth');
const {
  getVideos,
  getVideoById,
  createVideo,
  updateVideo,
  deleteVideo,
  addProductToVideo,
  removeProductFromVideo,
  getVideosByCreator,
  validateVideoUrl
} = require('../controllers/VideoController');

const router = express.Router();

// @route   GET api/videos
// @desc    Get all videos
// @access  Public
router.get('/', getVideos);

// @route   GET api/videos/:id
// @desc    Get video by ID
// @access  Public
router.get('/:id', getVideoById);

// @route   POST api/videos
// @desc    Create a new video
// @access  Private
router.post('/', [
  auth,
  [
    body('title', 'Video title is required').not().isEmpty().isLength({ max: 200 }),
    body('videoUrl', 'Valid video URL is required').isURL(),
    body('thumbnail', 'Valid thumbnail URL is required').isURL(),
    body('platform', 'Platform is required').isIn(['tiktok', 'instagram', 'youtube', 'facebook', 'vimeo', 'other'])
  ]
], createVideo);

// @route   PUT api/videos/:id
// @desc    Update a video
// @access  Private
router.put('/:id', [
  auth,
  [
    body('title', 'Video title must be at most 200 characters').optional().isLength({ max: 200 }),
    body('videoUrl', 'Valid video URL is required').optional().isURL(),
    body('thumbnail', 'Valid thumbnail URL is required').optional().isURL(),
    body('platform', 'Invalid platform').optional().isIn(['tiktok', 'instagram', 'youtube', 'facebook', 'vimeo', 'other'])
  ]
], updateVideo);

// @route   DELETE api/videos/:id
// @desc    Delete a video
// @access  Private
router.delete('/:id', auth, deleteVideo);

// @route   PUT api/videos/:id/add-product
// @desc    Add product to video
// @access  Private
router.put('/:id/add-product', auth, [
  body('productId', 'Product ID is required').not().isEmpty()
], addProductToVideo);

// @route   PUT api/videos/:id/remove-product
// @desc    Remove product from video
// @access  Private
router.put('/:id/remove-product', auth, [
  body('productId', 'Product ID is required').not().isEmpty()
], removeProductFromVideo);

// @route   GET api/videos/creator/:creatorId
// @desc    Get videos by creator
// @access  Public
router.get('/creator/:creatorId', getVideosByCreator);

// @route   POST api/videos/validate-url
// @desc    Validate video URL
// @access  Private
router.post('/validate-url', auth, [
  body('videoUrl', 'Video URL is required').not().isEmpty()
], validateVideoUrl);

module.exports = router;