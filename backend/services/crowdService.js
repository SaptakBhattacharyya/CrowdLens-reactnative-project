const CrowdReport = require('../models/CrowdReport');
const Place = require('../models/Place');

// Map numeric scores back to CrowdLens status categories
function scoreToCategory(score) {
  if (score < 1.5) return 'quiet';
  if (score < 2.5) return 'moderate';
  if (score < 3.5) return 'busy';
  return 'packed';
}

// Estimate crowd percentage (0-100) only when enough recent data exists
function scoreToPercentage(score) {
  const normalized = ((score - 1) / 3) * 75 + 20;
  return Math.min(98, Math.max(15, Math.round(normalized)));
}

// Determine confidence from report count, agreement (low spread), and freshness
function calculateConfidence(reports, newestAgeMinutes) {
  if (reports.length < 2) return 'Insufficient';

  const scores = reports.map((r) => r.crowdScore);
  const mean = scores.reduce((sum, s) => sum + s, 0) / scores.length;
  const variance =
    scores.reduce((sum, s) => sum + Math.pow(s - mean, 2), 0) / scores.length;
  const stdDev = Math.sqrt(variance);

  // High confidence: several agreeing recent reports
  if (reports.length >= 5 && stdDev <= 0.75 && newestAgeMinutes <= 45) {
    return 'High';
  }
  if (reports.length >= 3 && stdDev <= 1.0 && newestAgeMinutes <= 75) {
    return 'Medium';
  }
  return 'Low';
}

// Pick the most frequent recent waiting time reported for a place
function getRepresentativeWaitTime(reports) {
  const counts = {};
  for (const report of reports) {
    counts[report.waitingTime] = (counts[report.waitingTime] || 0) + 1;
  }

  let topWait = reports[0].waitingTime;
  let topCount = 0;
  for (const [label, count] of Object.entries(counts)) {
    if (count > topCount) {
      topWait = label;
      topCount = count;
    }
  }
  return topWait;
}

/**
 * Pure calculation helper for CrowdLens time-weighted aggregation.
 * - Reports older than `validityMinutes` are excluded before calling this.
 * - Minimum 2 recent reports are required so one outlier never sets venue status.
 */
function computeCrowdMetrics(recentReports, nowMs = Date.now(), validityMinutes = 120) {
  const minReportsRequired = 2;

  if (!recentReports || recentReports.length < minReportsRequired) {
    return {
      hasEnoughData: false,
      message: 'Not enough recent reports to determine crowd conditions.',
      averageCrowdLevel: null,
      currentCrowdStatus: 'unknown',
      crowdPercentage: null,
      estimatedWaitTime: null,
      recentReportsCount: recentReports ? recentReports.length : 0,
      confidence: 'Insufficient',
      lastReportedAt: recentReports?.[0]?.createdAt || null,
    };
  }

  // Time-based decay weighting: fresh reports weigh ~1.0, older fade toward 0.2
  let weightedSum = 0;
  let totalWeight = 0;

  for (const report of recentReports) {
    const ageMinutes = Math.max(0, (nowMs - new Date(report.createdAt).getTime()) / 60000);
    const weight = Math.max(0.2, 1 - ageMinutes / validityMinutes);
    weightedSum += report.crowdScore * weight;
    totalWeight += weight;
  }

  const averageScore = Number((weightedSum / totalWeight).toFixed(2));
  const status = scoreToCategory(averageScore);
  const crowdPercentage = scoreToPercentage(averageScore);
  const newestAgeMinutes = (nowMs - new Date(recentReports[0].createdAt).getTime()) / 60000;
  const confidence = calculateConfidence(recentReports, newestAgeMinutes);
  const estimatedWaitTime = getRepresentativeWaitTime(recentReports);
  const lastReportedAt = recentReports[0].createdAt;

  return {
    hasEnoughData: true,
    averageCrowdLevel: averageScore,
    currentCrowdStatus: status,
    crowdPercentage,
    estimatedWaitTime,
    recentReportsCount: recentReports.length,
    confidence,
    lastReportedAt,
  };
}

/**
 * Recalculates a place's live crowd status using time-weighted recent reports.
 * - Reports older than `CROWD_VALIDITY_MINUTES` (default 120 min) are ignored.
 */
async function recalculatePlaceCrowd(placeId) {
  const validityMinutes = Number(process.env.CROWD_VALIDITY_MINUTES) || 120;
  const cutoffDate = new Date(Date.now() - validityMinutes * 60 * 1000);

  const recentReports = await CrowdReport.find({
    placeId,
    createdAt: { $gte: cutoffDate },
  }).sort({ createdAt: -1 });

  const metrics = computeCrowdMetrics(recentReports, Date.now(), validityMinutes);

  const updatedPlace = await Place.findByIdAndUpdate(
    placeId,
    {
      averageCrowdLevel: metrics.averageCrowdLevel,
      currentCrowdStatus: metrics.currentCrowdStatus,
      crowdPercentage: metrics.crowdPercentage,
      estimatedWaitTime: metrics.estimatedWaitTime,
      recentReportsCount: metrics.recentReportsCount,
      confidence: metrics.confidence,
      lastReportedAt: metrics.lastReportedAt,
    },
    { new: true }
  );

  return { place: updatedPlace, ...metrics };
}

module.exports = { recalculatePlaceCrowd, computeCrowdMetrics, scoreToCategory };
