import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { FALLBACK_MANUAL_LOCATIONS } from '../constants/config';
import { requestAndGetCurrentLocation } from '../services/locationService';
import { addSavedPlace, createPlace, fetchNearbyPlaces, fetchPlaces, fetchSavedPlaces, removeSavedPlace } from '../services/placeService';
import { fetchActivitySummary, submitCrowdReport } from '../services/reportService';
import { useAuthStore } from './authStore';

const RECENTLY_VIEWED_KEY = 'crowdlens_recently_viewed';
const SELECTED_LOCATION_KEY = 'crowdlens_selected_location';

export const useAppStore = create((set, get) => ({
  places: [],
  hasLoadedPlaces: false,
  isLoadingPlaces: false,
  placesError: '',

  savedPlaces: [],
  savedPlaceIds: [],

  recentlyViewedIds: [],
  myReports: [],
  activitySummary: { reputation: 0, reportsSubmitted: 0, helpfulContributions: 0, contributionTier: 'Local Scout' },
  isLoadingActivity: false,
  activityError: '',

  selectedLocation: FALLBACK_MANUAL_LOCATIONS[0],
  locationPermissionGranted: false,
  locationStatus: 'idle', // 'idle' | 'granted' | 'denied'
  locationMode: 'manual', // 'gps' | 'manual'
  isLocating: false,
  hasTriedGpsOnLaunch: false,
  preselectedReportPlaceId: null,
  focusedMapPlaceId: null,

  loadPreferences: async () => {
    try {
      const [recentRaw, locationRaw] = await Promise.all([
        AsyncStorage.getItem(RECENTLY_VIEWED_KEY),
        AsyncStorage.getItem(SELECTED_LOCATION_KEY),
      ]);
      const nextState = {};
      if (recentRaw) {
        const parsed = JSON.parse(recentRaw);
        if (Array.isArray(parsed)) nextState.recentlyViewedIds = parsed;
      }
      if (locationRaw) {
        const parsedLoc = JSON.parse(locationRaw);
        if (parsedLoc?.latitude && parsedLoc?.longitude) nextState.selectedLocation = parsedLoc;
      }
      if (Object.keys(nextState).length > 0) set(nextState);
    } catch {
      // Ignore invalid local cache
    }
  },

  setSelectedLocation: (location, mode = 'manual') => {
    set({ selectedLocation: location, locationMode: mode });
    if (mode === 'manual') {
      AsyncStorage.setItem(SELECTED_LOCATION_KEY, JSON.stringify(location)).catch(() => {});
    }
  },

  detectUserLocation: async () => {
    set({ isLocating: true, hasTriedGpsOnLaunch: true });
    try {
      const result = await requestAndGetCurrentLocation();
      if (!result.granted) {
        set({ locationPermissionGranted: false, locationStatus: 'denied', locationMode: 'manual', isLocating: false });
        return { granted: false, canAskAgain: result.canAskAgain };
      }

      const gpsLocation = {
        id: 'gps',
        label: result.label,
        latitude: result.latitude,
        longitude: result.longitude,
      };
      set({
        selectedLocation: gpsLocation,
        locationPermissionGranted: true,
        locationStatus: 'granted',
        locationMode: 'gps',
        isLocating: false,
      });
      await get().loadNearbyPlaces({ latitude: result.latitude, longitude: result.longitude });
      return { granted: true, location: gpsLocation };
    } catch {
      set({ isLocating: false });
      return { granted: false };
    }
  },

  setPreselectedReportPlaceId: (placeId) => set({ preselectedReportPlaceId: placeId }),
  setFocusedMapPlaceId: (placeId) => set({ focusedMapPlaceId: placeId }),

  markPlaceViewed: (placeId) => {
    if (!placeId) return;
    set((state) => {
      const updated = [placeId, ...state.recentlyViewedIds.filter((id) => id !== placeId)].slice(0, 6);
      AsyncStorage.setItem(RECENTLY_VIEWED_KEY, JSON.stringify(updated)).catch(() => {});
      return { recentlyViewedIds: updated };
    });
  },

  loadPlaces: async ({ silent = false } = {}) => {
    if (!silent) set({ isLoadingPlaces: true, placesError: '' });
    try {
      const { latitude, longitude } = get().selectedLocation;
      const places = await fetchPlaces({ lat: latitude, lng: longitude });
      set({ places, hasLoadedPlaces: true, isLoadingPlaces: false, placesError: '' });
    } catch (error) {
      set({ hasLoadedPlaces: true, isLoadingPlaces: false, placesError: error.message || 'Could not load places.' });
    }
  },

  loadNearbyPlaces: async ({ latitude, longitude, radiusKm = 15, category = 'all', silent = false } = {}) => {
    if (!silent) set({ isLoadingPlaces: true, placesError: '' });
    try {
      const loc = get().selectedLocation;
      const lat = latitude ?? loc.latitude;
      const lng = longitude ?? loc.longitude;
      const nearby = await fetchNearbyPlaces({ lat, lng, radiusKm, category });
      set({ places: nearby, hasLoadedPlaces: true, isLoadingPlaces: false, placesError: '' });
      return nearby;
    } catch (error) {
      set({ hasLoadedPlaces: true, isLoadingPlaces: false, placesError: error.message || 'Could not load nearby places.' });
      return [];
    }
  },

  loadSavedPlaces: async () => {
    try {
      const savedPlaces = await fetchSavedPlaces();
      set({ savedPlaces, savedPlaceIds: savedPlaces.map((p) => p.id) });
    } catch {
      // Non-fatal on background refresh
    }
  },

  addPlace: async (payload) => {
    const newPlace = await createPlace(payload);
    if (newPlace) {
      set((state) => {
        const filtered = state.places.filter((p) => p.id !== newPlace.id);
        return { places: [newPlace, ...filtered] };
      });
    }
    return newPlace;
  },

  toggleSavePlace: async (placeId) => {
    const isCurrentlySaved = get().savedPlaceIds.includes(placeId);
    if (isCurrentlySaved) {
      set((state) => ({
        savedPlaceIds: state.savedPlaceIds.filter((id) => id !== placeId),
        savedPlaces: state.savedPlaces.filter((p) => p.id !== placeId),
      }));
      try {
        await removeSavedPlace(placeId);
      } catch {
        await get().loadSavedPlaces();
      }
      return;
    }

    const match = get().places.find((p) => p.id === placeId);
    set((state) => ({
      savedPlaceIds: [placeId, ...state.savedPlaceIds],
      savedPlaces: match ? [match, ...state.savedPlaces] : state.savedPlaces,
    }));
    try {
      await addSavedPlace(placeId);
      await get().loadSavedPlaces();
    } catch {
      await get().loadSavedPlaces();
    }
  },

  loadActivity: async () => {
    set({ isLoadingActivity: true, activityError: '' });
    try {
      const { summary, recentReports } = await fetchActivitySummary();
      set({ activitySummary: summary, myReports: recentReports, isLoadingActivity: false, activityError: '' });
    } catch (error) {
      set({ isLoadingActivity: false, activityError: error.message || 'Could not load activity.' });
    }
  },

  submitReport: async ({ placeId, crowdLevel, waitingTime }) => {
    const result = await submitCrowdReport({ placeId, crowdLevel, waitingTime });
    set((state) => {
      const updatedPlace = result.place;
      const places = updatedPlace
        ? state.places.map((p) => (p.id === updatedPlace.id ? { ...p, ...updatedPlace } : p))
        : state.places;
      return { places, myReports: [result.report, ...state.myReports], preselectedReportPlaceId: null };
    });
    useAuthStore.getState().refreshUser();
    get().loadActivity();
    return result;
  },

  applyRealtimePlaceUpdate: (patch) => {
    if (!patch?.placeId) return;
    set((state) => ({
      places: state.places.map((p) =>
        p.id === patch.placeId
          ? {
              ...p,
              averageCrowdLevel: patch.averageCrowdLevel,
              currentCrowdStatus: patch.currentCrowdStatus,
              crowdPercentage: patch.crowdPercentage,
              estimatedWaitTime: patch.estimatedWaitTime,
              recentReportsCount: patch.recentReportsCount,
              confidence: patch.confidence,
              lastReportedAt: patch.lastReportedAt,
              isTrending: (patch.recentReportsCount ?? 0) >= 3,
            }
          : p
      ),
    }));
  },

  resetUserSessionData: () =>
    set({
      savedPlaces: [],
      savedPlaceIds: [],
      myReports: [],
      activitySummary: { reputation: 0, reportsSubmitted: 0, helpfulContributions: 0, contributionTier: 'Local Scout' },
    }),
}));
