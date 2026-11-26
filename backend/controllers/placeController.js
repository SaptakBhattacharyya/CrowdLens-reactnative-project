const Place = require('../models/Place');
const { recalculatePlaceCrowd } = require('../services/crowdService');
const { getPlaceHistoryAndPredictions } = require('../services/predictionService');
const {
  getSmartAlternatives,
  getDistanceKm,
} = require('../services/recommendationService');

// Attach optional distanceKm when user coordinates are passed via query params
function withOptionalDistance(placeDoc, lat, lng) {
  const obj = placeDoc.toObject ? placeDoc.toObject() : placeDoc;
  if (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Array.isArray(obj.location?.coordinates)
  ) {
    const [placeLng, placeLat] = obj.location.coordinates;
    obj.distanceKm = Number(getDistanceKm(lng, lat, placeLng, placeLat).toFixed(2));
  }
  return obj;
}

// GET /api/places
async function getPlaces(req, res, next) {
  try {
    const { search, category, lat, lng, limit = 50 } = req.query;
    const filter = {};

    if (category && category !== 'all') {
      filter.category = category;
    }

    if (search && search.trim()) {
      const escaped = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$or = [{ name: regex }, { address: regex }];
    }

    const parsedLimit = Math.min(100, Math.max(1, Number(limit) || 50));
    const places = await Place.find(filter)
      .sort({ lastReportedAt: -1, createdAt: -1 })
      .limit(parsedLimit);

    const parsedLat = lat !== undefined ? Number(lat) : NaN;
    const parsedLng = lng !== undefined ? Number(lng) : NaN;

    const results = places.map((p) => withOptionalDistance(p, parsedLat, parsedLng));

    res.json({
      success: true,
      count: results.length,
      places: results,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/places/nearby?lat=...&lng=...&radiusKm=...&category=...
async function getNearbyPlaces(req, res, next) {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const radiusKm = Math.min(50, Math.max(0.5, Number(req.query.radiusKm) || 10));
    const { category } = req.query;

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({
        success: false,
        message: 'Valid numeric lat and lng query parameters are required.',
      });
    }

    const query = {
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: radiusKm * 1000,
        },
      },
    };

    if (category && category !== 'all') {
      query.category = category;
    }

    const places = await Place.find(query).limit(50);
    const results = places.map((p) => withOptionalDistance(p, lat, lng));

    res.json({
      success: true,
      count: results.length,
      places: results,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/places/:id
async function getPlaceById(req, res, next) {
  try {
    const place = await Place.findById(req.params.id);
    if (!place) {
      return res.status(404).json({
        success: false,
        message: 'Place not found.',
      });
    }

    const parsedLat = req.query.lat !== undefined ? Number(req.query.lat) : NaN;
    const parsedLng = req.query.lng !== undefined ? Number(req.query.lng) : NaN;

    res.json({
      success: true,
      place: withOptionalDistance(place, parsedLat, parsedLng),
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/places/:id/crowd
async function getPlaceCrowd(req, res, next) {
  try {
    const place = await Place.findById(req.params.id);
    if (!place) {
      return res.status(404).json({
        success: false,
        message: 'Place not found.',
      });
    }

    const crowd = await recalculatePlaceCrowd(place._id);
    res.json({
      success: true,
      crowd,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/places/:id/history
async function getPlaceHistory(req, res, next) {
  try {
    const place = await Place.findById(req.params.id);
    if (!place) {
      return res.status(404).json({
        success: false,
        message: 'Place not found.',
      });
    }

    const historyData = await getPlaceHistoryAndPredictions(place._id);
    res.json({
      success: true,
      hourlyHistory: historyData.hourlyHistory,
      busiestHours: historyData.busiestHours,
      hasEnoughHistory: historyData.hasEnoughHistory,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/places/:id/prediction
async function getPlacePrediction(req, res, next) {
  try {
    const place = await Place.findById(req.params.id);
    if (!place) {
      return res.status(404).json({
        success: false,
        message: 'Place not found.',
      });
    }

    const day =
      req.query.day !== undefined ? Number(req.query.day) : new Date().getDay();
    const predictionData = await getPlaceHistoryAndPredictions(place._id, day);

    res.json({
      success: true,
      isEstimate: predictionData.isEstimate,
      disclaimer: predictionData.disclaimer,
      hasEnoughHistory: predictionData.hasEnoughHistory,
      predictions: predictionData.predictions,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/places/:id/alternatives
async function getPlaceAlternatives(req, res, next) {
  try {
    const place = await Place.findById(req.params.id);
    if (!place) {
      return res.status(404).json({
        success: false,
        message: 'Place not found.',
      });
    }

    const alternatives = await getSmartAlternatives(place);
    res.json({
      success: true,
      count: alternatives.length,
      alternatives,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getPlaces,
  getNearbyPlaces,
  getPlaceById,
  getPlaceCrowd,
  getPlaceHistory,
  getPlacePrediction,
  getPlaceAlternatives,
};
