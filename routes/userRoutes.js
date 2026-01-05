const express = require('express');
const { body, validationResult } = require('express-validator');
const { auth } = require('../middleware/auth');
const { adminAuth } = require('../middleware/auth');
const {
  getProfile,
  updateProfile,
  getUserById,
  getUserByUsername,
  getAllUsers,
  deleteUser,
  updateUserRole,
  deactivateUser,
  activateUser
} = require('../controllers/userController');

const router = express.Router();

// @route   GET api/users/profile
// @desc    Get current user profile
// @access  Private
router.get('/profile', auth, getProfile);

// @route   PUT api/users/profile
// @desc    Update user profile
// @access  Private
router.put('/profile', [
  auth,
  [
    body('displayName', 'Display name is required').optional().not().isEmpty().isLength({ max: 50 }),
    body('bio', 'Bio cannot exceed 280 characters').optional().isLength({ max: 280 }),
    body('socialLinks.instagram', 'Please enter a valid Instagram URL').optional().isURL(),
    body('socialLinks.tiktok', 'Please enter a valid TikTok URL').optional().isURL(),
    body('socialLinks.youtube', 'Please enter a valid YouTube URL').optional().isURL(),
    body('socialLinks.website', 'Please enter a valid website URL').optional().isURL()
  ]
], updateProfile);

// @route   GET api/users/:id
// @desc    Get user by ID
// @access  Public
router.get('/:id', getUserById);

// @route   GET api/users/:username
// @desc    Get user by username
// @access  Public
router.get('/username/:username', getUserByUsername);

// @route   GET api/users
// @desc    Get all users
// @access  Private/Admin
router.get('/', auth, adminAuth, getAllUsers);

// @route   DELETE api/users/:id
// @desc    Delete user
// @access  Private/Admin
router.delete('/:id', auth, adminAuth, deleteUser);

// @route   PUT api/users/:id/role
// @desc    Update user role
// @access  Private/Admin
router.put('/:id/role', [
  auth,
  adminAuth
], updateUserRole);

// @route   PUT api/users/:id/deactivate
// @desc    Deactivate user
// @access  Private/Admin
router.put('/:id/deactivate', auth, adminAuth, deactivateUser);

// @route   PUT api/users/:id/activate
// @desc    Activate user
// @access  Private/Admin
router.put('/:id/activate', auth, adminAuth, activateUser);

module.exports = router;