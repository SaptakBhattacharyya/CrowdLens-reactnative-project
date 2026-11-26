import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import { COLORS, RADIUS, SPACING } from '../../constants/colors';

// Reusable labeled form field with focus highlight, optional left icon, and password toggle.
export default function FormInput({
  label,
  value,
  onChangeText,
  placeholder,
  error,
  secureTextEntry = false,
  leftIcon: LeftIcon,
  keyboardType = 'default',
  autoCapitalize = 'sentences',
  autoComplete = 'off',
  returnKeyType = 'next',
  onSubmitEditing,
}) {
  const [isFocused, setIsFocused] = useState(false);
  const [isHidden, setIsHidden] = useState(secureTextEntry);

  return (
    <View style={styles.fieldGroup}>
      {label ? <Text style={styles.label}>{label}</Text> : null}

      <View
        style={[
          styles.inputWrapper,
          isFocused && styles.inputWrapperFocused,
          Boolean(error) && styles.inputWrapperError,
        ]}
      >
        {LeftIcon ? (
          <LeftIcon
            size={18}
            color={isFocused ? COLORS.accent : COLORS.textSecondary}
            strokeWidth={2}
          />
        ) : null}

        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={COLORS.textSecondary}
          secureTextEntry={isHidden}
          keyboardType={keyboardType}
          autoCapitalize={autoCapitalize}
          autoComplete={autoComplete}
          returnKeyType={returnKeyType}
          onSubmitEditing={onSubmitEditing}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
        />

        {secureTextEntry ? (
          <Pressable
            onPress={() => setIsHidden((prev) => !prev)}
            hitSlop={10}
            accessibilityLabel={isHidden ? 'Show password' : 'Hide password'}
          >
            {isHidden ? (
              <Eye size={18} color={COLORS.textSecondary} strokeWidth={2} />
            ) : (
              <EyeOff size={18} color={COLORS.textSecondary} strokeWidth={2} />
            )}
          </Pressable>
        ) : null}
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fieldGroup: { marginBottom: SPACING.base },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.textPrimary, marginBottom: 6 },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    minHeight: 48,
  },
  inputWrapperFocused: { borderColor: COLORS.accent, backgroundColor: COLORS.surface },
  inputWrapperError: { borderColor: COLORS.error },
  input: { flex: 1, fontSize: 15, color: COLORS.textPrimary, paddingVertical: 10 },
  errorText: { marginTop: 5, fontSize: 12, fontWeight: '500', color: COLORS.error },
});
