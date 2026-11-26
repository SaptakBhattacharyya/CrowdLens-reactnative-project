const CrowdReport = require('../models/CrowdReport');

function getTier(reputation = 0) {
  if (reputation >= 500) return 'City Pulse Lead';
  if (reputation >= 200) return 'Neighborhood Guide';
  if (reputation >= 60) return 'Active Spotter';
  return 'Local Scout';
}

// GET /api/activity/summary
async function getActivitySummary(req, res, next) {
  try {
    const recentReports = await CrowdReport.find({ userId: req.user._id })
      .populate('placeId', 'name category')
      .sort({ createdAt: -1 })
      .limit(20);

    res.json({
      success: true,
      summary: {
        reputation: req.user.reputation,
        reportsSubmitted: req.user.reportsSubmitted,
        helpfulContributions: req.user.helpfulContributions,
        contributionTier: getTier(req.user.reputation),
      },
      recentReports,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { getActivitySummary };
