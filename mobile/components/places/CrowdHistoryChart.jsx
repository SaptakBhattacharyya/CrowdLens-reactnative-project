import { StyleSheet, Text, View } from 'react-native';
import { COLORS, RADIUS, SPACING } from '../../constants/colors';
import { getCrowdMeta, scoreToCrowdStatus } from '../../utils/crowdHelpers';

const MAX_BAR_HEIGHT = 84;

// Clean bar chart displaying historical crowd averages across hours of the day.
export default function CrowdHistoryChart({ history = [] }) {
  if (!history || history.length === 0) {
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyText}>
          Not enough historical reports to draw a trend chart yet.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.barsRow}>
        {history.map((item) => {
          const normalized = Math.max(0.2, Math.min(4, item.score || 1)) / 4;
          const barHeight = Math.round(normalized * MAX_BAR_HEIGHT);
          const status = scoreToCrowdStatus(item.score);
          const meta = getCrowdMeta(status);

          return (
            <View key={item.hour} style={styles.barColumn}>
              <View style={styles.barTrack}>
                <View
                  style={[
                    styles.barFill,
                    { height: barHeight, backgroundColor: meta.color },
                  ]}
                />
              </View>
              <Text style={styles.hourLabel} numberOfLines={1}>
                {item.hour}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingTop: SPACING.sm },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  barColumn: { flex: 1, alignItems: 'center' },
  barTrack: {
    width: '100%',
    maxWidth: 28,
    height: MAX_BAR_HEIGHT,
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.sm,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: { width: '100%', borderRadius: RADIUS.sm },
  hourLabel: { marginTop: 6, fontSize: 11, color: COLORS.textSecondary, fontWeight: '500' },
  emptyBox: {
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADIUS.md,
    padding: SPACING.base,
  },
  emptyText: { fontSize: 13, color: COLORS.textSecondary, lineHeight: 18 },
});
