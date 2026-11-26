import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Activity, Compass, Map, Plus, User } from 'lucide-react-native';
import { COLORS, RADIUS, SPACING } from '../../constants/colors';

const TAB_CONFIG = {
  index: { label: 'Discover', Icon: Compass },
  map: { label: 'Map', Icon: Map },
  report: { label: 'Report', Icon: Plus, isPrimaryAction: true },
  activity: { label: 'Activity', Icon: Activity },
  profile: { label: 'Profile', Icon: User },
};

// Custom bottom tab bar with a restrained urban-utility layout.
// The Report tab uses the primary accent fill so users can log a crowd check in one tap.
// Expo Router SDK 58 passes `emitter` and `navigateToTab` instead of `navigation`.
export default function CustomTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  navigation,
  insets: propInsets,
}) {
  const safeAreaInsets = useSafeAreaInsets();
  const bottomInset = propInsets?.bottom ?? safeAreaInsets.bottom ?? 0;

  return (
    <View style={[styles.wrapper, { paddingBottom: Math.max(bottomInset, SPACING.sm) }]}>
      <View style={styles.bar}>
        {state.routes.map((route, index) => {
          const descriptor = descriptors[route.key];
          const options = descriptor?.options || {};
          const isFocused = state.index === index;
          const config = TAB_CONFIG[route.name] || {
            label: options.title || route.name,
            Icon: Compass,
          };
          const IconComponent = config.Icon;

          const onPress = () => {
            const eventTarget = emitter || navigation;
            const event = eventTarget?.emit?.({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event?.defaultPrevented) {
              if (navigateToTab) {
                navigateToTab(route.key);
              } else {
                navigation?.navigate(route.name, route.params);
              }
            }
          };

          const onLongPress = () => {
            const eventTarget = emitter || navigation;
            eventTarget?.emit?.({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          if (config.isPrimaryAction) {
            return (
              <Pressable
                key={route.key}
                accessibilityRole="button"
                accessibilityState={isFocused ? { selected: true } : {}}
                accessibilityLabel={config.label}
                onPress={onPress}
                onLongPress={onLongPress}
                style={({ pressed }) => [
                  styles.tabItem,
                  pressed && styles.pressed,
                ]}
              >
                <View
                  style={[
                    styles.reportPill,
                    isFocused && styles.reportPillFocused,
                  ]}
                >
                  <IconComponent size={20} color={COLORS.accentText} strokeWidth={2.2} />
                </View>
                <Text
                  style={[
                    styles.label,
                    styles.reportLabel,
                    isFocused && styles.labelActive,
                  ]}
                  numberOfLines={1}
                >
                  {config.label}
                </Text>
              </Pressable>
            );
          }

          const iconColor = isFocused ? COLORS.accent : COLORS.textSecondary;

          return (
            <Pressable
              key={route.key}
              accessibilityRole="button"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={config.label}
              onPress={onPress}
              onLongPress={onLongPress}
              style={({ pressed }) => [
                styles.tabItem,
                pressed && styles.pressed,
              ]}
            >
              <View style={[styles.iconSlot, isFocused && styles.iconSlotActive]}>
                <IconComponent size={20} color={iconColor} strokeWidth={2} />
              </View>
              <Text
                style={[styles.label, isFocused && styles.labelActive]}
                numberOfLines={1}
              >
                {config.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.sm,
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    paddingHorizontal: SPACING.xs,
  },
  tabItem: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 2 },
  pressed: { opacity: 0.75 },
  iconSlot: {
    width: 44,
    height: 28,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconSlotActive: { backgroundColor: COLORS.accentLight },
  reportPill: {
    width: 46,
    height: 32,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportPillFocused: { backgroundColor: COLORS.darkSurface },
  label: { marginTop: 3, fontSize: 11, fontWeight: '500', color: COLORS.textSecondary },
  reportLabel: { color: COLORS.accent, fontWeight: '600' },
  labelActive: { color: COLORS.textPrimary, fontWeight: '600' },
});
