import { StyleSheet, Text, View } from 'react-native';
import { RADIUS } from '../../constants/colors';
import { getCrowdMeta } from '../../utils/crowdHelpers';

// Compact status indicator badge using CrowdLens semantic crowd colors.
export default function CrowdBadge({ status, size = 'md' }) {
  const meta = getCrowdMeta(status);
  const isSmall = size === 'sm';

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: meta.background },
        isSmall && styles.badgeSmall,
      ]}
    >
      <View style={[styles.dot, { backgroundColor: meta.color }]} />
      <Text
        style={[
          styles.label,
          { color: meta.color },
          isSmall && styles.labelSmall,
        ]}
        numberOfLines={1}
      >
        {meta.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    alignSelf: 'flex-start',
  },
  badgeSmall: { paddingHorizontal: 8, paddingVertical: 4 },
  dot: { width: 7, height: 7, borderRadius: 4 },
  label: { fontSize: 12, fontWeight: '600' },
  labelSmall: { fontSize: 11 },
});
