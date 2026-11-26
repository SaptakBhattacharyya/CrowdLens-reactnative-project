import { useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Award, CheckCircle2, Clock, ThumbsUp } from 'lucide-react-native';
import AppScreen from '../../components/common/AppScreen';
import CrowdBadge from '../../components/common/CrowdBadge';
import StateBanner from '../../components/common/StateBanner';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../../constants/colors';
import { useAppStore } from '../../store/appStore';
import { formatTimeAgo, getCategoryLabel, getContributionLevel } from '../../utils/crowdHelpers';

export default function ActivityScreen() {
  const router = useRouter();
  const myReports = useAppStore((state) => state.myReports);
  const activitySummary = useAppStore((state) => state.activitySummary);
  const isLoadingActivity = useAppStore((state) => state.isLoadingActivity);
  const activityError = useAppStore((state) => state.activityError);
  const loadActivity = useAppStore((state) => state.loadActivity);

  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadActivity();
  }, [loadActivity]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadActivity();
    setRefreshing(false);
  };

  const reputationPoints = activitySummary.reputation || 0;
  const contributionTier = activitySummary.contributionTier || getContributionLevel(reputationPoints);
  const nextMilestone = reputationPoints < 60 ? 60 : reputationPoints < 200 ? 200 : 500;
  const progressRatio = Math.min(1, reputationPoints / nextMilestone);

  return (
    <AppScreen padded={false}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={COLORS.accent} colors={[COLORS.accent]} />}
      >
        <View style={styles.header}>
          <Text style={TYPOGRAPHY.screenTitle}>Activity</Text>
          <Text style={styles.subtitle}>Your crowd reports and community contribution impact.</Text>
        </View>

        <View style={styles.reputationCard}>
          <View style={styles.tierRow}>
            <View style={styles.tierBadge}>
              <Award size={15} color={COLORS.accent} strokeWidth={2} />
              <Text style={styles.tierText}>{contributionTier}</Text>
            </View>
            <Text style={styles.pointsTotal}>{reputationPoints} pts</Text>
          </View>

          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.round(progressRatio * 100)}%` }]} />
          </View>
          <Text style={styles.progressHint}>
            {reputationPoints >= 500
              ? 'Top contributor tier reached'
              : `${nextMilestone - reputationPoints} pts to next tier (${nextMilestone} pts)`}
          </Text>

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statValue}>{activitySummary.reportsSubmitted ?? myReports.length}</Text>
              <Text style={styles.statLabel}>Reports Submitted</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <View style={styles.helpfulValueRow}>
                <ThumbsUp size={15} color={COLORS.accent} strokeWidth={2} />
                <Text style={styles.statValue}>{activitySummary.helpfulContributions ?? 0}</Text>
              </View>
              <Text style={styles.statLabel}>Helpful Updates</Text>
            </View>
          </View>
        </View>

        <View style={styles.historyHeader}>
          <Text style={TYPOGRAPHY.sectionTitle}>Recent Submissions</Text>
          <Text style={styles.countText}>+10 pts per valid report</Text>
        </View>

        {isLoadingActivity && myReports.length === 0 ? (
          <StateBanner variant="loading" title="Loading activity..." />
        ) : activityError && myReports.length === 0 ? (
          <StateBanner variant="error" title="Could not load activity" message={activityError} actionLabel="Retry" onAction={loadActivity} />
        ) : myReports.length === 0 ? (
          <StateBanner
            variant="empty"
            title="No reports submitted yet"
            message="Share a quick crowd check when visiting a cafe, gym, or station."
            actionLabel="Submit First Report"
            onAction={() => router.push('/(tabs)/report')}
          />
        ) : (
          <View style={styles.reportsList}>
            {myReports.map((report) => (
              <Pressable
                key={report.id}
                onPress={() => router.push(`/place/${report.placeId}`)}
                style={({ pressed }) => [styles.reportCard, pressed && styles.pressed]}
              >
                <View style={styles.reportTop}>
                  <View style={styles.reportTitleWrap}>
                    <Text style={TYPOGRAPHY.cardTitle} numberOfLines={1}>{report.placeName}</Text>
                    <Text style={styles.reportCategory}>{getCategoryLabel(report.category)}</Text>
                  </View>
                  <CrowdBadge status={report.crowdLevel} size="sm" />
                </View>

                <View style={styles.reportBottom}>
                  <View style={styles.metaGroup}>
                    <Clock size={13} color={COLORS.textSecondary} strokeWidth={2} />
                    <Text style={styles.metaText}>{formatTimeAgo(report.createdAt)} • Wait: {report.waitingTime}</Text>
                  </View>

                  <View style={styles.statusPill}>
                    <CheckCircle2 size={12} color={COLORS.quiet} strokeWidth={2} />
                    <Text style={styles.statusText}>+{report.pointsAwarded} pts</Text>
                  </View>
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  scrollContent: { padding: SPACING.base, paddingBottom: SPACING.xl },
  header: { paddingTop: SPACING.xs, marginBottom: SPACING.base },
  subtitle: { marginTop: 4, fontSize: 13, color: COLORS.textSecondary },
  reputationCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.border, padding: SPACING.base, marginBottom: SPACING.lg },
  tierRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.md },
  tierBadge: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.accentLight, paddingHorizontal: 10, paddingVertical: 5, borderRadius: RADIUS.pill },
  tierText: { fontSize: 13, fontWeight: '600', color: COLORS.accent },
  pointsTotal: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
  progressTrack: { height: 7, borderRadius: RADIUS.pill, backgroundColor: COLORS.surfaceMuted, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: COLORS.accent, borderRadius: RADIUS.pill },
  progressHint: { marginTop: 6, fontSize: 12, color: COLORS.textSecondary },
  statsRow: { flexDirection: 'row', alignItems: 'center', marginTop: SPACING.base, paddingTop: SPACING.base, borderTopWidth: 1, borderTopColor: COLORS.surfaceMuted },
  statBox: { flex: 1, alignItems: 'center' },
  statDivider: { width: 1, height: 30, backgroundColor: COLORS.border },
  helpfulValueRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  statValue: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary },
  statLabel: { marginTop: 2, fontSize: 12, color: COLORS.textSecondary },
  historyHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: SPACING.md },
  countText: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '500' },
  reportsList: { gap: SPACING.md },
  reportCard: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.border, padding: SPACING.base },
  pressed: { opacity: 0.82 },
  reportTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: SPACING.sm },
  reportTitleWrap: { flex: 1 },
  reportCategory: { marginTop: 2, fontSize: 12, color: COLORS.textSecondary },
  reportBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: SPACING.md, paddingTop: SPACING.sm, borderTopWidth: 1, borderTopColor: COLORS.surfaceMuted },
  metaGroup: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontSize: 12, color: COLORS.textSecondary },
  statusPill: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.quietBg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.pill },
  statusText: { fontSize: 11, fontWeight: '600', color: COLORS.quiet },
});
