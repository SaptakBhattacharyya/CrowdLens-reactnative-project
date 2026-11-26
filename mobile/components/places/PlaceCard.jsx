import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Clock, MapPin, MessageSquare } from 'lucide-react-native';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../../constants/colors';
import { formatDistance, formatTimeAgo, getCategoryLabel } from '../../utils/crowdHelpers';
import CrowdBadge from '../common/CrowdBadge';

// Displays a place with its crowd badge, category, distance, recency, and report count.
export default function PlaceCard({
  place,
  distanceKm,
  onPress,
  compact = false,
}) {
  const categoryLabel = getCategoryLabel(place.category);
  const distanceLabel = formatDistance(distanceKm);
  const updatedLabel = place.lastReportedAt
    ? formatTimeAgo(place.lastReportedAt)
    : 'Needs reports';
  const reportsCount = place.recentReportsCount || 0;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        compact && styles.cardCompact,
        pressed && styles.pressed,
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.titleBlock}>
          <Text style={styles.name} numberOfLines={1}>
            {place.name}
          </Text>
          <Text style={styles.category} numberOfLines={1}>
            {categoryLabel}
          </Text>
        </View>
        <CrowdBadge status={place.currentCrowdStatus} size={compact ? 'sm' : 'md'} />
      </View>

      {!compact && place.address ? (
        <Text style={styles.address} numberOfLines={1}>
          {place.address}
        </Text>
      ) : null}

      <View style={styles.metaRow}>
        <View style={styles.metaItem}>
          <MapPin size={13} color={COLORS.textSecondary} strokeWidth={2} />
          <Text style={styles.metaText}>{distanceLabel}</Text>
        </View>

        <View style={styles.metaItem}>
          <Clock size={13} color={COLORS.textSecondary} strokeWidth={2} />
          <Text style={styles.metaText}>{updatedLabel}</Text>
        </View>

        <View style={styles.metaItem}>
          <MessageSquare size={13} color={COLORS.textSecondary} strokeWidth={2} />
          <Text style={styles.metaText}>
            {reportsCount} {reportsCount === 1 ? 'report' : 'reports'}
          </Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.base,
  },
  cardCompact: { width: 248, padding: SPACING.md },
  pressed: { opacity: 0.85 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  titleBlock: { flex: 1 },
  name: { ...TYPOGRAPHY.cardTitle },
  category: { marginTop: 2, fontSize: 12, fontWeight: '500', color: COLORS.textSecondary },
  address: { marginTop: SPACING.sm, fontSize: 13, color: COLORS.textSecondary },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: SPACING.md,
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceMuted,
  },
  metaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  metaText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '500' },
});
