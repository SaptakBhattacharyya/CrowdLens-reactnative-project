import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import {
  BookOpen, Coffee, Cross, Dumbbell, GraduationCap, LayoutGrid, MapPin, ShoppingBag, TrainFront,
  Utensils
} from 'lucide-react-native';
import { COLORS, RADIUS, SPACING } from '../../constants/colors';
import { PLACE_CATEGORIES } from '../../constants/config';

const ICON_MAP = {
  LayoutGrid, Utensils, Coffee, Dumbbell, BookOpen, Cross, ShoppingBag, GraduationCap,
  TrainFront, MapPin,
};

// Horizontal category filter bar shared by Discover and Live Map.
export default function CategoryFilterBar({ selectedCategory, onSelectCategory, contentContainerStyle }) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.row, contentContainerStyle]}
    >
      {PLACE_CATEGORIES.map((category) => {
        const isActive = selectedCategory === category.id;
        const IconComponent = ICON_MAP[category.icon] || MapPin;

        return (
          <Pressable
            key={category.id}
            onPress={() => onSelectCategory(category.id)}
            style={({ pressed }) => [
              styles.chip,
              isActive && styles.chipActive,
              pressed && styles.pressed,
            ]}
          >
            <IconComponent
              size={14}
              color={isActive ? COLORS.accentText : COLORS.textSecondary}
              strokeWidth={2}
            />
            <Text style={[styles.chipText, isActive && styles.chipTextActive]}>
              {category.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.pill,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  chipActive: { backgroundColor: COLORS.accent, borderColor: COLORS.accent },
  pressed: { opacity: 0.8 },
  chipText: { fontSize: 13, fontWeight: '500', color: COLORS.textPrimary },
  chipTextActive: { color: COLORS.accentText },
});
