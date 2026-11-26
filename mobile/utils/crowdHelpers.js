import { CROWD_META } from '../constants/colors';
import { PLACE_CATEGORIES } from '../constants/config';

export function getCrowdMeta(status) {
  if (!status) return CROWD_META.unknown;
  return CROWD_META[String(status).toLowerCase()] || CROWD_META.unknown;
}

export function scoreToCrowdStatus(score) {
  if (typeof score !== 'number' || Number.isNaN(score)) return 'unknown';
  if (score < 1.5) return 'quiet';
  if (score < 2.5) return 'moderate';
  if (score < 3.5) return 'busy';
  return 'packed';
}

export function getCategoryLabel(categoryId) {
  const match = PLACE_CATEGORIES.find((cat) => cat.id === categoryId);
  return match ? match.label : 'Other Places';
}

export function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  if ([lat1, lon1, lat2, lon2].some((n) => typeof n !== 'number' || Number.isNaN(n))) return null;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

export function formatDistance(distanceKm) {
  if (typeof distanceKm !== 'number' || Number.isNaN(distanceKm)) return 'Nearby';
  if (distanceKm < 1) return `${Math.round(distanceKm * 1000)} m`;
  return `${distanceKm.toFixed(1)} km`;
}

export function formatTimeAgo(isoDate) {
  if (!isoDate) return 'No recent updates';
  const timestamp = new Date(isoDate).getTime();
  if (Number.isNaN(timestamp)) return 'Recently';
  const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSeconds < 60) return 'Just now';
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${Math.floor(diffHours / 24)}d ago`;
}

export function getContributionLevel(reputation = 0) {
  if (reputation >= 500) return 'City Pulse Lead';
  if (reputation >= 200) return 'Neighborhood Guide';
  if (reputation >= 60) return 'Active Spotter';
  return 'Local Scout';
}

// Normalize MongoDB GeoJSON Place documents into consistent UI-friendly objects
export function normalizePlace(raw) {
  if (!raw) return null;
  const coords = raw.location?.coordinates;
  const longitude = Array.isArray(coords) ? coords[0] : raw.longitude;
  const latitude = Array.isArray(coords) ? coords[1] : raw.latitude;

  return {
    ...raw,
    id: String(raw._id || raw.id),
    latitude,
    longitude,
    recentReportsCount: raw.recentReportsCount ?? 0,
    currentCrowdStatus: raw.currentCrowdStatus || 'unknown',
    isTrending: (raw.recentReportsCount ?? 0) >= 3,
  };
}

// Normalize populated MongoDB CrowdReport documents for UI rendering
export function normalizeReport(raw) {
  if (!raw) return null;
  const placeObj = typeof raw.placeId === 'object' && raw.placeId !== null ? raw.placeId : null;
  return {
    id: String(raw._id || raw.id),
    placeId: String(placeObj?._id || raw.placeId || ''),
    placeName: placeObj?.name || raw.placeName || 'Place',
    category: placeObj?.category || raw.category || 'other',
    crowdLevel: raw.crowdLevel,
    waitingTime: raw.waitingTime,
    pointsAwarded: raw.pointsAwarded ?? 0,
    createdAt: raw.createdAt,
  };
}
