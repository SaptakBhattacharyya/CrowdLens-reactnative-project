import { useEffect } from 'react';
import { Stack, useRootNavigationState, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { COLORS } from '../constants/colors';
import '../services/notificationService';
import { useAppStore } from '../store/appStore';
import { useAuthStore } from '../store/authStore';

export default function RootLayout() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isInitializing = useAuthStore((state) => state.isInitializing);
  const restoreSession = useAuthStore((state) => state.restoreSession);
  const loadPreferences = useAppStore((state) => state.loadPreferences);
  const detectUserLocation = useAppStore((state) => state.detectUserLocation);
  const loadNearbyPlaces = useAppStore((state) => state.loadNearbyPlaces);
  const loadSavedPlaces = useAppStore((state) => state.loadSavedPlaces);

  const segments = useSegments();
  const router = useRouter();
  const navigationState = useRootNavigationState();

  useEffect(() => {
    loadPreferences();
    restoreSession();
  }, [loadPreferences, restoreSession]);

  useEffect(() => {
    if (!isAuthenticated) return;
    loadSavedPlaces();
    detectUserLocation().then((res) => {
      if (!res?.granted) loadNearbyPlaces();
    });
  }, [isAuthenticated, detectUserLocation, loadNearbyPlaces, loadSavedPlaces]);

  useEffect(() => {
    if (!navigationState?.key || isInitializing) return;
    const topSegment = segments[0];
    const inAuthGroup = topSegment === '(auth)';
    const isSplash = segments.length === 0;

    if (!isAuthenticated && !inAuthGroup && !isSplash) {
      router.replace('/(auth)/login');
    } else if (isAuthenticated && (inAuthGroup || isSplash)) {
      router.replace('/(tabs)');
    }
  }, [isAuthenticated, isInitializing, segments, navigationState?.key, router]);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" backgroundColor={COLORS.background} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: COLORS.background }, animation: 'fade' }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="place/[id]" options={{ animation: 'slide_from_right' }} />
      </Stack>
    </SafeAreaProvider>
  );
}
