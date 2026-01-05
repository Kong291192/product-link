const mongoose = require('mongoose');

const videoSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Video title is required'],
    trim: true,
    maxlength: [200, 'Video title cannot exceed 200 characters']
  },
  description: {
    type: String,
    maxlength: [1000, 'Video description cannot exceed 1000 characters']
  },
  thumbnail: {
    type: String,
    required: [true, 'Video thumbnail is required'],
    match: [/^https?:\/\/.+/i, 'Please enter a valid URL']
  },
  videoUrl: {
    type: String,
    required: [true, 'Video URL is required'],
    match: [/^https?:\/\/.+/i, 'Please enter a valid URL']
  },
  embedUrl: {
    type: String,
    match: [/^https?:\/\/.+/i, 'Please enter a valid URL']
  },
  platform: {
    type: String,
    required: [true, 'Platform is required'],
    enum: ['tiktok', 'instagram', 'youtube', 'facebook', 'vimeo', 'other'],
    lowercase: true
  },
  duration: {
    type: String,
    match: [/^([0-9]+):([0-5][0-9])$/, 'Duration must be in MM:SS format']
  },
  views: {
    type: Number,
    default: 0
  },
  likes: {
    type: Number,
    default: 0
  },
  uploadDate: {
    type: Date
  },
  creatorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  products: [{
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    position: {
      type: Number,
      default: 0
    }
  }],
  setIds: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ProductSet'
  }],
  status: {
    type: String,
    enum: ['active', 'draft', 'archived'],
    default: 'active'
  },
  tags: [{
    type: String,
    trim: true,
    lowercase: true
  }],
  clicks: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes for better query performance
videoSchema.index({ creatorId: 1 });
videoSchema.index({ platform: 1 });
videoSchema.index({ tags: 1 });
videoSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Video', videoSchema);