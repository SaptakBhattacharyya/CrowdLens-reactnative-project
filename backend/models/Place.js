const mongoose = require('mongoose');

const PLACE_CATEGORIES = [
  'restaurant',
  'cafe',
  'gym',
  'library',
  'hospital',
  'shopping_mall',
  'education',
  'transit',
  'other',
];

const CROWD_STATUSES = ['quiet', 'moderate', 'busy', 'packed', 'unknown'];

const placeSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Place name is required'], trim: true, maxlength: 120 },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: PLACE_CATEGORIES,
      index: true,
    },
    description: { type: String, default: '', trim: true, maxlength: 500 },
    address: { type: String, required: [true, 'Address is required'], trim: true, maxlength: 240 },
    // GeoJSON Point: coordinates MUST be [longitude, latitude]
    location: {
      type: { type: String, enum: ['Point'], default: 'Point', required: true },
      coordinates: {
        type: [Number],
        required: [true, 'Location coordinates [longitude, latitude] are required'],
        validate: {
          validator: (coords) =>
            Array.isArray(coords) &&
            coords.length === 2 &&
            coords[0] >= -180 &&
            coords[0] <= 180 &&
            coords[1] >= -90 &&
            coords[1] <= 90,
          message: 'Coordinates must be [longitude, latitude]',
        },
      },
    },
    averageCrowdLevel: { type: Number, default: null },
    currentCrowdStatus: { type: String, enum: CROWD_STATUSES, default: 'unknown' },
    crowdPercentage: { type: Number, default: null },
    estimatedWaitTime: { type: String, default: null },
    recentReportsCount: { type: Number, default: 0, min: 0 },
    confidence: {
      type: String,
      enum: ['High', 'Medium', 'Low', 'Insufficient'],
      default: 'Insufficient',
    },
    lastReportedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// Enables $near / $geoNear queries for nearby places
placeSchema.index({ location: '2dsphere' });
placeSchema.index({ name: 'text', address: 'text' });

module.exports = mongoose.model('Place', placeSchema);
module.exports.PLACE_CATEGORIES = PLACE_CATEGORIES;
module.exports.CROWD_STATUSES = CROWD_STATUSES;
