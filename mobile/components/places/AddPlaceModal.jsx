import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { MapPin, Navigation, Plus, Search, X } from 'lucide-react-native';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../../constants/colors';
import { PLACE_CATEGORIES } from '../../constants/config';
import { searchExternalPlaces } from '../../services/placeService';
import { useAppStore } from '../../store/appStore';
import { formatDistance, getCategoryLabel } from '../../utils/crowdHelpers';
import FormInput from '../common/FormInput';

const CREATABLE_CATEGORIES = PLACE_CATEGORIES.filter((c) => c.id !== 'all');

// Lets users find a local gym, market, or venue via OpenStreetMap or add it manually at their GPS coordinates.
export default function AddPlaceModal({ visible, onClose, onPlaceAdded, initialCoordinates = null }) {
  const selectedLocation = useAppStore((state) => state.selectedLocation);
  const locationMode = useAppStore((state) => state.locationMode);
  const detectUserLocation = useAppStore((state) => state.detectUserLocation);
  const addPlace = useAppStore((state) => state.addPlace);

  const activeLat = initialCoordinates?.latitude ?? selectedLocation.latitude;
  const activeLng = initialCoordinates?.longitude ?? selectedLocation.longitude;

  const [osmQuery, setOsmQuery] = useState('');
  const [osmResults, setOsmResults] = useState([]);
  const [osmNote, setOsmNote] = useState('');
  const [isSearchingOsm, setIsSearchingOsm] = useState(false);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('gym');
  const [address, setAddress] = useState(selectedLocation.label || '');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setAddress(selectedLocation.label || '');
      setErrorMsg('');
      setOsmNote('');
    }
  }, [visible, selectedLocation.label]);

  const handleSearchOsm = async () => {
    const q = osmQuery.trim();
    if (!q) return;
    setIsSearchingOsm(true);
    setOsmNote('');
    setErrorMsg('');
    try {
      const { results, fallbackNote } = await searchExternalPlaces({ query: q, lat: activeLat, lng: activeLng });
      setOsmResults(results);
      if (fallbackNote) setOsmNote(fallbackNote);
      else if (results.length === 0) setOsmNote('No OpenStreetMap matches nearby. Add it manually below.');
    } catch (err) {
      setOsmNote(err.message || 'Search unavailable. Add the place manually below.');
    } finally {
      setIsSearchingOsm(false);
    }
  };

  const handleSelectOsmResult = async (item) => {
    setIsSaving(true);
    setErrorMsg('');
    try {
      const created = await addPlace({
        name: item.name,
        category: item.category || 'other',
        address: item.address,
        latitude: item.latitude,
        longitude: item.longitude,
      });
      setOsmQuery('');
      setOsmResults([]);
      onPlaceAdded?.(created);
      onClose?.();
    } catch (err) {
      setErrorMsg(err.message || 'Could not add selected place.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCreateManual = async () => {
    setErrorMsg('');
    if (name.trim().length < 2) return setErrorMsg('Please enter the place name (at least 2 characters).');
    if (address.trim().length < 2) return setErrorMsg('Please enter the locality or street address.');

    setIsSaving(true);
    try {
      const created = await addPlace({
        name: name.trim(),
        category,
        address: address.trim(),
        latitude: activeLat,
        longitude: activeLng,
      });
      setName('');
      setOsmQuery('');
      setOsmResults([]);
      onPlaceAdded?.(created);
      onClose?.();
    } catch (err) {
      setErrorMsg(err.message || 'Could not save this place.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <View style={styles.sheet}>
          <View style={styles.header}>
            <View>
              <Text style={TYPOGRAPHY.sectionTitle}>Add Place in Your Area</Text>
              <Text style={styles.coordsHint}>
                {locationMode === 'gps' ? 'Using your GPS' : 'Using active area'}: {selectedLocation.label}
              </Text>
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={20} color={COLORS.textSecondary} strokeWidth={2} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* Find nearby via free OpenStreetMap Nominatim */}
            <Text style={styles.blockLabel}>Search real places near you</Text>
            <View style={styles.searchRow}>
              <View style={styles.searchInputBox}>
                <Search size={16} color={COLORS.textSecondary} strokeWidth={2} />
                <TextInput
                  style={styles.searchInput}
                  value={osmQuery}
                  onChangeText={setOsmQuery}
                  placeholder="e.g. local gym, market, cafe..."
                  placeholderTextColor={COLORS.textSecondary}
                  returnKeyType="search"
                  onSubmitEditing={handleSearchOsm}
                />
              </View>
              <Pressable onPress={handleSearchOsm} disabled={isSearchingOsm} style={styles.findBtn}>
                {isSearchingOsm ? <ActivityIndicator size="small" color={COLORS.accentText} /> : <Text style={styles.findBtnText}>Find</Text>}
              </Pressable>
            </View>

            {osmNote ? <Text style={styles.noteText}>{osmNote}</Text> : null}

            {osmResults.length > 0 ? (
              <View style={styles.resultsBox}>
                {osmResults.slice(0, 5).map((item) => (
                  <Pressable key={item.externalId} onPress={() => handleSelectOsmResult(item)} disabled={isSaving} style={styles.resultRow}>
                    <View style={styles.resultInfo}>
                      <Text style={styles.resultName} numberOfLines={1}>{item.name}</Text>
                      <Text style={styles.resultMeta} numberOfLines={1}>
                        {getCategoryLabel(item.category)} • {formatDistance(item.distanceKm)} • {item.address}
                      </Text>
                    </View>
                    <View style={styles.usePill}>
                      <Plus size={14} color={COLORS.accent} strokeWidth={2} />
                      <Text style={styles.usePillText}>Use</Text>
                    </View>
                  </Pressable>
                ))}
              </View>
            ) : null}

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR ADD MANUALLY</Text>
              <View style={styles.dividerLine} />
            </View>

            <FormInput label="Place name" value={name} onChangeText={setName} placeholder="e.g. Sunrise Gym or Central Market" leftIcon={MapPin} />

            <Text style={styles.catLabel}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
              {CREATABLE_CATEGORIES.map((cat) => {
                const isSelected = category === cat.id;
                return (
                  <Pressable key={cat.id} onPress={() => setCategory(cat.id)} style={[styles.catChip, isSelected && styles.catChipActive]}>
                    <Text style={[styles.catChipText, isSelected && styles.catChipTextActive]}>{cat.label}</Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <FormInput label="Locality / Address" value={address} onChangeText={setAddress} placeholder="Neighborhood, street, city" leftIcon={Navigation} />

            <Pressable onPress={() => detectUserLocation()} style={styles.refreshGpsLink}>
              <Navigation size={13} color={COLORS.accent} strokeWidth={2} />
              <Text style={styles.refreshGpsText}>Refresh my current GPS coordinates</Text>
            </Pressable>

            {errorMsg ? <Text style={styles.errorText}>{errorMsg}</Text> : null}

            <Pressable onPress={handleCreateManual} disabled={isSaving} style={({ pressed }) => [styles.saveBtn, pressed && styles.pressed]}>
              {isSaving ? <ActivityIndicator size="small" color={COLORS.accentText} /> : <Text style={styles.saveBtnText}>Save & Select Place</Text>}
            </Pressable>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(30, 35, 29, 0.45)', justifyContent: 'flex-end' },
  sheet: { maxHeight: '88%', backgroundColor: COLORS.surface, borderTopLeftRadius: RADIUS.lg, borderTopRightRadius: RADIUS.lg, padding: SPACING.lg, borderTopWidth: 1, borderColor: COLORS.border },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: SPACING.base },
  coordsHint: { marginTop: 2, fontSize: 12, color: COLORS.accent, fontWeight: '500' },
  blockLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 6 },
  searchRow: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.sm },
  searchInputBox: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, height: 44 },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.textPrimary },
  findBtn: { backgroundColor: COLORS.accent, borderRadius: RADIUS.md, paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center', minWidth: 64 },
  findBtnText: { fontSize: 14, fontWeight: '600', color: COLORS.accentText },
  noteText: { fontSize: 12, color: COLORS.textSecondary, marginBottom: SPACING.sm },
  resultsBox: { gap: SPACING.xs, marginBottom: SPACING.sm },
  resultRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACING.sm, padding: SPACING.sm, borderRadius: RADIUS.md, backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border },
  resultInfo: { flex: 1 },
  resultName: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary },
  resultMeta: { marginTop: 2, fontSize: 11, color: COLORS.textSecondary },
  usePill: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: COLORS.accentLight, paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADIUS.pill },
  usePillText: { fontSize: 12, fontWeight: '600', color: COLORS.accent },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginVertical: SPACING.md },
  dividerLine: { flex: 1, height: 1, backgroundColor: COLORS.border },
  dividerText: { fontSize: 11, fontWeight: '600', color: COLORS.textSecondary },
  catLabel: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 6 },
  catRow: { gap: SPACING.xs, paddingBottom: SPACING.md },
  catChip: { borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.background, borderRadius: RADIUS.pill, paddingHorizontal: 12, paddingVertical: 7 },
  catChipActive: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  catChipText: { fontSize: 12, fontWeight: '500', color: COLORS.textPrimary },
  catChipTextActive: { color: COLORS.accentText },
  refreshGpsLink: { flexDirection: 'row', alignItems: 'center', gap: 5, marginBottom: SPACING.md },
  refreshGpsText: { fontSize: 12, fontWeight: '600', color: COLORS.accent },
  errorText: { fontSize: 13, fontWeight: '500', color: COLORS.error, marginBottom: SPACING.sm },
  saveBtn: { backgroundColor: COLORS.accent, borderRadius: RADIUS.md, minHeight: 48, justifyContent: 'center', alignItems: 'center', marginBottom: SPACING.sm },
  saveBtnText: { fontSize: 15, fontWeight: '600', color: COLORS.accentText },
  pressed: { opacity: 0.82 },
});
