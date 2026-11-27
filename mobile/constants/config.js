import Constants from 'expo-constants';

export const APP_INFO = { name: 'CrowdLens', tagline: 'Know Before You Go.', version: '1.0.0' };

// Resolve API host automatically for Expo Go on physical devices, or fall back to Android emulator localhost.
function resolveBaseUrls() {
  if (process.env.EXPO_PUBLIC_API_URL) {
    const api = process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');
    const socket = (process.env.EXPO_PUBLIC_SOCKET_URL || api.replace(/\/api$/, '')).replace(/\/$/, '');
    return { baseUrl: api, socketUrl: socket };
  }

  const hostUri = Constants.expoConfig?.hostUri || Constants.manifest2?.extra?.expoGo?.debuggerHost;
  if (hostUri) {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return { baseUrl: `http://${host}:5000/api`, socketUrl: `http://${host}:5000` };
    }
  }

  return {
    baseUrl: 'https://crowdlens-reactnative-project.onrender.com/api',
    socketUrl: 'https://crowdlens-reactnative-project.onrender.com',
  };
}

const resolved = resolveBaseUrls();

export const API_CONFIG = {
  baseUrl: resolved.baseUrl,
  socketUrl: resolved.socketUrl,
  timeoutMs: 65000,
};

export const PLACE_CATEGORIES = [
  { id: 'all', label: 'All Places', icon: 'LayoutGrid' },
  { id: 'restaurant', label: 'Restaurants', icon: 'Utensils' },
  { id: 'cafe', label: 'Cafes', icon: 'Coffee' },
  { id: 'gym', label: 'Gyms', icon: 'Dumbbell' },
  { id: 'library', label: 'Libraries', icon: 'BookOpen' },
  { id: 'hospital', label: 'Hospitals', icon: 'Cross' },
  { id: 'shopping_mall', label: 'Shopping Malls', icon: 'ShoppingBag' },
  { id: 'education', label: 'Educational', icon: 'GraduationCap' },
  { id: 'transit', label: 'Public Transport', icon: 'TrainFront' },
  { id: 'other', label: 'Other Places', icon: 'MapPin' },
];

export const CROWD_LEVELS = [
  { id: 'quiet', label: 'Quiet', score: 1, hint: 'Plenty of space available' },
  { id: 'moderate', label: 'Moderate', score: 2, hint: 'Steady activity, short wait' },
  { id: 'busy', label: 'Busy', score: 3, hint: 'Crowded, moderate wait' },
  { id: 'packed', label: 'Packed', score: 4, hint: 'Full capacity, long delays' },
];

export const WAIT_TIME_OPTIONS = [
  { id: 'none', label: 'No waiting', minutes: 0 },
  { id: 'under_5', label: 'Under 5 minutes', minutes: 3 },
  { id: '5_to_15', label: '5–15 minutes', minutes: 10 },
  { id: '15_to_30', label: '15–30 minutes', minutes: 22 },
  { id: 'over_30', label: 'More than 30 minutes', minutes: 35 },
];

export const FALLBACK_MANUAL_LOCATIONS = [
  { id: 'indiranagar', label: 'Indiranagar, Bengaluru', latitude: 12.9784, longitude: 77.6408 },
  { id: 'koramangala', label: 'Koramangala, Bengaluru', latitude: 12.9352, longitude: 77.6245 },
  { id: 'mg_road', label: 'MG Road, Bengaluru', latitude: 12.9756, longitude: 77.6066 },
];
