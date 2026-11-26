const CrowdReport = require('../models/CrowdReport');
const { scoreToCategory } = require('./crowdService');

function formatHourLabel(hour24) {
  if (hour24 === 0) return '12 AM';
  if (hour24 < 12) return `${hour24} AM`;
  if (hour24 === 12) return '12 PM';
  return `${hour24 - 12} PM`;
}

/**
 * Generates historical hourly trends and day-of-week predictions from stored reports.
 * Clearly marks all predictions as historical estimates (not guaranteed).
 */
async function getPlaceHistoryAndPredictions(placeId, targetDayOfWeek = new Date().getDay()) {
  const reports = await CrowdReport.find({ placeId })
    .sort({ createdAt: -1 })
    .limit(500);

  if (reports.length < 4) {
    return {
      hasEnoughHistory: false,
      isEstimate: true,
      disclaimer: 'Insufficient historical reports to generate crowd predictions.',
      hourlyHistory: [],
      predictions: [],
      busiestHours: null,
    };
  }

  // Group all historical reports by hour of day for the Crowd History bar chart
  const hourBuckets = {};
  // Group reports matching the target day of week (or all days if day sample is sparse)
  const dayHourBuckets = {};

  for (const report of reports) {
    const dt = new Date(report.createdAt);
    const hour = dt.getHours();
    const day = dt.getDay();

    if (!hourBuckets[hour]) hourBuckets[hour] = [];
    hourBuckets[hour].push(report.crowdScore);

    if (day === targetDayOfWeek) {
      if (!dayHourBuckets[hour]) dayHourBuckets[hour] = [];
      dayHourBuckets[hour].push(report.crowdScore);
    }
  }

  const hourlyHistory = Object.keys(hourBuckets)
    .map(Number)
    .sort((a, b) => a - b)
    .map((hour) => {
      const scores = hourBuckets[hour];
      const avg = scores.reduce((sum, s) => sum + s, 0) / scores.length;
      return {
        hour: formatHourLabel(hour),
        hour24: hour,
        score: Number(avg.toFixed(2)),
        sampleCount: scores.length,
      };
    });

  // Identify busiest hour based on highest historical average
  let busiestHourItem = null;
  for (const item of hourlyHistory) {
    if (!busiestHourItem || item.score > busiestHourItem.score) {
      busiestHourItem = item;
    }
  }

  const sourceBuckets =
    Object.keys(dayHourBuckets).length >= 3 ? dayHourBuckets : hourBuckets;

  const predictions = Object.keys(sourceBuckets)
    .map(Number)
    .sort((a, b) => a - b)
    .filter((hour) => sourceBuckets[hour].length >= 1)
    .map((hour) => {
      const scores = sourceBuckets[hour];
      const avg = scores.reduce((sum, s) => sum + s, 0) / scores.length;
      return {
        time: formatHourLabel(hour),
        status: scoreToCategory(avg),
        estimatedScore: Number(avg.toFixed(2)),
        sampleCount: scores.length,
      };
    });

  const hasEnoughHistory = predictions.length >= 2;

  return {
    hasEnoughHistory,
    isEstimate: true,
    disclaimer: hasEnoughHistory
      ? 'Estimated from historical crowd patterns — not guaranteed.'
      : 'Insufficient historical reports to generate crowd predictions.',
    hourlyHistory,
    predictions: hasEnoughHistory ? predictions : [],
    busiestHours: hasEnoughHistory && busiestHourItem ? `Around ${busiestHourItem.hour}` : null,
  };
}

module.exports = { getPlaceHistoryAndPredictions };
