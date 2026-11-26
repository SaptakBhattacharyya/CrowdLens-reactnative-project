import * as Location from 'expo-location';

// Request foreground location permission and retrieve GPS coordinates + readable locality label.
export async function requestAndGetCurrentLocation() {
  const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();

  if (status !== 'granted') {
    return { granted: false, canAskAgain, latitude: null, longitude: null, label: null };
  }

  let position = null;
  try {
    position = await Promise.race([
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      new Promise((_, reject) => setTimeout(() => reject(new Error('GPS timeout')), 7000)),
    ]);
  } catch {
    // Fall back to recent cached Android location when indoors or GPS lock is slow
    position = await Location.getLastKnownPositionAsync({ maxAge: 600000 });
  }

  if (!position?.coords) {
    return { granted: false, canAskAgain: true, latitude: null, longitude: null, label: null };
  }

  const { latitude, longitude } = position.coords;
  let label = 'Current Location (GPS)';

  try {
    const geocodes = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (geocodes && geocodes.length > 0) {
      const place = geocodes[0];
      const parts = [place.district || place.subregion || place.name, place.city || place.region].filter(Boolean);
      if (parts.length > 0) label = [...new Set(parts)].join(', ');
    }
  } catch {
    // Keep default GPS label if reverse geocoding is unavailable
  }

  return { granted: true, canAskAgain: true, latitude, longitude, label };
}
