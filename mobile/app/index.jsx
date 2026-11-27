import { useEffect } from 'react';
import { ActivityIndicator, Image, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { COLORS, SPACING } from '../constants/colors';
import { useAuthStore } from '../store/authStore';

export default function SplashRoute() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isInitializing = useAuthStore((state) => state.isInitializing);

  useEffect(() => {
    if (isInitializing) return;
    const timer = setTimeout(() => {
      router.replace(isAuthenticated ? '/(tabs)' : '/(auth)/login');
    }, 300);
    return () => clearTimeout(timer);
  }, [isAuthenticated, isInitializing, router]);

  return (
    <View style={styles.container}>
      <Image source={require('../assets/logo.png')} style={styles.logoImage} resizeMode="contain" />
      <ActivityIndicator size="small" color={COLORS.accent} style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8F7F3', alignItems: 'center', justifyContent: 'center', paddingHorizontal: SPACING.xl },
  logoImage: { width: 220, height: 220 },
  loader: { marginTop: SPACING.xl },
});
