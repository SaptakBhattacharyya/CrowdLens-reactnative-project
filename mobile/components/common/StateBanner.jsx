import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { AlertCircle, Inbox } from 'lucide-react-native';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../../constants/colors';

// Consistent Loading, Empty, and Error state view across screens.
export default function StateBanner({
  variant = 'empty', // 'loading' | 'empty' | 'error'
  title,
  message,
  actionLabel,
  onAction,
}) {
  if (variant === 'loading') {
    return (
      <View style={styles.card}>
        <ActivityIndicator size="small" color={COLORS.accent} />
        <Text style={styles.title}>{title || 'Loading places...'}</Text>
        {message ? <Text style={styles.message}>{message}</Text> : null}
      </View>
    );
  }

  const isError = variant === 'error';
  const Icon = isError ? AlertCircle : Inbox;
  const iconColor = isError ? COLORS.error : COLORS.textSecondary;

  return (
    <View style={[styles.card, isError && styles.errorCard]}>
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: isError ? COLORS.errorBg : COLORS.surfaceMuted },
        ]}
      >
        <Icon size={20} color={iconColor} strokeWidth={2} />
      </View>
      <Text style={styles.title}>{title}</Text>
      {message ? <Text style={styles.message}>{message}</Text> : null}
      {actionLabel && onAction ? (
        <Pressable
          onPress={onAction}
          style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}
        >
          <Text style={styles.actionText}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.lg,
    padding: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.sm,
  },
  errorCard: { borderColor: '#EFC9C7' },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  title: { ...TYPOGRAPHY.cardTitle, textAlign: 'center' },
  message: { ...TYPOGRAPHY.body, color: COLORS.textSecondary, textAlign: 'center' },
  actionBtn: {
    marginTop: SPACING.xs,
    backgroundColor: COLORS.accentLight,
    paddingHorizontal: SPACING.base,
    paddingVertical: 9,
    borderRadius: RADIUS.md,
  },
  pressed: { opacity: 0.75 },
  actionText: { fontSize: 13, fontWeight: '600', color: COLORS.accent },
});
