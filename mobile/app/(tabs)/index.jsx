import { useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Modal, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronDown, MapPin, Navigation, Plus, Search, Sparkles, TrendingUp, X } from 'lucide-react-native';
import AppScreen from '../../components/common/AppScreen';
import StateBanner from '../../components/common/StateBanner';
import AddPlaceModal from '../../components/places/AddPlaceModal';
import CategoryFilterBar from '../../components/places/CategoryFilterBar';
import PlaceCard from '../../components/places/PlaceCard';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../../constants/colors';
import { FALLBACK_MANUAL_LOCATIONS } from '../../constants/config';
import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { calculateDistanceKm } from '../../utils/crowdHelpers';

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DiscoverScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const places = useAppStore((state) => state.places);
  const isLoadingPlaces = useAppStore((state) => state.isLoadingPlaces);
  const placesError = useAppStore((state) => state.placesError);
  const loadPlaces = useAppStore((state) => state.loadPlaces);
  const loadNearbyPlaces = useAppStore((state) => state.loadNearbyPlaces);
  const detectUserLocation = useAppStore((state) => state.detectUserLocation);
  const recentlyViewedIds = useAppStore((state) => state.recentlyViewedIds);
  const selectedLocation = useAppStore((state) => state.selectedLocation);
  const setSelectedLocation = useAppStore((state) => state.setSelectedLocation);
  const locationStatus = useAppStore((state) => state.locationStatus);
  const locationMode = useAppStore((state) => state.locationMode);
  const isLocating = useAppStore((state) => state.isLocating);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [locationModalVisible, setLocationModalVisible] = useState(false);
  const [addPlaceVisible, setAddPlaceVisible] = useState(false);
  const [gpsNotice, setGpsNotice] = useState('');

  const firstName = user?.name?.trim().split(' ')[0] || 'Explorer';

  const placesWithDistance = useMemo(() => {
    return places
      .map((place) => ({
        ...place,
        distanceKm:
          typeof place.distanceKm === 'number'
            ? place.distanceKm
            : calculateDistanceKm(selectedLocation.latitude, selectedLocation.longitude, place.latitude, place.longitude),
      }))
      .sort((a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99));
  }, [places, selectedLocation]);

  const filteredPlaces = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return placesWithDistance.filter((place) => {
      const matchesCategory = selectedCategory === 'all' || place.category === selectedCategory;
      const matchesQuery =
        !query ||
        place.name.toLowerCase().includes(query) ||
        place.address.toLowerCase().includes(query) ||
        place.category.toLowerCase().includes(query);
      return matchesCategory && matchesQuery;
    });
  }, [placesWithDistance, selectedCategory, searchQuery]);

  const lessCrowdedPlaces = useMemo(
    () => placesWithDistance.filter((p) => p.currentCrowdStatus === 'quiet' || p.currentCrowdStatus === 'moderate').slice(0, 5),
    [placesWithDistance]
  );

  const trendingPlaces = useMemo(
    () => placesWithDistance.filter((p) => p.isTrending).slice(0, 5),
    [placesWithDistance]
  );

  const recentlyViewedPlaces = useMemo(
    () => recentlyViewedIds.map((id) => placesWithDistance.find((p) => p.id === id)).filter(Boolean),
    [recentlyViewedIds, placesWithDistance]
  );

  const isFiltering = selectedCategory !== 'all' || searchQuery.trim().length > 0;
  const openPlace = (placeId) => router.push(`/place/${placeId}`);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadNearbyPlaces({ silent: true });
    setIsRefreshing(false);
  };

  const handleUseGps = async () => {
    setGpsNotice('');
    const res = await detectUserLocation();
    if (res.granted) {
      setLocationModalVisible(false);
    } else {
      setGpsNotice(
        res.canAskAgain === false
          ? 'Location permission is disabled in Android Settings. Enable it or select a manual area below.'
          : 'Location permission was denied. You can still browse by selecting an area below.'
      );
    }
  };

  return (
    <AppScreen padded={false}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={isRefreshing} onRefresh={handleRefresh} tintColor={COLORS.accent} colors={[COLORS.accent]} />}
      >
        <View style={styles.headerBlock}>
          <Text style={TYPOGRAPHY.screenTitle}>{getTimeGreeting()}, {firstName}</Text>

          <View style={styles.headerActionsRow}>
            <Pressable onPress={() => { setGpsNotice(''); setLocationModalVisible(true); }} style={({ pressed }) => [styles.locationPill, pressed && styles.pressed]}>
              {locationMode === 'gps' ? (
                <Navigation size={13} color={COLORS.accent} strokeWidth={2} />
              ) : (
                <MapPin size={14} color={COLORS.accent} strokeWidth={2} />
              )}
              <Text style={styles.locationText} numberOfLines={1}>
                {isLocating ? 'Detecting your location...' : selectedLocation.label}
              </Text>
              <ChevronDown size={14} color={COLORS.textSecondary} strokeWidth={2} />
            </Pressable>

            <Pressable onPress={() => setAddPlaceVisible(true)} style={({ pressed }) => [styles.addLocalBtn, pressed && styles.pressed]}>
              <Plus size={14} color={COLORS.accentText} strokeWidth={2.2} />
              <Text style={styles.addLocalBtnText}>Add Place</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.searchBox}>
          <Search size={18} color={COLORS.textSecondary} strokeWidth={2} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search cafes, gyms, libraries, metro..."
            placeholderTextColor={COLORS.textSecondary}
            returnKeyType="search"
          />
          {searchQuery.length > 0 ? (
            <Pressable onPress={() => setSearchQuery('')} hitSlop={8} accessibilityLabel="Clear search">
              <X size={16} color={COLORS.textSecondary} strokeWidth={2} />
            </Pressable>
          ) : null}
        </View>

        <CategoryFilterBar selectedCategory={selectedCategory} onSelectCategory={setSelectedCategory} contentContainerStyle={styles.categoryList} />

        {isLoadingPlaces && places.length === 0 ? (
          <View style={styles.statePad}>
            <StateBanner variant="loading" title="Loading nearby places..." message="Querying places around your selected location." />
          </View>
        ) : placesError && places.length === 0 ? (
          <View style={styles.statePad}>
            <StateBanner variant="error" title="Unable to reach CrowdLens" message={placesError} actionLabel="Retry" onAction={() => loadNearbyPlaces()} />
          </View>
        ) : (
          <>
            {!isFiltering && lessCrowdedPlaces.length > 0 ? (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionTitleRow}>
                    <Sparkles size={16} color={COLORS.quiet} strokeWidth={2} />
                    <Text style={TYPOGRAPHY.sectionTitle}>Less Crowded Nearby</Text>
                  </View>
                </View>
                <FlatList
                  horizontal
                  data={lessCrowdedPlaces}
                  keyExtractor={(item) => `quiet-${item.id}`}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.horizontalList}
                  renderItem={({ item }) => <PlaceCard place={item} distanceKm={item.distanceKm} compact onPress={() => openPlace(item.id)} />}
                />
              </View>
            ) : null}

            {!isFiltering && trendingPlaces.length > 0 ? (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <View style={styles.sectionTitleRow}>
                    <TrendingUp size={16} color={COLORS.accent} strokeWidth={2} />
                    <Text style={TYPOGRAPHY.sectionTitle}>Trending Now</Text>
                  </View>
                </View>
                <FlatList
                  horizontal
                  data={trendingPlaces}
                  keyExtractor={(item) => `trend-${item.id}`}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.horizontalList}
                  renderItem={({ item }) => <PlaceCard place={item} distanceKm={item.distanceKm} compact onPress={() => openPlace(item.id)} />}
                />
              </View>
            ) : null}

            {!isFiltering && recentlyViewedPlaces.length > 0 ? (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={TYPOGRAPHY.sectionTitle}>Recently Viewed</Text>
                </View>
                <FlatList
                  horizontal
                  data={recentlyViewedPlaces}
                  keyExtractor={(item) => `recent-${item.id}`}
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.horizontalList}
                  renderItem={({ item }) => <PlaceCard place={item} distanceKm={item.distanceKm} compact onPress={() => openPlace(item.id)} />}
                />
              </View>
            ) : null}

            <View style={styles.nearbySection}>
              <View style={styles.nearbyHeaderRow}>
                <Text style={TYPOGRAPHY.sectionTitle}>{isFiltering ? 'Matching Places' : 'Nearby Places'}</Text>
                <Text style={styles.countLabel}>{filteredPlaces.length} {filteredPlaces.length === 1 ? 'place' : 'places'}</Text>
              </View>

              {filteredPlaces.length === 0 ? (
                <View style={styles.emptyStack}>
                  <StateBanner
                    variant="empty"
                    title={places.length === 0 ? 'No CrowdLens places in your area yet' : 'No matching places found'}
                    message={
                      places.length === 0
                        ? 'Find your locality gym, market, or cafe via OpenStreetMap or add it manually to start reporting.'
                        : 'Try clearing your search text, or add this place to your locality.'
                    }
                    actionLabel="Add Place in Your Area"
                    onAction={() => setAddPlaceVisible(true)}
                  />
                  {places.length === 0 ? (
                    <Pressable onPress={() => loadPlaces()} style={({ pressed }) => [styles.fallbackAllBtn, pressed && styles.pressed]}>
                      <Text style={styles.fallbackAllText}>Or Browse All Demo Seeded Places</Text>
                    </Pressable>
                  ) : (
                    <Pressable onPress={() => { setSearchQuery(''); setSelectedCategory('all'); }} style={({ pressed }) => [styles.fallbackAllBtn, pressed && styles.pressed]}>
                      <Text style={styles.fallbackAllText}>Reset Search & Category Filters</Text>
                    </Pressable>
                  )}
                </View>
              ) : (
                <View style={styles.cardsColumn}>
                  {filteredPlaces.map((place) => (
                    <PlaceCard key={place.id} place={place} distanceKm={place.distanceKm} onPress={() => openPlace(place.id)} />
                  ))}
                </View>
              )}
            </View>
          </>
        )}
      </ScrollView>

      <Modal visible={locationModalVisible} transparent animationType="fade" onRequestClose={() => setLocationModalVisible(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setLocationModalVisible(false)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={TYPOGRAPHY.sectionTitle}>Location & Area</Text>
              <Pressable onPress={() => setLocationModalVisible(false)} hitSlop={8}>
                <X size={20} color={COLORS.textSecondary} strokeWidth={2} />
              </Pressable>
            </View>

            <Pressable onPress={handleUseGps} disabled={isLocating} style={({ pressed }) => [styles.gpsBtn, pressed && styles.pressed]}>
              {isLocating ? (
                <ActivityIndicator size="small" color={COLORS.accentText} />
              ) : (
                <>
                  <Navigation size={15} color={COLORS.accentText} strokeWidth={2} />
                  <Text style={styles.gpsBtnText}>Use My Current GPS Location</Text>
                </>
              )}
            </Pressable>

            {gpsNotice || locationStatus === 'denied' ? (
              <View style={styles.gpsNoticeBox}>
                <Text style={styles.gpsNoticeText}>
                  {gpsNotice || 'Location permission denied. Select a manual area below to continue browsing.'}
                </Text>
                <Pressable onPress={() => Linking.openSettings()} hitSlop={6}>
                  <Text style={styles.settingsLink}>Open Android Settings</Text>
                </Pressable>
              </View>
            ) : null}

            <Text style={styles.manualHeading}>Manual Browse Areas</Text>

            {FALLBACK_MANUAL_LOCATIONS.map((loc) => {
              const isSelected = loc.id === selectedLocation.id;
              return (
                <Pressable
                  key={loc.id}
                  onPress={() => {
                    setSelectedLocation(loc, 'manual');
                    setLocationModalVisible(false);
                    loadNearbyPlaces({ latitude: loc.latitude, longitude: loc.longitude });
                  }}
                  style={[styles.locationOption, isSelected && styles.locationOptionActive]}
                >
                  <MapPin size={16} color={isSelected ? COLORS.accent : COLORS.textSecondary} strokeWidth={2} />
                  <Text style={[styles.locationOptionText, isSelected && styles.locationOptionTextActive]}>{loc.label}</Text>
                </Pressable>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
      <AddPlaceModal
        visible={addPlaceVisible}
        onClose={() => setAddPlaceVisible(false)}
        onPlaceAdded={(newPlace) => {
          if (newPlace?.id) router.push(`/place/${newPlace.id}`);
        }}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scrollContent: { paddingBottom: SPACING.xl },
  headerBlock: { paddingHorizontal: SPACING.base, paddingTop: SPACING.md, paddingBottom: SPACING.md },
  headerActionsRow: { marginTop: 6, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm },
  locationPill: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: COLORS.accentLight, paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADIUS.pill },
  locationText: { flex: 1, fontSize: 13, fontWeight: '500', color: COLORS.accent },
  addLocalBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.accent, paddingHorizontal: 11, paddingVertical: 7, borderRadius: RADIUS.pill },
  addLocalBtnText: { fontSize: 12, fontWeight: '600', color: COLORS.accentText },
  emptyStack: { gap: SPACING.sm },
  fallbackAllBtn: { alignItems: 'center', paddingVertical: 10 },
  fallbackAllText: { fontSize: 13, fontWeight: '600', color: COLORS.accent },
  pressed: { opacity: 0.78 },
  searchBox: { marginHorizontal: SPACING.base, flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, height: 46 },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  categoryList: { paddingHorizontal: SPACING.base, paddingVertical: SPACING.md },
  statePad: { paddingHorizontal: SPACING.base, marginTop: SPACING.sm },
  section: { marginTop: SPACING.xs, marginBottom: SPACING.base },
  sectionHeader: { paddingHorizontal: SPACING.base, marginBottom: SPACING.sm },
  sectionTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  horizontalList: { paddingHorizontal: SPACING.base, gap: SPACING.md },
  nearbySection: { paddingHorizontal: SPACING.base, marginTop: SPACING.xs },
  nearbyHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.md },
  countLabel: { fontSize: 12, fontWeight: '500', color: COLORS.textSecondary },
  cardsColumn: { gap: SPACING.md },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(30, 35, 29, 0.45)', justifyContent: 'center', paddingHorizontal: SPACING.base },
  modalCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.lg, borderWidth: 1, borderColor: COLORS.border },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.md },
  gpsBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, backgroundColor: COLORS.accent, borderRadius: RADIUS.md, minHeight: 44, marginBottom: SPACING.md },
  gpsBtnText: { fontSize: 14, fontWeight: '600', color: COLORS.accentText },
  gpsNoticeBox: { backgroundColor: COLORS.surfaceMuted, borderRadius: RADIUS.md, padding: SPACING.md, marginBottom: SPACING.md, gap: 4 },
  gpsNoticeText: { fontSize: 12, lineHeight: 17, color: COLORS.textSecondary },
  settingsLink: { fontSize: 12, fontWeight: '600', color: COLORS.accent },
  manualHeading: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary, marginBottom: SPACING.sm },
  locationOption: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, padding: SPACING.md, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border, marginBottom: SPACING.sm },
  locationOptionActive: { borderColor: COLORS.accent, backgroundColor: COLORS.accentLight },
  locationOptionText: { fontSize: 14, fontWeight: '500', color: COLORS.textPrimary },
  locationOptionTextActive: { color: COLORS.accent, fontWeight: '600' },
});
