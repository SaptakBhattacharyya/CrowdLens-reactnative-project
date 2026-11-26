const Place = require('../models/Place');

// Haversine distance in kilometers between [lng1, lat1] and [lng2, lat2]
function getDistanceKm(lon1, lat1, lon2, lat2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

/**
 * Recommends nearby alternatives in the same category that have live crowd data
 * and are less crowded than the selected place.
 */
async function getSmartAlternatives(place, maxDistanceKm = 10, limit = 5) {
  if (!place || !place.location?.coordinates) {
    return [];
  }

  const [lng, lat] = place.location.coordinates;

  const candidates = await Place.find({
    _id: { $ne: place._id },
    category: place.category,
    currentCrowdStatus: { $in: ['quiet', 'moderate', 'busy'] },
    location: {
      $near: {
        $geometry: { type: 'Point', coordinates: [lng, lat] },
        $maxDistance: maxDistanceKm * 1000,
      },
    },
  }).limit(20);

  const selectedScore = place.averageCrowdLevel ?? 4;

  return candidates
    .map((candidate) => {
      const [candLng, candLat] = candidate.location.coordinates;
      const distanceKm = Number(getDistanceKm(lng, lat, candLng, candLat).toFixed(2));
      return {
        ...candidate.toObject(),
        distanceKm,
      };
    })
    .filter((candidate) => {
      const candScore = candidate.averageCrowdLevel ?? 4;
      return selectedScore > 1.5 ? candScore < selectedScore : candScore <= 2.0;
    })
    .sort((a, b) => {
      const scoreDiff = (a.averageCrowdLevel ?? 4) - (b.averageCrowdLevel ?? 4);
      if (Math.abs(scoreDiff) > 0.25) return scoreDiff;
      return a.distanceKm - b.distanceKm;
    })
    .slice(0, limit);
}

module.exports = { getSmartAlternatives, getDistanceKm };
