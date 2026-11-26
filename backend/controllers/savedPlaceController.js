const Place = require('../models/Place');
const SavedPlace = require('../models/SavedPlace');

// POST /api/saved-places/:placeId
async function savePlace(req, res, next) {
  try {
    const { placeId } = req.params;
    const place = await Place.findById(placeId);

    if (!place) {
      return res.status(404).json({
        success: false,
        message: 'Place not found.',
      });
    }

    const existing = await SavedPlace.findOne({
      userId: req.user._id,
      placeId,
    });

    if (existing) {
      return res.json({
        success: true,
        message: 'Place is already saved.',
        savedPlace: existing,
      });
    }

    const savedPlace = await SavedPlace.create({
      userId: req.user._id,
      placeId,
    });

    res.status(201).json({
      success: true,
      message: 'Place saved.',
      savedPlace,
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/saved-places
async function getSavedPlaces(req, res, next) {
  try {
    const saved = await SavedPlace.find({ userId: req.user._id })
      .populate('placeId')
      .sort({ createdAt: -1 });

    const places = saved
      .map((item) => item.placeId)
      .filter(Boolean);

    res.json({
      success: true,
      count: places.length,
      places,
    });
  } catch (error) {
    next(error);
  }
}

// DELETE /api/saved-places/:placeId
async function removeSavedPlace(req, res, next) {
  try {
    await SavedPlace.findOneAndDelete({
      userId: req.user._id,
      placeId: req.params.placeId,
    });

    res.json({
      success: true,
      message: 'Removed from saved places.',
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { savePlace, getSavedPlaces, removeSavedPlace };
