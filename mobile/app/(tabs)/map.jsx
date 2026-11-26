import { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowRight, Clock, LocateFixed, MapPin, Navigation, Plus, RefreshCw, X } from 'lucide-react-native';
import CrowdBadge from '../../components/common/CrowdBadge';
import AddPlaceModal from '../../components/places/AddPlaceModal';
import CategoryFilterBar from '../../components/places/CategoryFilterBar';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../../constants/colors';
import { subscribeToPlaceUpdates } from '../../services/socketService';
import { useAppStore } from '../../store/appStore';
import { calculateDistanceKm, formatDistance, formatTimeAgo, getCategoryLabel, getCrowdMeta } from '../../utils/crowdHelpers';

export default function MapScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const mapRef = useRef(null);

  const places = useAppStore((state) => state.places);
  const hasLoadedPlaces = useAppStore((state) => state.hasLoadedPlaces);
  const isLoadingPlaces = useAppStore((state) => state.isLoadingPlaces);
  const loadNearbyPlaces = useAppStore((state) => state.loadNearbyPlaces);
  const detectUserLocation = useAppStore((state) => state.detectUserLocation);
  const selectedLocation = useAppStore((state) => state.selectedLocation);
  const locationPermissionGranted = useAppStore((state) => state.locationPermissionGranted);
  const locationStatus = useAppStore((state) => state.locationStatus);
  const isLocating = useAppStore((state) => state.isLocating);
  const focusedMapPlaceId = useAppStore((state) => state.focusedMapPlaceId);
  const setFocusedMapPlaceId = useAppStore((state) => state.setFocusedMapPlaceId);
  const setPreselectedReportPlaceId = useAppStore((state) => state.setPreselectedReportPlaceId);
  const applyRealtimePlaceUpdate = useAppStore((state) => state.applyRealtimePlaceUpdate);

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedPlaceId, setSelectedPlaceId] = useState(null);
  const [pendingRegion, setPendingRegion] = useState(null);
  const [isSearchingArea, setIsSearchingArea] = useState(false);
  const [addPlaceVisible, setAddPlaceVisible] = useState(false);
  const [droppedCoords, setDroppedCoords] = useState(null);

  useEffect(() => {
    if (!selectedPlaceId) return undefined;
    return subscribeToPlaceUpdates(selectedPlaceId, (payload) => {
      applyRealtimePlaceUpdate(payload);
    });
  }, [selectedPlaceId, applyRealtimePlaceUpdate]);

  useEffect(() => {
    if (!hasLoadedPlaces && !isLoadingPlaces) loadNearbyPlaces();
  }, [hasLoadedPlaces, isLoadingPlaces, loadNearbyPlaces]);

  // Animate map whenever selectedLocation updates (e.g., GPS detected or area changed)
  useEffect(() => {
    mapRef.current?.animateToRegion(
      { latitude: selectedLocation.latitude, longitude: selectedLocation.longitude, latitudeDelta: 0.035, longitudeDelta: 0.035 },
      350
    );
  }, [selectedLocation.latitude, selectedLocation.longitude]);

  const visiblePlaces = useMemo(
    () =>
      places.filter(
        (p) =>
          typeof p.latitude === 'number' &&
          typeof p.longitude === 'number' &&
          (selectedCategory === 'all' || p.category === selectedCategory)
      ),
    [places, selectedCategory]
  );

  const selectedPlace = useMemo(
    () => visiblePlaces.find((p) => p.id === selectedPlaceId) || null,
    [visiblePlaces, selectedPlaceId]
  );

  useEffect(() => {
    if (!focusedMapPlaceId) return;
    const target = places.find((p) => p.id === focusedMapPlaceId);
    if (target && typeof target.latitude === 'number') {
      setSelectedCategory('all');
      setSelectedPlaceId(target.id);
      mapRef.current?.animateToRegion(
        { latitude: target.latitude, longitude: target.longitude, latitudeDelta: 0.015, longitudeDelta: 0.015 },
        350
      );
    }
    setFocusedMapPlaceId(null);
  }, [focusedMapPlaceId, places, setFocusedMapPlaceId]);

  const handleRecenterOrLocate = async () => {
    if (!locationPermissionGranted) {
      const res = await detectUserLocation();
      if (res.granted && res.location) return;
    }
    mapRef.current?.animateToRegion(
      { latitude: selectedLocation.latitude, longitude: selectedLocation.longitude, latitudeDelta: 0.035, longitudeDelta: 0.035 },
      350
    );
  };

  const handleSearchThisArea = async () => {
    if (!pendingRegion) return;
    setIsSearchingArea(true);
    await loadNearbyPlaces({
      latitude: pendingRegion.latitude,
      longitude: pendingRegion.longitude,
      category: selectedCategory,
      silent: true,
    });
    setPendingRegion(null);
    setIsSearchingArea(false);
  };

  const selectedDistance = selectedPlace
    ? calculateDistanceKm(selectedLocation.latitude, selectedLocation.longitude, selectedPlace.latitude, selectedPlace.longitude)
    : null;

  return (
    <View style={styles.container}>
      <MapView
        ref={mapRef}
        style={styles.map}
        showsUserLocation={locationPermissionGranted}
        showsMyLocationButton={false}
        initialRegion={{
          latitude: selectedLocation.latitude,
          longitude: selectedLocation.longitude,
          latitudeDelta: 0.035,
          longitudeDelta: 0.035,
        }}
        onPress={() => setSelectedPlaceId(null)}
        onLongPress={(e) => {
          setDroppedCoords(e.nativeEvent.coordinate);
          setAddPlaceVisible(true);
        }}
        onRegionChangeComplete={(region) => {
          const movedKm = calculateDistanceKm(
            selectedLocation.latitude,
            selectedLocation.longitude,
            region.latitude,
            region.longitude
          );
          if (typeof movedKm === 'number' && movedKm > 0.8) setPendingRegion(region);
        }}
      >
        {visiblePlaces.map((place) => {
          const meta = getCrowdMeta(place.currentCrowdStatus);
          const isSelected = place.id === selectedPlaceId;

          return (
            <Marker
              key={place.id}
              coordinate={{ latitude: place.latitude, longitude: place.longitude }}
              onPress={() => setSelectedPlaceId(place.id)}
              anchor={{ x: 0.5, y: 0.5 }}
              tracksViewChanges={false}
            >
              <View style={[styles.markerOuter, { backgroundColor: meta.color }, isSelected && styles.markerOuterSelected]}>
                <View style={styles.markerInner} />
              </View>
            </Marker>
          );
        })}
      </MapView>

      <View style={[styles.topOverlay, { paddingTop: insets.top + SPACING.sm }]}>
        <View style={styles.topRow}>
          <View style={styles.areaPill}>
            {locationPermissionGranted ? (
              <Navigation size={13} color={COLORS.accent} strokeWidth={2} />
            ) : (
              <MapPin size={14} color={COLORS.accent} strokeWidth={2} />
            )}
            <Text style={styles.areaText} numberOfLines={1}>
              {locationStatus === 'denied' ? `Manual: ${selectedLocation.label}` : selectedLocation.label}
            </Text>
          </View>

          <View style={styles.mapBtnGroup}>
            <Pressable onPress={() => setAddPlaceVisible(true)} style={({ pressed }) => [styles.addMapBtn, pressed && styles.pressed]} accessibilityLabel="Add place at location">
              <Plus size={18} color={COLORS.accentText} strokeWidth={2.2} />
            </Pressable>
            <Pressable onPress={handleRecenterOrLocate} style={({ pressed }) => [styles.recenterBtn, pressed && styles.pressed]} accessibilityLabel="Recenter or detect GPS location">
              {isLocating ? (
                <ActivityIndicator size="small" color={COLORS.accent} />
              ) : (
                <LocateFixed size={18} color={COLORS.textPrimary} strokeWidth={2} />
              )}
            </Pressable>
          </View>
        </View>

        <CategoryFilterBar
          selectedCategory={selectedCategory}
          onSelectCategory={(cat) => { setSelectedCategory(cat); setSelectedPlaceId(null); }}
          contentContainerStyle={styles.categoryScroll}
        />

        {pendingRegion ? (
          <Pressable onPress={handleSearchThisArea} disabled={isSearchingArea} style={({ pressed }) => [styles.searchAreaBtn, pressed && styles.pressed]}>
            {isSearchingArea ? (
              <ActivityIndicator size="small" color={COLORS.accentText} />
            ) : (
              <>
                <RefreshCw size={13} color={COLORS.accentText} strokeWidth={2} />
                <Text style={styles.searchAreaText}>Search this area</Text>
              </>
            )}
          </Pressable>
        ) : null}
      </View>

      {selectedPlace ? (
        <View style={styles.bottomCardWrap}>
          <View style={styles.placeCard}>
            <View style={styles.cardHeader}>
              <View style={styles.cardTitleWrap}>
                <Text style={TYPOGRAPHY.cardTitle} numberOfLines={1}>{selectedPlace.name}</Text>
                <Text style={styles.cardCategory}>{getCategoryLabel(selectedPlace.category)} • {formatDistance(selectedDistance)}</Text>
              </View>

              <Pressable onPress={() => setSelectedPlaceId(null)} hitSlop={8} accessibilityLabel="Close place preview">
                <X size={18} color={COLORS.textSecondary} strokeWidth={2} />
              </Pressable>
            </View>

            <View style={styles.cardMetaRow}>
              <CrowdBadge status={selectedPlace.currentCrowdStatus} />
              <View style={styles.timeMeta}>
                <Clock size={13} color={COLORS.textSecondary} strokeWidth={2} />
                <Text style={styles.timeMetaText}>
                  {selectedPlace.lastReportedAt ? formatTimeAgo(selectedPlace.lastReportedAt) : 'No recent reports'}
                </Text>
              </View>
            </View>

            <View style={styles.cardActions}>
              <Pressable onPress={() => router.push(`/place/${selectedPlace.id}`)} style={({ pressed }) => [styles.detailsBtn, pressed && styles.pressed]}>
                <Text style={styles.detailsBtnText}>View Details</Text>
                <ArrowRight size={16} color={COLORS.accentText} strokeWidth={2} />
              </Pressable>

              <Pressable
                onPress={() => {
                  setPreselectedReportPlaceId(selectedPlace.id);
                  router.push('/(tabs)/report');
                }}
                style={({ pressed }) => [styles.quickReportBtn, pressed && styles.pressed]}
              >
                <Plus size={16} color={COLORS.accent} strokeWidth={2} />
                <Text style={styles.quickReportText}>Report</Text>
              </Pressable>
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.legendBar}>
          {[
            { label: 'Quiet', color: COLORS.quiet },
            { label: 'Moderate', color: COLORS.moderate },
            { label: 'Busy', color: COLORS.busy },
            { label: 'Packed', color: COLORS.packed },
          ].map((item) => (
            <View key={item.label} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: item.color }]} />
              <Text style={styles.legendLabel}>{item.label}</Text>
            </View>
          ))}
        </View>
      )}

      <AddPlaceModal
        visible={addPlaceVisible}
        onClose={() => { setAddPlaceVisible(false); setDroppedCoords(null); }}
        initialCoordinates={droppedCoords || (pendingRegion ? { latitude: pendingRegion.latitude, longitude: pendingRegion.longitude } : null)}
        onPlaceAdded={(newPlace) => {
          if (newPlace?.id) {
            setSelectedCategory('all');
            setSelectedPlaceId(newPlace.id);
            mapRef.current?.animateToRegion(
              { latitude: newPlace.latitude, longitude: newPlace.longitude, latitudeDelta: 0.015, longitudeDelta: 0.015 },
              350
            );
          }
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  map: { flex: 1 },
  topOverlay: { position: 'absolute', top: 0, left: 0, right: 0 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: SPACING.base, marginBottom: SPACING.sm },
  areaPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 8, maxWidth: '80%' },
  areaText: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary },
  mapBtnGroup: { flexDirection: 'row', alignItems: 'center', gap: SPACING.xs },
  addMapBtn: { width: 38, height: 38, borderRadius: RADIUS.pill, backgroundColor: COLORS.accent, alignItems: 'center', justifyContent: 'center' },
  recenterBtn: { width: 38, height: 38, borderRadius: RADIUS.pill, backgroundColor: COLORS.surface, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.8 },
  categoryScroll: { paddingHorizontal: SPACING.base, paddingBottom: SPACING.xs },
  searchAreaBtn: { alignSelf: 'center', marginTop: SPACING.sm, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.darkSurface, paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.pill },
  searchAreaText: { fontSize: 12, fontWeight: '600', color: COLORS.darkText },
  markerOuter: { width: 24, height: 24, borderRadius: 12, borderWidth: 2.5, borderColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  markerOuterSelected: { width: 30, height: 30, borderRadius: 15, borderColor: COLORS.darkSurface },
  markerInner: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#FFFFFF' },
  bottomCardWrap: { position: 'absolute', left: SPACING.base, right: SPACING.base, bottom: SPACING.base },
  placeCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.border, padding: SPACING.base },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: SPACING.sm },
  cardTitleWrap: { flex: 1 },
  cardCategory: { marginTop: 2, fontSize: 12, color: COLORS.textSecondary, fontWeight: '500' },
  cardMetaRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: SPACING.md },
  timeMeta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  timeMetaText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '500' },
  cardActions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginTop: SPACING.base },
  detailsBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, backgroundColor: COLORS.accent, borderRadius: RADIUS.md, paddingVertical: 11 },
  detailsBtnText: { fontSize: 14, fontWeight: '600', color: COLORS.accentText },
  quickReportBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.accentLight, borderRadius: RADIUS.md, paddingHorizontal: 14, paddingVertical: 11 },
  quickReportText: { fontSize: 14, fontWeight: '600', color: COLORS.accent },
  legendBar: { position: 'absolute', alignSelf: 'center', bottom: SPACING.base, flexDirection: 'row', alignItems: 'center', gap: SPACING.md, backgroundColor: COLORS.darkSurface, paddingHorizontal: 14, paddingVertical: 8, borderRadius: RADIUS.pill },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendLabel: { fontSize: 11, fontWeight: '500', color: COLORS.darkText },
});
