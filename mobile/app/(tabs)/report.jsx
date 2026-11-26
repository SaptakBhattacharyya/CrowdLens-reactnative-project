import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { CheckCircle2, MapPin, Plus, Search, Send, X } from 'lucide-react-native';
import AppScreen from '../../components/common/AppScreen';
import StateBanner from '../../components/common/StateBanner';
import AddPlaceModal from '../../components/places/AddPlaceModal';
import { COLORS, CROWD_META, RADIUS, SPACING, TYPOGRAPHY } from '../../constants/colors';
import { CROWD_LEVELS, PLACE_CATEGORIES, WAIT_TIME_OPTIONS } from '../../constants/config';
import { useAppStore } from '../../store/appStore';
import { getCategoryLabel } from '../../utils/crowdHelpers';

const CUSTOM_CATEGORIES = PLACE_CATEGORIES.filter((c) => c.id !== 'all');

export default function ReportScreen() {
  const router = useRouter();
  const places = useAppStore((state) => state.places);
  const hasLoadedPlaces = useAppStore((state) => state.hasLoadedPlaces);
  const isLoadingPlaces = useAppStore((state) => state.isLoadingPlaces);
  const loadNearbyPlaces = useAppStore((state) => state.loadNearbyPlaces);
  const selectedLocation = useAppStore((state) => state.selectedLocation);
  const addPlace = useAppStore((state) => state.addPlace);
  const preselectedReportPlaceId = useAppStore((state) => state.preselectedReportPlaceId);
  const setPreselectedReportPlaceId = useAppStore((state) => state.setPreselectedReportPlaceId);
  const submitReport = useAppStore((state) => state.submitReport);

  const [placeQuery, setPlaceQuery] = useState('');
  const [selectedPlaceId, setSelectedPlaceId] = useState(preselectedReportPlaceId || places[0]?.id || null);
  const [useCustomPlace, setUseCustomPlace] = useState(false);
  const [customCategory, setCustomCategory] = useState('other');
  const [selectedCrowd, setSelectedCrowd] = useState(null);
  const [selectedWait, setSelectedWait] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState(null);
  const [addPlaceVisible, setAddPlaceVisible] = useState(false);

  useEffect(() => {
    if (!hasLoadedPlaces && !isLoadingPlaces) loadNearbyPlaces();
  }, [hasLoadedPlaces, isLoadingPlaces, loadNearbyPlaces]);

  useEffect(() => {
    if (!selectedPlaceId && !useCustomPlace && places.length > 0) setSelectedPlaceId(places[0].id);
  }, [places, selectedPlaceId, useCustomPlace]);

  useEffect(() => {
    if (preselectedReportPlaceId) {
      setSelectedPlaceId(preselectedReportPlaceId);
      setUseCustomPlace(false);
      setSubmittedResult(null);
      setErrorMsg('');
    }
  }, [preselectedReportPlaceId]);

  const filteredPlaces = useMemo(() => {
    const query = placeQuery.trim().toLowerCase();
    if (!query) return places;
    return places.filter((p) => p.name.toLowerCase().includes(query) || p.address.toLowerCase().includes(query));
  }, [places, placeQuery]);

  const selectedPlace = useMemo(
    () => (useCustomPlace ? null : places.find((p) => p.id === selectedPlaceId) || null),
    [places, selectedPlaceId, useCustomPlace]
  );

  const trimmedCustomName = placeQuery.trim();
  const hasExactMatch = useMemo(
    () => filteredPlaces.some((p) => p.name.toLowerCase() === trimmedCustomName.toLowerCase()),
    [filteredPlaces, trimmedCustomName]
  );

  const handleSubmit = async () => {
    setErrorMsg('');
    if (!useCustomPlace && !selectedPlace) return setErrorMsg('Select a place or type any place name above.');
    if (useCustomPlace && trimmedCustomName.length < 2) return setErrorMsg('Enter at least 2 characters for the place name.');
    if (!selectedCrowd) return setErrorMsg('Select the current crowd level.');
    if (!selectedWait) return setErrorMsg('Select an estimated waiting time.');

    setIsSubmitting(true);
    try {
      let targetPlaceId = selectedPlace?.id;
      if (useCustomPlace) {
        const created = await addPlace({
          name: trimmedCustomName,
          category: customCategory,
          address: selectedLocation.label || 'Current locality',
          latitude: selectedLocation.latitude,
          longitude: selectedLocation.longitude,
        });
        targetPlaceId = created.id;
      }

      const result = await submitReport({
        placeId: targetPlaceId,
        crowdLevel: selectedCrowd.id,
        waitingTime: selectedWait.label,
      });
      setSubmittedResult(result);
      setSelectedPlaceId(targetPlaceId);
      setUseCustomPlace(false);
      setPlaceQuery('');
      setSelectedCrowd(null);
      setSelectedWait(null);
    } catch (error) {
      setErrorMsg(error.message || 'Could not submit report. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedResult) {
    return (
      <AppScreen>
        <View style={styles.successContainer}>
          <View style={styles.successCard}>
            <View style={styles.successIcon}>
              <CheckCircle2 size={32} color={COLORS.quiet} strokeWidth={2} />
            </View>
            <Text style={TYPOGRAPHY.screenTitle}>Report Submitted</Text>
            <Text style={styles.successBody}>
              Saved report for <Text style={styles.boldText}>{submittedResult.place?.name || selectedPlace?.name}</Text>.
              You earned <Text style={styles.pointsText}>+{submittedResult.pointsAwarded} points</Text>.
            </Text>

            <View style={styles.successActions}>
              <Pressable
                onPress={() => router.push(`/place/${submittedResult.place?.id || submittedResult.report?.placeId}`)}
                style={({ pressed }) => [styles.primaryBtn, pressed && styles.pressed]}
              >
                <Text style={styles.primaryBtnText}>View Place Status</Text>
              </Pressable>

              <Pressable
                onPress={() => {
                  setSubmittedResult(null);
                  setPreselectedReportPlaceId(null);
                }}
                style={({ pressed }) => [styles.secondaryBtn, pressed && styles.pressed]}
              >
                <Text style={styles.secondaryBtnText}>Submit Another</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </AppScreen>
    );
  }

  return (
    <AppScreen padded={false}>
      <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={TYPOGRAPHY.screenTitle}>Quick Crowd Report</Text>
          <Text style={styles.subtitle}>Takes less than 10 seconds and updates nearby crowd conditions.</Text>
        </View>

        {isLoadingPlaces && places.length === 0 ? (
          <StateBanner variant="loading" title="Loading places..." />
        ) : (
          <>
            <View style={styles.stepCard}>
              <View style={styles.stepHeaderRow}>
                <Text style={styles.stepTitleInline}>1. Select a place</Text>
                <Pressable onPress={() => setAddPlaceVisible(true)} style={({ pressed }) => [styles.addPlaceBtn, pressed && styles.pressed]}>
                  <Plus size={14} color={COLORS.accent} strokeWidth={2.2} />
                  <Text style={styles.addPlaceText}>Add locality place</Text>
                </Pressable>
              </View>

              <View style={styles.searchBar}>
                <Search size={16} color={COLORS.textSecondary} strokeWidth={2} />
                <TextInput
                  style={styles.searchInput}
                  value={placeQuery}
                  onChangeText={(text) => {
                    setPlaceQuery(text);
                    if (text.trim().length >= 2 && filteredPlaces.length === 0) setUseCustomPlace(true);
                  }}
                  placeholder="Search or type any random place name..."
                  placeholderTextColor={COLORS.textSecondary}
                />
                {placeQuery.length > 0 ? (
                  <Pressable onPress={() => { setPlaceQuery(''); setUseCustomPlace(false); }} hitSlop={8}>
                    <X size={15} color={COLORS.textSecondary} strokeWidth={2} />
                  </Pressable>
                ) : null}
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.placeChipsRow}>
                {trimmedCustomName.length >= 2 && !hasExactMatch ? (
                  <Pressable
                    onPress={() => setUseCustomPlace(true)}
                    style={[styles.placeChip, useCustomPlace && styles.placeChipActive]}
                  >
                    <Plus size={13} color={useCustomPlace ? COLORS.accentText : COLORS.accent} strokeWidth={2.2} />
                    <Text style={[styles.placeChipText, useCustomPlace && styles.placeChipTextActive]} numberOfLines={1}>
                      Report "{trimmedCustomName}"
                    </Text>
                  </Pressable>
                ) : null}

                {filteredPlaces.map((place) => {
                  const isSelected = !useCustomPlace && place.id === selectedPlaceId;
                  return (
                    <Pressable
                      key={place.id}
                      onPress={() => { setUseCustomPlace(false); setSelectedPlaceId(place.id); }}
                      style={[styles.placeChip, isSelected && styles.placeChipActive]}
                    >
                      <MapPin size={13} color={isSelected ? COLORS.accentText : COLORS.accent} strokeWidth={2} />
                      <Text style={[styles.placeChipText, isSelected && styles.placeChipTextActive]} numberOfLines={1}>
                        {place.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </ScrollView>

              {useCustomPlace && trimmedCustomName.length >= 2 ? (
                <View style={styles.customCatBox}>
                  <Text style={styles.customCatLabel}>
                    Category for "{trimmedCustomName}" at {selectedLocation.label}:
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.customCatRow}>
                    {CUSTOM_CATEGORIES.map((cat) => {
                      const active = customCategory === cat.id;
                      return (
                        <Pressable
                          key={cat.id}
                          onPress={() => setCustomCategory(cat.id)}
                          style={[styles.customCatChip, active && styles.customCatChipActive]}
                        >
                          <Text style={[styles.customCatText, active && styles.customCatTextActive]}>{cat.label}</Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>
              ) : selectedPlace ? (
                <Text style={styles.selectedPlaceMeta}>
                  Selected: {selectedPlace.name} ({getCategoryLabel(selectedPlace.category)})
                </Text>
              ) : null}
            </View>

            <View style={styles.stepCard}>
              <Text style={styles.stepTitle}>2. Current crowd level</Text>

              <View style={styles.crowdGrid}>
                {CROWD_LEVELS.map((level) => {
                  const isSelected = selectedCrowd?.id === level.id;
                  const meta = CROWD_META[level.id];

                  return (
                    <Pressable
                      key={level.id}
                      onPress={() => { setSelectedCrowd(level); setErrorMsg(''); }}
                      style={[styles.crowdOption, isSelected && { borderColor: meta.color, backgroundColor: meta.background }]}
                    >
                      <View style={styles.crowdOptionTop}>
                        <View style={[styles.dot, { backgroundColor: meta.color }]} />
                        <Text style={styles.crowdLabel}>{level.label}</Text>
                      </View>
                      <Text style={styles.crowdHint}>{level.hint}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.stepCard}>
              <Text style={styles.stepTitle}>3. Estimated waiting time</Text>

              <View style={styles.waitWrap}>
                {WAIT_TIME_OPTIONS.map((opt) => {
                  const isSelected = selectedWait?.id === opt.id;
                  return (
                    <Pressable key={opt.id} onPress={() => { setSelectedWait(opt); setErrorMsg(''); }} style={[styles.waitChip, isSelected && styles.waitChipActive]}>
                      <Text style={[styles.waitChipText, isSelected && styles.waitChipTextActive]}>{opt.label}</Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {errorMsg ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{errorMsg}</Text>
              </View>
            ) : null}

            <Pressable
              onPress={handleSubmit}
              disabled={isSubmitting}
              style={({ pressed }) => [styles.submitBtn, isSubmitting && styles.disabled, pressed && !isSubmitting && styles.pressed]}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={COLORS.accentText} />
              ) : (
                <>
                  <Send size={16} color={COLORS.accentText} strokeWidth={2} />
                  <Text style={styles.submitBtnText}>Submit Crowd Report</Text>
                </>
              )}
            </Pressable>
          </>
        )}
      </ScrollView>

      <AddPlaceModal
        visible={addPlaceVisible}
        onClose={() => setAddPlaceVisible(false)}
        onPlaceAdded={(newPlace) => {
          if (newPlace?.id) {
            setSelectedPlaceId(newPlace.id);
            setErrorMsg('');
          }
        }}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: SPACING.base, gap: SPACING.base, paddingBottom: SPACING.xl },
  header: { paddingTop: SPACING.xs },
  subtitle: { marginTop: 4, fontSize: 13, lineHeight: 18, color: COLORS.textSecondary },
  stepCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.border, padding: SPACING.base },
  stepHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.md, gap: SPACING.sm },
  stepTitleInline: { ...TYPOGRAPHY.sectionTitle },
  addPlaceBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.accentLight, paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADIUS.pill },
  addPlaceText: { fontSize: 12, fontWeight: '600', color: COLORS.accent },
  stepTitle: { ...TYPOGRAPHY.sectionTitle, marginBottom: SPACING.md },
  searchBar: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, height: 42, marginBottom: SPACING.md },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  placeChipsRow: { gap: SPACING.sm, paddingBottom: 2 },
  placeChip: { flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.background, borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 8, maxWidth: 210 },
  placeChipActive: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  placeChipText: { fontSize: 13, fontWeight: '500', color: COLORS.textPrimary },
  placeChipTextActive: { color: COLORS.accentText },
  selectedPlaceMeta: { marginTop: SPACING.sm, fontSize: 12, fontWeight: '500', color: COLORS.accent },
  customCatBox: { marginTop: SPACING.md, paddingTop: SPACING.sm, borderTopWidth: 1, borderTopColor: COLORS.surfaceMuted },
  customCatLabel: { fontSize: 12, fontWeight: '500', color: COLORS.accent, marginBottom: 6 },
  customCatRow: { gap: SPACING.xs },
  customCatChip: { borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.background, borderRadius: RADIUS.pill, paddingHorizontal: 10, paddingVertical: 5 },
  customCatChipActive: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  customCatText: { fontSize: 12, fontWeight: '500', color: COLORS.textPrimary },
  customCatTextActive: { color: COLORS.accentText },
  crowdGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  crowdOption: { width: '48.5%', borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.background, borderRadius: RADIUS.md, padding: SPACING.md },
  crowdOptionTop: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  crowdLabel: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  crowdHint: { marginTop: 4, fontSize: 12, color: COLORS.textSecondary, lineHeight: 16 },
  waitWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  waitChip: { borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.background, borderRadius: RADIUS.pill, paddingHorizontal: 13, paddingVertical: 9 },
  waitChipActive: { borderColor: COLORS.accent, backgroundColor: COLORS.accentLight },
  waitChipText: { fontSize: 13, fontWeight: '500', color: COLORS.textPrimary },
  waitChipTextActive: { color: COLORS.accent, fontWeight: '600' },
  errorBanner: { backgroundColor: COLORS.errorBg, borderRadius: RADIUS.md, padding: SPACING.md },
  errorText: { fontSize: 13, fontWeight: '500', color: COLORS.error },
  submitBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, backgroundColor: COLORS.accent, borderRadius: RADIUS.md, minHeight: 50 },
  submitBtnText: { fontSize: 15, fontWeight: '600', color: COLORS.accentText },
  disabled: { opacity: 0.7 },
  pressed: { opacity: 0.82 },
  successContainer: { flex: 1, justifyContent: 'center' },
  successCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.border, padding: SPACING.xl, alignItems: 'center' },
  successIcon: { width: 60, height: 60, borderRadius: RADIUS.pill, backgroundColor: COLORS.quietBg, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.base },
  successBody: { marginTop: SPACING.sm, fontSize: 14, lineHeight: 20, color: COLORS.textSecondary, textAlign: 'center' },
  boldText: { fontWeight: '600', color: COLORS.textPrimary },
  pointsText: { fontWeight: '700', color: COLORS.quiet },
  successActions: { width: '100%', gap: SPACING.sm, marginTop: SPACING.lg },
  primaryBtn: { backgroundColor: COLORS.accent, borderRadius: RADIUS.md, paddingVertical: 13, alignItems: 'center' },
  primaryBtnText: { fontSize: 14, fontWeight: '600', color: COLORS.accentText },
  secondaryBtn: { backgroundColor: COLORS.accentLight, borderRadius: RADIUS.md, paddingVertical: 13, alignItems: 'center' },
  secondaryBtnText: { fontSize: 14, fontWeight: '600', color: COLORS.accent },
});
