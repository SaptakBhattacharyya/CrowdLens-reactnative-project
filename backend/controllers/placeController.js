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

const inflightBootstraps = new Map();
const completedBootstraps = new Set();

async function fetchNominatimCategory(queryText, lat, lng) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 5000);
  try {
    const delta = 0.07; // ~7-8 km bounding box
    const viewbox = `${lng - delta},${lat + delta},${lng + delta},${lat - delta}`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&q=${encodeURIComponent(queryText)}&limit=6&viewbox=${viewbox}&bounded=1`;
    const res = await fetch(url, {
      headers: { 'User-Agent': 'CrowdLensApp/1.0' },
      signal: controller.signal,
    });
    if (!res.ok) return [];
    const data = await res.json();
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

// Automatically populates real local venues around a new GPS region when MongoDB has none nearby.
async function bootstrapAreaFromOsm(lat, lng) {
  const areaKey = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  if (completedBootstraps.has(areaKey)) return;
  if (inflightBootstraps.has(areaKey)) return inflightBootstraps.get(areaKey);

  const task = (async () => {
    try {
      const queries = [
        { q: 'gym', fallbackCategory: 'gym' },
        { q: 'market', fallbackCategory: 'shopping_mall' },
        { q: 'cafe', fallbackCategory: 'cafe' },
        { q: 'restaurant', fallbackCategory: 'restaurant' },
        { q: 'hospital', fallbackCategory: 'hospital' },
      ];

      const allLists = [];
      for (const item of queries) {
        const items = await fetchNominatimCategory(item.q, lat, lng);
        allLists.push({ items, fallbackCategory: item.fallbackCategory });
      }

      for (const group of allLists) {
        for (const item of group.items) {
          const itemLat = Number(item.lat);
          const itemLng = Number(item.lon);
          const rawName = (item.name || item.display_name?.split(',')[0] || '').trim();
          if (!rawName || !Number.isFinite(itemLat) || !Number.isFinite(itemLng)) continue;

          const addrParts = item.display_name?.split(',').slice(1, 4).map((s) => s.trim()).filter(Boolean) || [];
          const address = addrParts.join(', ') || item.display_name || 'Local area';
          const escaped = rawName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

          const duplicate = await Place.findOne({
            name: new RegExp(`^${escaped}$`, 'i'),
            location: {
              $near: {
                $geometry: { type: 'Point', coordinates: [itemLng, itemLat] },
                $maxDistance: 150,
              },
            },
          });

          if (!duplicate) {
            await Place.create({
              name: rawName.slice(0, 120),
              category: mapOsmToCategory(item.class, item.type, group.fallbackCategory),
              address: address.slice(0, 240),
              location: { type: 'Point', coordinates: [itemLng, itemLat] },
            }).catch(() => {});
          }
        }
      }
      completedBootstraps.add(areaKey);
    } finally {
      inflightBootstraps.delete(areaKey);
    }
  })();

  inflightBootstraps.set(areaKey, task);
  return task;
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

    const buildQuery = (cat) => {
      const q = {
        location: {
          $near: {
            $geometry: { type: 'Point', coordinates: [lng, lat] },
            $maxDistance: radiusKm * 1000,
          },
        },
      };
      if (cat && cat !== 'all') q.category = cat;
      return q;
    };

    let places = await Place.find(buildQuery(category)).limit(50);

    // If this GPS locality has no places in CrowdLens yet, auto-import local OSM gyms, markets, cafes, etc.
    if (places.length === 0) {
      const anyNearby = await Place.find(buildQuery('all')).limit(1);
      if (anyNearby.length === 0) {
        await bootstrapAreaFromOsm(lat, lng);
        places = await Place.find(buildQuery(category)).limit(50);
      }
    }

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

function mapOsmToCategory(osmClass, osmType, fallback = 'other') {
  const key = `${osmClass || ''}:${osmType || ''}`.toLowerCase();
  if (key.includes('fitness') || key.includes('gym') || key.includes('sports_centre')) return 'gym';
  if (key.includes('cafe') || key.includes('coffee')) return 'cafe';
  if (key.includes('restaurant') || key.includes('fast_food') || key.includes('food_court')) return 'restaurant';
  if (key.includes('hospital') || key.includes('clinic') || key.includes('pharmacy')) return 'hospital';
  if (key.includes('library')) return 'library';
  if (key.includes('school') || key.includes('college') || key.includes('university')) return 'education';
  if (key.includes('station') || key.includes('bus') || key.includes('metro') || key.includes('subway')) return 'transit';
  if (key.includes('mall') || key.includes('marketplace') || key.includes('supermarket') || key.includes('department_store') || key.includes('shop')) return 'shopping_mall';
  return fallback;
}

// POST /api/places
async function createPlace(req, res, next) {
  try {
    const { name, category, address, description = '', latitude, longitude } = req.body;
    const lat = Number(latitude);
    const lng = Number(longitude);

    // Return existing place if the same venue name already exists within 150m
    const escaped = name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const existing = await Place.findOne({
      name: new RegExp(`^${escaped}$`, 'i'),
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: [lng, lat] },
          $maxDistance: 150,
        },
      },
    });

    if (existing) {
      return res.json({
        success: true,
        alreadyExists: true,
        place: withOptionalDistance(existing, lat, lng),
      });
    }

    const place = await Place.create({
      name: name.trim(),
      category,
      address: address.trim(),
      description: description.trim(),
      location: {
        type: 'Point',
        coordinates: [lng, lat],
      },
    });

    res.status(201).json({
      success: true,
      place: withOptionalDistance(place, lat, lng),
    });
  } catch (error) {
    next(error);
  }
}

// GET /api/places/search-external?q=...&lat=...&lng=...
async function searchExternalPlaces(req, res) {
  const q = (req.query.q || '').trim();
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);

  if (!q || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({
      success: false,
      message: 'Query text (q) and valid numeric lat/lng are required.',
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    // Bounded ~10km box around user location using free OpenStreetMap Nominatim
    const delta = 0.09;
    const viewbox = `${lng - delta},${lat + delta},${lng + delta},${lat - delta}`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&q=${encodeURIComponent(q)}&limit=10&viewbox=${viewbox}&bounded=1`;

    const response = await fetch(url, {
      headers: { 'User-Agent': 'CrowdLensApp/1.0' },
      signal: controller.signal,
    });

    if (!response.ok) {
      return res.json({ success: true, results: [], fallbackNote: 'Live map search temporarily busy; you can add the place manually.' });
    }

    const raw = await response.json();
    const results = (Array.isArray(raw) ? raw : []).map((item) => {
      const itemLat = Number(item.lat);
      const itemLng = Number(item.lon);
      const shortName = item.name || item.display_name?.split(',')[0] || q;
      const addrParts = item.display_name?.split(',').slice(1, 4).map((s) => s.trim()).filter(Boolean) || [];

      return {
        externalId: String(item.place_id),
        name: shortName,
        address: addrParts.join(', ') || item.display_name || 'Local area',
        category: mapOsmToCategory(item.class, item.type),
        latitude: itemLat,
        longitude: itemLng,
        distanceKm: Number(getDistanceKm(lng, lat, itemLng, itemLat).toFixed(2)),
      };
    });

    res.json({ success: true, results });
  } catch {
    res.json({ success: true, results: [], fallbackNote: 'Could not reach OpenStreetMap search; you can add the place manually.' });
  } finally {
    clearTimeout(timeout);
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
  createPlace,
  searchExternalPlaces,
};
