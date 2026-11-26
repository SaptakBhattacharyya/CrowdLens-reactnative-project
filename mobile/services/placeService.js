import { apiRequest } from './api';
import { normalizePlace } from '../utils/crowdHelpers';

export async function fetchPlaces({ search, category, lat, lng } = {}) {
  const params = new URLSearchParams();
  if (search) params.append('search', search);
  if (category && category !== 'all') params.append('category', category);
  if (typeof lat === 'number' && typeof lng === 'number') {
    params.append('lat', String(lat));
    params.append('lng', String(lng));
  }
  const qs = params.toString();
  const data = await apiRequest(`/places${qs ? `?${qs}` : ''}`);
  return (data.places || []).map(normalizePlace);
}

export async function fetchNearbyPlaces({ lat, lng, radiusKm = 15, category } = {}) {
  const params = new URLSearchParams({ lat: String(lat), lng: String(lng), radiusKm: String(radiusKm) });
  if (category && category !== 'all') params.append('category', category);
  const data = await apiRequest(`/places/nearby?${params.toString()}`);
  return (data.places || []).map(normalizePlace);
}

export async function fetchPlaceDetails(placeId, { lat, lng } = {}) {
  const qs = typeof lat === 'number' && typeof lng === 'number' ? `?lat=${lat}&lng=${lng}` : '';
  const data = await apiRequest(`/places/${placeId}${qs}`);
  return normalizePlace(data.place);
}

export async function fetchPlaceCrowd(placeId) {
  const data = await apiRequest(`/places/${placeId}/crowd`);
  return data.crowd;
}

export async function fetchPlaceHistory(placeId) {
  return apiRequest(`/places/${placeId}/history`);
}

export async function fetchPlacePrediction(placeId) {
  return apiRequest(`/places/${placeId}/prediction`);
}

export async function fetchPlaceAlternatives(placeId) {
  const data = await apiRequest(`/places/${placeId}/alternatives`);
  return (data.alternatives || []).map(normalizePlace);
}

export async function fetchSavedPlaces() {
  const data = await apiRequest('/saved-places', { requiresAuth: true });
  return (data.places || []).map(normalizePlace);
}

export async function addSavedPlace(placeId) {
  return apiRequest(`/saved-places/${placeId}`, { method: 'POST', requiresAuth: true });
}

export async function removeSavedPlace(placeId) {
  return apiRequest(`/saved-places/${placeId}`, { method: 'DELETE', requiresAuth: true });
}

export async function createPlace({ name, category, address, description = '', latitude, longitude }) {
  const data = await apiRequest('/places', {
    method: 'POST',
    requiresAuth: true,
    body: { name, category, address, description, latitude, longitude },
  });
  return normalizePlace(data.place);
}

export async function searchExternalPlaces({ query, lat, lng }) {
  const params = new URLSearchParams({ q: query, lat: String(lat), lng: String(lng) });
  const data = await apiRequest(`/places/search-external?${params.toString()}`, { requiresAuth: true });
  return { results: data.results || [], fallbackNote: data.fallbackNote || '' };
}
