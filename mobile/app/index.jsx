import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MapPin } from 'lucide-react-native';
import { COLORS, RADIUS, SPACING } from '../constants/colors';
import { APP_INFO } from '../constants/config';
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
      <View style={styles.logoMark}>
        <MapPin size={28} color={COLORS.accentText} strokeWidth={2} />
      </View>
      <Text style={styles.title}>{APP_INFO.name}</Text>
      <Text style={styles.tagline}>{APP_INFO.tagline}</Text>
      <ActivityIndicator size="small" color={COLORS.accent} style={styles.loader} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center', paddingHorizontal: SPACING.xl },
  logoMark: { width: 60, height: 60, borderRadius: RADIUS.lg, backgroundColor: COLORS.accent, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.base },
  title: { fontSize: 26, fontWeight: '700', color: COLORS.textPrimary, letterSpacing: -0.3 },
  tagline: { marginTop: SPACING.xs, fontSize: 15, fontWeight: '500', color: COLORS.textSecondary },
  loader: { marginTop: SPACING.xl },
});
