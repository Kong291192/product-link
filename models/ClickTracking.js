const mongoose = require('mongoose');

const clickTrackingSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  videoId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Video'
  },
  setId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ProductSet'
  },
  clickType: {
    type: String,
    required: [true, 'Click type is required'],
    enum: ['product', 'video', 'set', 'affiliate'],
    lowercase: true
  },
  source: {
    type: String,
    enum: ['mobile_web', 'desktop', 'ios_app', 'android_app', 'other'],
    default: 'web'
  },
  userAgent: {
    type: String
  },
  ip: {
    type: String
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  session: {
    type: String
  }
}, {
  timestamps: true
});

// Indexes for better query performance
clickTrackingSchema.index({ productId: 1, timestamp: 1 });
clickTrackingSchema.index({ videoId: 1 });
clickTrackingSchema.index({ userId: 1 });
clickTrackingSchema.index({ clickType: 1 });

module.exports = mongoose.model('ClickTracking', clickTrackingSchema);