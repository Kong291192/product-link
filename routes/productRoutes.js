const express = require('express');
const { body, validationResult } = require('express-validator');
const { auth } = require('../middleware/auth');
const ProductController = require('../controllers/ProductController');

const router = express.Router();

// @route   GET api/products
// @desc    Get all products
// @access  Public
router.get('/', ProductController.getProducts);

// @route   GET api/products/:id
// @desc    Get product by ID
// @access  Public
router.get('/:id', ProductController.getProductById);

// @route   POST api/products
// @desc    Create a new product
// @access  Private
router.post('/', [
  auth,
  [
    body('name', 'Product name is required').not().isEmpty().isLength({ max: 200 }),
    body('price', 'Price is required').isNumeric(),
    body('productUrl', 'Valid product URL is required').isURL(),
    body('affiliateUrl', 'Valid affiliate URL is required').isURL(),
    body('platform', 'Platform is required').isIn(['shopee', 'lazada', 'tiki', 'amazon', 'etsy', 'shopify', 'other'])
  ]
], ProductController.createProduct);

// @route   PUT api/products/:id
// @desc    Update a product
// @access  Private
router.put('/:id', [
  auth,
  [
    body('name', 'Product name must be at most 200 characters').optional().isLength({ max: 200 }),
    body('price', 'Price must be a number').optional().isNumeric(),
    body('productUrl', 'Valid product URL is required').optional().isURL(),
    body('affiliateUrl', 'Valid affiliate URL is required').optional().isURL(),
    body('platform', 'Invalid platform').optional().isIn(['shopee', 'lazada', 'tiki', 'amazon', 'etsy', 'shopify', 'other'])
  ]
], ProductController.updateProduct);

// @route   DELETE api/products/:id
// @desc    Delete a product
// @access  Private
router.delete('/:id', auth, ProductController.deleteProduct);

// @route   GET api/products/platform/:platform
// @desc    Get products by platform
// @access  Public
router.get('/platform/:platform', ProductController.getProductsByPlatform);

// @route   GET api/products/category/:category
// @desc    Get products by category
// @access  Public
router.get('/category/:category', ProductController.getProductsByCategory);

// @route   GET api/products/trending
// @desc    Get trending products
// @access  Public
router.get('/trending', ProductController.getTrendingProducts);

// @route   GET api/products/latest
// @desc    Get latest products
// @access  Public
router.get('/latest', ProductController.getLatestProducts);

module.exports = router;