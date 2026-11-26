const mongoose = require('mongoose');

const savedPlaceSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    placeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Place', required: true },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Prevent duplicate bookmarks for the same user and place
savedPlaceSchema.index({ userId: 1, placeId: 1 }, { unique: true });

module.exports = mongoose.model('SavedPlace', savedPlaceSchema);
