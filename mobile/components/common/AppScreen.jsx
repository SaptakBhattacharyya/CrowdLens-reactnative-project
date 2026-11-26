import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COLORS, SPACING } from '../../constants/colors';

// Shared screen container that enforces CrowdLens background color and SafeArea boundaries.
export default function AppScreen({
  children,
  edges = ['top', 'left', 'right'],
  padded = true,
  style,
}) {
  return (
    <SafeAreaView edges={edges} style={styles.safeArea}>
      <View style={[styles.container, padded && styles.padded, style]}>
        {children}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: COLORS.background },
  container: { flex: 1, backgroundColor: COLORS.background },
  padded: { paddingHorizontal: SPACING.base },
});
