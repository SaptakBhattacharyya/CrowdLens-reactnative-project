const CrowdReport = require('../models/CrowdReport');
const Place = require('../models/Place');
const User = require('../models/User');
const { recalculatePlaceCrowd } = require('../services/crowdService');
const { emitPlaceCrowdUpdate } = require('../sockets/socket');

const CROWD_SCORE_MAP = { quiet: 1, moderate: 2, busy: 3, packed: 4 };

// POST /api/reports
async function submitReport(req, res, next) {
  try {
    const { placeId, crowdLevel, waitingTime } = req.body;
    const userId = req.user._id;

    const place = await Place.findById(placeId);
    if (!place) {
      return res.status(404).json({
        success: false,
        message: 'Selected place does not exist.',
      });
    }

    // Prevent duplicate report for the same place within 5 minutes
    const cooldownCutoff = new Date(Date.now() - 5 * 60 * 1000);
    const recentDuplicate = await CrowdReport.findOne({
      userId,
      placeId,
      createdAt: { $gte: cooldownCutoff },
    });

    if (recentDuplicate) {
      return res.status(429).json({
        success: false,
        message:
          'You already submitted a report for this place recently. Please wait 5 minutes.',
      });
    }

    // Prevent excessive submissions overall (hourly cap)
    const hourCutoff = new Date(Date.now() - 60 * 60 * 1000);
    const hourlyCount = await CrowdReport.countDocuments({
      userId,
      createdAt: { $gte: hourCutoff },
    });

    if (hourlyCount >= 12) {
      return res.status(429).json({
        success: false,
        message: 'Hourly report limit reached. Please try again later.',
      });
    }

    // Award points fairly (max 60 rewarded points per hour to discourage farming)
    const pointsAwarded = hourlyCount < 6 ? 10 : 0;

    const report = await CrowdReport.create({
      userId,
      placeId,
      crowdLevel,
      crowdScore: CROWD_SCORE_MAP[crowdLevel],
      waitingTime,
      pointsAwarded,
    });

    const crowdSummary = await recalculatePlaceCrowd(placeId);

    await User.findByIdAndUpdate(userId, {
      $inc: {
        reputation: pointsAwarded,
        reportsSubmitted: 1,
        helpfulContributions: pointsAwarded > 0 ? 1 : 0,
      },
    });

    // Notify everyone currently viewing this place room via Socket.io
    const io = req.app.get('io');
    emitPlaceCrowdUpdate(io, String(placeId), {
      placeId: String(placeId),
      averageCrowdLevel: crowdSummary.averageCrowdLevel,
      currentCrowdStatus: crowdSummary.currentCrowdStatus,
      crowdPercentage: crowdSummary.crowdPercentage,
      estimatedWaitTime: crowdSummary.estimatedWaitTime,
      recentReportsCount: crowdSummary.recentReportsCount,
      confidence: crowdSummary.confidence,
      lastReportedAt: crowdSummary.lastReportedAt,
    });

    res.status(201).json({
      success: true,
      message: 'Crowd report submitted successfully.',
      report,
      place: crowdSummary.place,
      pointsAwarded,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/reports/my-reports
async function getMyReports(req, res, next) {
  try {
    const reports = await CrowdReport.find({ userId: req.user._id })
      .populate('placeId', 'name category address currentCrowdStatus')
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({
      success: true,
      count: reports.length,
      reports,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/reports/place/:placeId
async function getPlaceReports(req, res, next) {
  try {
    const reports = await CrowdReport.find({ placeId: req.params.placeId })
      .populate('userId', 'name')
      .sort({ createdAt: -1 })
      .limit(30);

    res.json({
      success: true,
      count: reports.length,
      reports,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { submitReport, getMyReports, getPlaceReports };
