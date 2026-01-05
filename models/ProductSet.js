const mongoose = require('mongoose');

const productSetSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Set name is required'],
    trim: true,
    maxlength: [100, 'Set name cannot exceed 100 characters']
  },
  description: {
    type: String,
    maxlength: [500, 'Set description cannot exceed 500 characters']
  },
  coverImage: {
    type: String,
    match: [/^https?:\/\/.+/i, 'Please enter a valid URL']
  },
  thumbnail: {
    type: String,
    required: [true, 'Set thumbnail is required'],
    match: [/^https?:\/\/.+/i, 'Please enter a valid URL']
  },
  productIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product'
  }],
  videoIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Video'
  }],
  creatorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  category: {
    type: String,
    trim: true,
    lowercase: true
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  price: {
    type: Number,
    default: 0,
    min: [0, 'Price cannot be negative']
  },
  status: {
    type: String,
    enum: ['active', 'draft', 'archived'],
    default: 'active'
  },
  views: {
    type: Number,
    default: 0
  },
  clicks: {
    type: Number,
    default: 0
  },
  sortOrder: {
    type: Number,
    default: 0
  },
  isFeatured: {
    type: Boolean,
    default: false
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes for better query performance
productSetSchema.index({ creatorId: 1 });
productSetSchema.index({ category: 1 });
productSetSchema.index({ createdAt: -1 });

module.exports = mongoose.model('ProductSet', productSetSchema);