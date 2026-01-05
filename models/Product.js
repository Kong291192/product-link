const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Product name is required'],
    trim: true,
    maxlength: [200, 'Product name cannot exceed 200 characters']
  },
  description: {
    type: String,
    maxlength: [1000, 'Product description cannot exceed 1000 characters']
  },
  price: {
    type: Number,
    required: [true, 'Product price is required'],
    min: [0, 'Price cannot be negative']
  },
  originalPrice: {
    type: Number,
    min: [0, 'Original price cannot be negative']
  },
  currency: {
    type: String,
    default: 'VND',
    uppercase: true,
    maxlength: 3
  },
  images: [{
    type: String
  }],
  thumbnail: {
    type: String,
    required: [true, 'Product thumbnail is required']
  },
  productUrl: {
    type: String,
    required: [true, 'Product URL is required'],
    match: [/^https?:\/\/.+/i, 'Please enter a valid URL']
  },
  affiliateUrl: {
    type: String,
    required: [true, 'Affiliate URL is required'],
    match: [/^https?:\/\/.+/i, 'Please enter a valid URL']
  },
  platform: {
    type: String,
    required: [true, 'Platform is required'],
    enum: ['shopee', 'lazada', 'tiki', 'amazon', 'etsy', 'shopify', 'other'],
    lowercase: true
  },
  brand: {
    type: String,
    trim: true
  },
  category: {
    type: String,
    trim: true,
    lowercase: true
  },
  categories: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  inStock: {
    type: Boolean,
    default: true
  },
  rating: {
    type: Number,
    min: 0,
    max: 5,
    default: 0
  },
  numReviews: {
    type: Number,
    default: 0
  },
  clicks: {
    type: Number,
    default: 0
  },
  status: {
    type: String,
    enum: ['active', 'draft', 'archived'],
    default: 'active'
  },
  creatorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  videoIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Video'
  }],
  setIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ProductSet'
  }],
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes for better query performance
productSchema.index({ creatorId: 1 });
productSchema.index({ category: 1 });
productSchema.index({ platform: 1 });
productSchema.index({ tags: 1 });
productSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Product', productSchema);