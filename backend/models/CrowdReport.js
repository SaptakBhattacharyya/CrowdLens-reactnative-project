const mongoose = require('mongoose');

const WAIT_TIME_LABELS = [
  'No waiting',
  'Under 5 minutes',
  '5–15 minutes',
  '15–30 minutes',
  'More than 30 minutes',
];

const CROWD_LEVELS = ['quiet', 'moderate', 'busy', 'packed'];

const crowdReportSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    placeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Place', required: true, index: true },
    crowdLevel: { type: String, required: true, enum: CROWD_LEVELS },
    crowdScore: { type: Number, required: true, min: 1, max: 4 },
    waitingTime: { type: String, required: true, enum: WAIT_TIME_LABELS },
    pointsAwarded: { type: Number, default: 10, min: 0 },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

// Speeds up recent reports lookup per place and duplicate-check queries per user
crowdReportSchema.index({ placeId: 1, createdAt: -1 });
crowdReportSchema.index({ userId: 1, placeId: 1, createdAt: -1 });

module.exports = mongoose.model('CrowdReport', crowdReportSchema);
module.exports.WAIT_TIME_LABELS = WAIT_TIME_LABELS;
module.exports.CROWD_LEVELS = CROWD_LEVELS;
