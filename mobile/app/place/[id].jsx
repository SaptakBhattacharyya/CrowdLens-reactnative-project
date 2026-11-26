import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, Bookmark, Clock, Info, Map, MapPin, MessageSquare, Plus, Sparkles } from 'lucide-react-native';
import AppScreen from '../../components/common/AppScreen';
import CrowdBadge from '../../components/common/CrowdBadge';
import StateBanner from '../../components/common/StateBanner';
import CrowdHistoryChart from '../../components/places/CrowdHistoryChart';
import { COLORS, CROWD_META, RADIUS, SPACING, TYPOGRAPHY } from '../../constants/colors';
import { fetchPlaceAlternatives, fetchPlaceDetails, fetchPlaceHistory, fetchPlacePrediction } from '../../services/placeService';
import { subscribeToPlaceUpdates } from '../../services/socketService';
import { useAppStore } from '../../store/appStore';
import { calculateDistanceKm, formatDistance, formatTimeAgo, getCategoryLabel, getCrowdMeta } from '../../utils/crowdHelpers';

export default function PlaceDetailsScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();

  const places = useAppStore((state) => state.places);
  const savedPlaceIds = useAppStore((state) => state.savedPlaceIds);
  const selectedLocation = useAppStore((state) => state.selectedLocation);
  const toggleSavePlace = useAppStore((state) => state.toggleSavePlace);
  const markPlaceViewed = useAppStore((state) => state.markPlaceViewed);
  const setPreselectedReportPlaceId = useAppStore((state) => state.setPreselectedReportPlaceId);
  const setFocusedMapPlaceId = useAppStore((state) => state.setFocusedMapPlaceId);
  const applyRealtimePlaceUpdate = useAppStore((state) => state.applyRealtimePlaceUpdate);

  const cachedPlace = places.find((item) => item.id === id) || null;
  const [place, setPlace] = useState(cachedPlace);
  const [hourlyHistory, setHourlyHistory] = useState([]);
  const [busiestHours, setBusiestHours] = useState(null);
  const [predictions, setPredictions] = useState([]);
  const [alternatives, setAlternatives] = useState([]);
  const [isLoading, setIsLoading] = useState(!cachedPlace);
  const [loadError, setLoadError] = useState('');
  const [showAlternatives, setShowAlternatives] = useState(true);
  const [isLiveConnected, setIsLiveConnected] = useState(false);

  const loadPlaceData = useCallback(async () => {
    if (!id) return;
    setLoadError('');
    if (!cachedPlace) setIsLoading(true);
    try {
      const [detailData, historyData, predData, altData] = await Promise.all([
        fetchPlaceDetails(id, { lat: selectedLocation.latitude, lng: selectedLocation.longitude }),
        fetchPlaceHistory(id).catch(() => ({ hourlyHistory: [], busiestHours: null })),
        fetchPlacePrediction(id).catch(() => ({ predictions: [] })),
        fetchPlaceAlternatives(id).catch(() => []),
      ]);
      setPlace(detailData);
      setHourlyHistory(historyData.hourlyHistory || []);
      setBusiestHours(historyData.busiestHours || null);
      setPredictions(predData.predictions || []);
      setAlternatives(altData || []);
      setIsLoading(false);
    } catch (error) {
      setIsLoading(false);
      setLoadError(error.message || 'Could not load place details.');
    }
  }, [id, cachedPlace, selectedLocation.latitude, selectedLocation.longitude]);

  useEffect(() => {
    if (id) markPlaceViewed(String(id));
    loadPlaceData();
  }, [id, markPlaceViewed, loadPlaceData]);

  // Keep place synchronized when store updates (e.g., after submitting a report)
  useEffect(() => {
    if (cachedPlace) setPlace((prev) => ({ ...(prev || {}), ...cachedPlace }));
  }, [cachedPlace]);

  // Subscribe to place-specific Socket.io room for real-time crowd updates
  useEffect(() => {
    if (!id) return undefined;
    return subscribeToPlaceUpdates(
      id,
      (payload) => {
        setPlace((prev) => (prev ? { ...prev, ...payload } : prev));
        applyRealtimePlaceUpdate(payload);
      },
      setIsLiveConnected
    );
  }, [id, applyRealtimePlaceUpdate]);

  const isSaved = place ? savedPlaceIds.includes(place.id) : false;

  const distanceKm = place
    ? typeof place.distanceKm === 'number'
      ? place.distanceKm
      : calculateDistanceKm(selectedLocation.latitude, selectedLocation.longitude, place.latitude, place.longitude)
    : null;

  if (isLoading) {
    return (
      <AppScreen edges={['top', 'bottom', 'left', 'right']}>
        <Pressable onPress={() => router.back()} style={styles.backRow} hitSlop={8}>
          <ArrowLeft size={20} color={COLORS.textPrimary} strokeWidth={2} />
          <Text style={styles.backLabel}>Back</Text>
        </Pressable>
        <View style={styles.emptyWrap}>
          <StateBanner variant="loading" title="Loading place details..." />
        </View>
      </AppScreen>
    );
  }

  if (!place || loadError) {
    return (
      <AppScreen edges={['top', 'bottom', 'left', 'right']}>
        <Pressable onPress={() => router.back()} style={styles.backRow} hitSlop={8}>
          <ArrowLeft size={20} color={COLORS.textPrimary} strokeWidth={2} />
          <Text style={styles.backLabel}>Back</Text>
        </Pressable>
        <View style={styles.emptyWrap}>
          <StateBanner variant="error" title="Could not load place" message={loadError || 'This location was not found.'} actionLabel="Retry" onAction={loadPlaceData} />
        </View>
      </AppScreen>
    );
  }

  const hasEnoughData = place.currentCrowdStatus !== 'unknown' && (place.recentReportsCount || 0) >= 2;

  return (
    <AppScreen edges={['top', 'bottom', 'left', 'right']} padded={false}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn} hitSlop={8}>
          <ArrowLeft size={20} color={COLORS.textPrimary} strokeWidth={2} />
          <Text style={styles.backLabel}>Back</Text>
        </Pressable>

        <Pressable
          onPress={() => toggleSavePlace(place.id)}
          style={({ pressed }) => [styles.saveBtn, isSaved && styles.saveBtnActive, pressed && styles.pressed]}
          accessibilityLabel={isSaved ? 'Remove saved place' : 'Save place'}
        >
          <Bookmark size={16} color={isSaved ? COLORS.accent : COLORS.textSecondary} fill={isSaved ? COLORS.accent : 'transparent'} strokeWidth={2} />
          <Text style={[styles.saveText, isSaved && styles.saveTextActive]}>{isSaved ? 'Saved' : 'Save'}</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.headerCard}>
          <View style={styles.headerTop}>
            <Text style={styles.categoryChip}>{getCategoryLabel(place.category)}</Text>
            <CrowdBadge status={place.currentCrowdStatus} />
          </View>

          <Text style={styles.placeName}>{place.name}</Text>

          <View style={styles.addressRow}>
            <MapPin size={14} color={COLORS.textSecondary} strokeWidth={2} />
            <Text style={styles.addressText}>{place.address} • {formatDistance(distanceKm)}</Text>
          </View>

          {place.description ? <Text style={styles.description}>{place.description}</Text> : null}

          <View style={styles.actionsRow}>
            <Pressable
              onPress={() => {
                setPreselectedReportPlaceId(place.id);
                router.push('/(tabs)/report');
              }}
              style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
            >
              <Plus size={16} color={COLORS.accentText} strokeWidth={2.2} />
              <Text style={styles.primaryBtnText}>Submit Crowd Report</Text>
            </Pressable>

            <Pressable
              onPress={() => {
                setFocusedMapPlaceId(place.id);
                router.push('/(tabs)/map');
              }}
              style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
            >
              <Map size={16} color={COLORS.accent} strokeWidth={2} />
              <Text style={styles.secondaryBtnText}>Map</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <Text style={TYPOGRAPHY.sectionTitle}>Current Crowd Conditions</Text>
            {isLiveConnected ? (
              <View style={styles.liveBadge}>
                <View style={styles.liveDot} />
                <Text style={styles.liveText}>Live</Text>
              </View>
            ) : null}
          </View>

          {!hasEnoughData ? (
            <View style={styles.insufficientBox}>
              <Info size={18} color={COLORS.textSecondary} strokeWidth={2} />
              <Text style={styles.insufficientText}>Not enough recent reports to determine crowd conditions.</Text>
            </View>
          ) : (
            <View style={styles.metricsGrid}>
              <View style={styles.metricCell}>
                <Text style={styles.metricLabel}>Crowd Level</Text>
                <Text style={styles.metricValue}>
                  {place.crowdPercentage != null ? `${place.crowdPercentage}%` : getCrowdMeta(place.currentCrowdStatus).label}
                </Text>
              </View>

              <View style={styles.metricCell}>
                <Text style={styles.metricLabel}>Est. Wait Time</Text>
                <Text style={styles.metricValue}>{place.estimatedWaitTime || 'Unavailable'}</Text>
              </View>

              <View style={styles.metricCell}>
                <Text style={styles.metricLabel}>Recent Reports</Text>
                <View style={styles.inlineMeta}>
                  <MessageSquare size={14} color={COLORS.accent} strokeWidth={2} />
                  <Text style={styles.metricValue}>{place.recentReportsCount} ({place.confidence})</Text>
                </View>
              </View>

              <View style={styles.metricCell}>
                <Text style={styles.metricLabel}>Last Updated</Text>
                <View style={styles.inlineMeta}>
                  <Clock size={14} color={COLORS.accent} strokeWidth={2} />
                  <Text style={styles.metricValue}>{formatTimeAgo(place.lastReportedAt)}</Text>
                </View>
              </View>
            </View>
          )}
        </View>

        <View style={styles.sectionCard}>
          <View style={styles.sectionHeaderRow}>
            <Text style={TYPOGRAPHY.sectionTitle}>Crowd History</Text>
            {busiestHours ? <Text style={styles.busiestText}>Busiest: {busiestHours}</Text> : null}
          </View>
          <CrowdHistoryChart history={hourlyHistory} />
        </View>

        <View style={styles.sectionCard}>
          <Text style={TYPOGRAPHY.sectionTitle}>Predicted Crowd Levels</Text>
          <Text style={styles.estimateNote}>Estimated from historical patterns — not guaranteed.</Text>

          {predictions.length > 0 ? (
            <View style={styles.predictionsList}>
              {predictions.map((slot) => {
                const meta = CROWD_META[slot.status] || CROWD_META.unknown;
                return (
                  <View key={slot.time} style={styles.predictionRow}>
                    <Text style={styles.predictionTime}>{slot.time}</Text>
                    <View style={styles.predictionRight}>
                      <View style={[styles.predictionDot, { backgroundColor: meta.color }]} />
                      <Text style={[styles.predictionLabel, { color: meta.color }]}>{meta.label}</Text>
                    </View>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.insufficientBox}>
              <Info size={16} color={COLORS.textSecondary} strokeWidth={2} />
              <Text style={styles.insufficientText}>Insufficient historical data to generate time-based estimates.</Text>
            </View>
          )}
        </View>

        <View style={styles.sectionCard}>
          <Pressable onPress={() => setShowAlternatives((prev) => !prev)} style={styles.sectionHeaderRow}>
            <View style={styles.altTitleRow}>
              <Sparkles size={16} color={COLORS.quiet} strokeWidth={2} />
              <Text style={TYPOGRAPHY.sectionTitle}>Nearby Alternatives</Text>
            </View>
            <Text style={styles.toggleText}>{showAlternatives ? 'Hide' : 'Find'}</Text>
          </Pressable>

          {showAlternatives ? (
            alternatives.length > 0 ? (
              <View style={styles.altList}>
                {alternatives.map((alt) => (
                  <Pressable key={alt.id} onPress={() => router.push(`/place/${alt.id}`)} style={({ pressed }) => [styles.altItem, pressed && styles.pressed]}>
                    <View style={styles.altInfo}>
                      <Text style={styles.altName} numberOfLines={1}>{alt.name}</Text>
                      <Text style={styles.altMeta}>{formatDistance(alt.distanceKm)} • {alt.confidence} confidence</Text>
                    </View>
                    <CrowdBadge status={alt.currentCrowdStatus} size="sm" />
                  </Pressable>
                ))}
              </View>
            ) : (
              <Text style={styles.noAltText}>No same-category alternatives with recent crowd data nearby.</Text>
            )
          ) : null}
        </View>
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  topBar: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACING.base, paddingVertical: SPACING.md, borderBottomWidth: 1, borderBottomColor: COLORS.border, backgroundColor: COLORS.background },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, paddingVertical: SPACING.md },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  backLabel: { fontSize: 15, fontWeight: '500', color: COLORS.textPrimary },
  emptyWrap: { marginTop: SPACING.base },
  saveBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 7, borderRadius: RADIUS.pill, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.surface },
  saveBtnActive: { borderColor: COLORS.accent, backgroundColor: COLORS.accentLight },
  saveText: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  saveTextActive: { color: COLORS.accent },
  scrollContent: { padding: SPACING.base, gap: SPACING.base, paddingBottom: SPACING.xl },
  headerCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.border, padding: SPACING.base },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.sm },
  categoryChip: { fontSize: 12, fontWeight: '600', color: COLORS.accent, backgroundColor: COLORS.accentLight, paddingHorizontal: 10, paddingVertical: 4, borderRadius: RADIUS.pill },
  placeName: { fontSize: 21, fontWeight: '700', color: COLORS.textPrimary },
  addressRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: 6 },
  addressText: { flex: 1, fontSize: 13, lineHeight: 18, color: COLORS.textSecondary },
  description: { marginTop: SPACING.sm, fontSize: 14, lineHeight: 20, color: COLORS.textPrimary },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginTop: SPACING.base },
  primaryBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: COLORS.accent, borderRadius: RADIUS.md, paddingVertical: 12 },
  primaryBtnText: { fontSize: 14, fontWeight: '600', color: COLORS.accentText },
  secondaryBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: COLORS.accentLight, borderRadius: RADIUS.md, paddingHorizontal: 16, paddingVertical: 12 },
  secondaryBtnText: { fontSize: 14, fontWeight: '600', color: COLORS.accent },
  pressed: { opacity: 0.8 },
  sectionCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.border, padding: SPACING.base },
  insufficientBox: { marginTop: SPACING.md, flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, backgroundColor: COLORS.surfaceMuted, borderRadius: RADIUS.md, padding: SPACING.md },
  insufficientText: { flex: 1, fontSize: 13, lineHeight: 18, color: COLORS.textSecondary },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginTop: SPACING.md },
  metricCell: { width: '48%', backgroundColor: COLORS.background, borderRadius: RADIUS.md, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.border },
  metricLabel: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '500' },
  metricValue: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary, marginTop: 4 },
  inlineMeta: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 },
  sectionHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm },
  liveBadge: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: COLORS.quietBg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.pill },
  liveDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.quiet },
  liveText: { fontSize: 11, fontWeight: '600', color: COLORS.quiet },
  busiestText: { fontSize: 12, fontWeight: '500', color: COLORS.textSecondary },
  estimateNote: { marginTop: 4, marginBottom: SPACING.md, fontSize: 12, color: COLORS.textSecondary },
  predictionsList: { gap: SPACING.sm },
  predictionRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8, paddingHorizontal: SPACING.md, backgroundColor: COLORS.background, borderRadius: RADIUS.sm },
  predictionTime: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary },
  predictionRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  predictionDot: { width: 8, height: 8, borderRadius: 4 },
  predictionLabel: { fontSize: 13, fontWeight: '600' },
  altTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  toggleText: { fontSize: 13, fontWeight: '600', color: COLORS.accent },
  altList: { marginTop: SPACING.md, gap: SPACING.sm },
  altItem: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm, padding: SPACING.md, borderRadius: RADIUS.md, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border },
  altInfo: { flex: 1 },
  altName: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  altMeta: { marginTop: 2, fontSize: 12, color: COLORS.textSecondary },
  noAltText: { marginTop: SPACING.md, fontSize: 13, color: COLORS.textSecondary },
});
