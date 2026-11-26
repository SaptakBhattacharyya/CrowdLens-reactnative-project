import * as Location from 'expo-location';

// Request foreground location permission and retrieve current GPS coordinates + readable area label.
export async function requestAndGetCurrentLocation() {
  const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();

  if (status !== 'granted') {
    return { granted: false, canAskAgain, latitude: null, longitude: null, label: null };
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  const { latitude, longitude } = position.coords;
  let label = 'Current Location (GPS)';

  try {
    const geocodes = await Location.reverseGeocodeAsync({ latitude, longitude });
    if (geocodes && geocodes.length > 0) {
      const place = geocodes[0];
      const parts = [place.district || place.subregion || place.name, place.city].filter(Boolean);
      if (parts.length > 0) label = parts.join(', ');
    }
  } catch {
    // Keep default GPS label if reverse geocoding is unavailable
  }

  return { granted: true, canAskAgain: true, latitude, longitude, label };
}
