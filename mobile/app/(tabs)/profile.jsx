import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Bell, Bookmark, Edit3, LogOut, Mail, MapPin, ShieldCheck, Trash2, User, X } from 'lucide-react-native';
import AppScreen from '../../components/common/AppScreen';
import CrowdBadge from '../../components/common/CrowdBadge';
import FormInput from '../../components/common/FormInput';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../../constants/colors';
import { requestNotificationPermission, sendLocalCrowdAlert } from '../../services/notificationService';
import { useAppStore } from '../../store/appStore';
import { useAuthStore } from '../../store/authStore';
import { getCategoryLabel, getContributionLevel } from '../../utils/crowdHelpers';

export default function ProfileScreen() {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const refreshUser = useAuthStore((state) => state.refreshUser);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const logout = useAuthStore((state) => state.logout);

  const savedPlaces = useAppStore((state) => state.savedPlaces);
  const loadSavedPlaces = useAppStore((state) => state.loadSavedPlaces);
  const toggleSavePlace = useAppStore((state) => state.toggleSavePlace);
  const selectedLocation = useAppStore((state) => state.selectedLocation);
  const resetUserSessionData = useAppStore((state) => state.resetUserSessionData);

  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editName, setEditName] = useState(user?.name || '');
  const [editEmail, setEditEmail] = useState(user?.email || '');
  const [editError, setEditError] = useState('');
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  useEffect(() => {
    refreshUser();
    loadSavedPlaces();
  }, [refreshUser, loadSavedPlaces]);

  const initials = (user?.name || 'CM')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  const reputationPoints = user?.reputation ?? 0;
  const reportsSubmitted = user?.reportsSubmitted ?? 0;
  const contributionLevel = getContributionLevel(reputationPoints);

  const openEditModal = () => {
    setEditName(user?.name || '');
    setEditEmail(user?.email || '');
    setEditError('');
    setEditModalVisible(true);
  };

  const handleSaveProfile = async () => {
    const trimmedName = editName.trim();
    const trimmedEmail = editEmail.trim().toLowerCase();
    if (trimmedName.length < 2) return setEditError('Please enter a valid full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) return setEditError('Please enter a valid email address.');

    setIsSavingProfile(true);
    setEditError('');
    try {
      await updateProfile({ name: trimmedName, email: trimmedEmail });
      setEditModalVisible(false);
    } catch (error) {
      setEditError(error.message || 'Could not update profile.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleToggleNotifications = async (enabled) => {
    try {
      if (enabled) {
        const granted = await requestNotificationPermission();
        if (granted) {
          await sendLocalCrowdAlert('CrowdLens Alerts Enabled', 'You will receive alerts when saved places quiet down.');
        }
      }
      await updateProfile({ notificationsEnabled: enabled });
    } catch {
      // Keep current setting if network fails
    }
  };

  const handleLogout = async () => {
    resetUserSessionData();
    await logout();
  };

  return (
    <AppScreen padded={false}>
      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={TYPOGRAPHY.screenTitle}>Profile</Text>
          <Pressable onPress={openEditModal} style={({ pressed }) => [styles.editBtn, pressed && styles.pressed]}>
            <Edit3 size={15} color={COLORS.accent} strokeWidth={2} />
            <Text style={styles.editBtnText}>Edit</Text>
          </Pressable>
        </View>

        <View style={styles.profileCard}>
          <View style={styles.identityRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <View style={styles.identityInfo}>
              <Text style={styles.name}>{user?.name || 'CrowdLens Member'}</Text>
              <Text style={styles.email}>{user?.email || ''}</Text>
              <View style={styles.levelBadge}>
                <ShieldCheck size={13} color={COLORS.accent} strokeWidth={2} />
                <Text style={styles.levelText}>{contributionLevel}</Text>
              </View>
            </View>
          </View>

          <View style={styles.metricsRow}>
            <View style={styles.metricItem}>
              <Text style={styles.metricNum}>{reportsSubmitted}</Text>
              <Text style={styles.metricLabel}>Reports</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.metricItem}>
              <Text style={styles.metricNum}>{reputationPoints}</Text>
              <Text style={styles.metricLabel}>Reputation</Text>
            </View>
            <View style={styles.divider} />
            <View style={styles.metricItem}>
              <Text style={styles.metricNum}>{savedPlaces.length}</Text>
              <Text style={styles.metricLabel}>Saved</Text>
            </View>
          </View>
        </View>

        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Bookmark size={16} color={COLORS.accent} strokeWidth={2} />
            <Text style={TYPOGRAPHY.sectionTitle}>Saved Places</Text>
          </View>

          {savedPlaces.length === 0 ? (
            <Text style={styles.emptySavedText}>
              Bookmark places from Place Details to monitor their crowd status here.
            </Text>
          ) : (
            <View style={styles.savedList}>
              {savedPlaces.map((place) => (
                <Pressable key={place.id} onPress={() => router.push(`/place/${place.id}`)} style={({ pressed }) => [styles.savedItem, pressed && styles.pressed]}>
                  <View style={styles.savedInfo}>
                    <Text style={styles.savedName} numberOfLines={1}>{place.name}</Text>
                    <Text style={styles.savedCategory}>{getCategoryLabel(place.category)}</Text>
                  </View>

                  <CrowdBadge status={place.currentCrowdStatus} size="sm" />

                  <Pressable onPress={() => toggleSavePlace(place.id)} hitSlop={8} accessibilityLabel={`Remove ${place.name} from saved`}>
                    <Trash2 size={16} color={COLORS.textSecondary} strokeWidth={2} />
                  </Pressable>
                </Pressable>
              ))}
            </View>
          )}
        </View>

        <View style={styles.sectionCard}>
          <Text style={[TYPOGRAPHY.sectionTitle, styles.settingsTitle]}>Account Settings</Text>

          <View style={styles.settingRow}>
            <View style={styles.settingLeft}>
              <Bell size={18} color={COLORS.textSecondary} strokeWidth={2} />
              <View>
                <Text style={styles.settingLabel}>Crowd Alerts</Text>
                <Text style={styles.settingHint}>Notify when saved places turn Quiet</Text>
              </View>
            </View>
            <Switch
              value={user?.notificationsEnabled ?? true}
              onValueChange={handleToggleNotifications}
              trackColor={{ false: COLORS.border, true: COLORS.accentLight }}
              thumbColor={user?.notificationsEnabled ?? true ? COLORS.accent : '#FFFFFF'}
            />
          </View>

          <View style={[styles.settingRow, styles.settingRowLast]}>
            <View style={styles.settingLeft}>
              <MapPin size={18} color={COLORS.textSecondary} strokeWidth={2} />
              <View>
                <Text style={styles.settingLabel}>Default Area</Text>
                <Text style={styles.settingHint}>{selectedLocation.label}</Text>
              </View>
            </View>
          </View>
        </View>

        <Pressable onPress={handleLogout} style={({ pressed }) => [styles.logoutBtn, pressed && styles.pressed]}>
          <LogOut size={17} color={COLORS.packed} strokeWidth={2} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </Pressable>
      </ScrollView>

      <Modal visible={editModalVisible} transparent animationType="fade" onRequestClose={() => setEditModalVisible(false)}>
        <Pressable style={styles.modalBackdrop} onPress={() => setEditModalVisible(false)}>
          <Pressable style={styles.modalCard} onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={TYPOGRAPHY.sectionTitle}>Edit Profile</Text>
              <Pressable onPress={() => setEditModalVisible(false)} hitSlop={8}>
                <X size={20} color={COLORS.textSecondary} strokeWidth={2} />
              </Pressable>
            </View>

            {editError ? <Text style={styles.editErrorText}>{editError}</Text> : null}

            <FormInput label="Full name" value={editName} onChangeText={setEditName} leftIcon={User} autoCapitalize="words" />
            <FormInput label="Email" value={editEmail} onChangeText={setEditEmail} leftIcon={Mail} keyboardType="email-address" autoCapitalize="none" />

            <Pressable
              onPress={handleSaveProfile}
              disabled={isSavingProfile}
              style={({ pressed }) => [styles.saveProfileBtn, pressed && styles.pressed]}
            >
              {isSavingProfile ? (
                <ActivityIndicator size="small" color={COLORS.accentText} />
              ) : (
                <Text style={styles.saveProfileBtnText}>Save Changes</Text>
              )}
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: SPACING.base, gap: SPACING.base, paddingBottom: SPACING.xl },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: SPACING.xs },
  editBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: COLORS.accentLight, paddingHorizontal: 12, paddingVertical: 7, borderRadius: RADIUS.pill },
  editBtnText: { fontSize: 13, fontWeight: '600', color: COLORS.accent },
  pressed: { opacity: 0.8 },
  profileCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.border, padding: SPACING.base },
  identityRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  avatar: { width: 56, height: 56, borderRadius: 28, backgroundColor: COLORS.accent, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 18, fontWeight: '700', color: COLORS.accentText },
  identityInfo: { flex: 1 },
  name: { ...TYPOGRAPHY.sectionTitle },
  email: { marginTop: 2, fontSize: 13, color: COLORS.textSecondary },
  levelBadge: { marginTop: 6, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 5, backgroundColor: COLORS.accentLight, paddingHorizontal: 9, paddingVertical: 4, borderRadius: RADIUS.pill },
  levelText: { fontSize: 12, fontWeight: '600', color: COLORS.accent },
  metricsRow: { flexDirection: 'row', alignItems: 'center', marginTop: SPACING.base, paddingTop: SPACING.base, borderTopWidth: 1, borderTopColor: COLORS.surfaceMuted },
  metricItem: { flex: 1, alignItems: 'center' },
  divider: { width: 1, height: 28, backgroundColor: COLORS.border },
  metricNum: { fontSize: 17, fontWeight: '700', color: COLORS.textPrimary },
  metricLabel: { marginTop: 2, fontSize: 12, color: COLORS.textSecondary },
  sectionCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.border, padding: SPACING.base },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: SPACING.md },
  emptySavedText: { fontSize: 13, lineHeight: 18, color: COLORS.textSecondary },
  savedList: { gap: SPACING.sm },
  savedItem: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, backgroundColor: COLORS.background, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border, padding: SPACING.md },
  savedInfo: { flex: 1 },
  savedName: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  savedCategory: { marginTop: 2, fontSize: 12, color: COLORS.textSecondary },
  settingsTitle: { marginBottom: SPACING.md },
  settingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: SPACING.sm, borderBottomWidth: 1, borderBottomColor: COLORS.surfaceMuted },
  settingRowLast: { borderBottomWidth: 0, paddingBottom: 0 },
  settingLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md, flex: 1 },
  settingLabel: { fontSize: 14, fontWeight: '500', color: COLORS.textPrimary },
  settingHint: { marginTop: 1, fontSize: 12, color: COLORS.textSecondary },
  logoutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, backgroundColor: COLORS.packedBg, borderRadius: RADIUS.md, paddingVertical: 14, borderWidth: 1, borderColor: '#F3D2D0' },
  logoutText: { fontSize: 14, fontWeight: '600', color: COLORS.packed },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(30, 35, 29, 0.45)', justifyContent: 'center', paddingHorizontal: SPACING.base },
  modalCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, padding: SPACING.lg, borderWidth: 1, borderColor: COLORS.border },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.base },
  editErrorText: { marginBottom: SPACING.sm, fontSize: 13, fontWeight: '500', color: COLORS.error },
  saveProfileBtn: { backgroundColor: COLORS.accent, borderRadius: RADIUS.md, minHeight: 46, justifyContent: 'center', alignItems: 'center' },
  saveProfileBtnText: { fontSize: 14, fontWeight: '600', color: COLORS.accentText },
});
