const express = require('express');
const { body, validationResult } = require('express-validator');
const { auth } = require('../middleware/auth');
const SetController = require('../controllers/SetController');

const router = express.Router();

// @route   GET api/sets
// @desc    Get all product sets
// @access  Public
router.get('/', SetController.getProductSets);

// @route   GET api/sets/:id
// @desc    Get product set by ID
// @access  Public
router.get('/:id', SetController.getProductSetById);

// @route   POST api/sets
// @desc    Create a new product set
// @access  Private
router.post('/', [
  auth,
  [
    body('name', 'Set name is required').not().isEmpty().isLength({ max: 100 }),
    body('thumbnail', 'Valid thumbnail URL is required').isURL()
  ]
], SetController.createProductSet);

// @route   PUT api/sets/:id
// @desc    Update a product set
// @access  Private
router.put('/:id', [
  auth,
  [
    body('name', 'Set name must be at most 100 characters').optional().isLength({ max: 100 }),
    body('thumbnail', 'Valid thumbnail URL is required').optional().isURL()
  ]
], SetController.updateProductSet);

// @route   DELETE api/sets/:id
// @desc    Delete a product set
// @access  Private
router.delete('/:id', auth, SetController.deleteProductSet);

// @route   PUT api/sets/:id/add-product
// @desc    Add product to set
// @access  Private
router.put('/:id/add-product', auth, [
  body('productId', 'Product ID is required').not().isEmpty()
], SetController.addProductToSet);

// @route   PUT api/sets/:id/remove-product
// @desc    Remove product from set
// @access  Private
router.put('/:id/remove-product', auth, [
  body('productId', 'Product ID is required').not().isEmpty()
], SetController.removeProductFromSet);

module.exports = router;