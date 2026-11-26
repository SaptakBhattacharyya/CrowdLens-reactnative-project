import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft, ArrowRight, Lock, Mail, User } from 'lucide-react-native';
import AppScreen from '../../components/common/AppScreen';
import FormInput from '../../components/common/FormInput';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../../constants/colors';
import { useAuthStore } from '../../store/authStore';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterScreen() {
  const router = useRouter();
  const register = useAuthStore((state) => state.register);

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearError = (field) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const validate = () => {
    const nextErrors = {};
    const trimmedName = fullName.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) nextErrors.fullName = 'Full name is required.';
    else if (trimmedName.length < 2) nextErrors.fullName = 'Enter at least 2 characters.';

    if (!trimmedEmail) nextErrors.email = 'Email address is required.';
    else if (!EMAIL_PATTERN.test(trimmedEmail)) nextErrors.email = 'Enter a valid email address.';

    if (!password) nextErrors.password = 'Password is required.';
    else if (password.length < 6) nextErrors.password = 'Password must be at least 6 characters.';

    if (!confirmPassword) nextErrors.confirmPassword = 'Please confirm your password.';
    else if (confirmPassword !== password) nextErrors.confirmPassword = 'Passwords do not match.';

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleRegister = async () => {
    setFormError('');
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await register({
        name: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        confirmPassword,
      });
    } catch (error) {
      setFormError(error.message || 'Could not create account. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppScreen edges={['top', 'bottom', 'left', 'right']} padded={false}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <Pressable onPress={() => router.back()} style={styles.backRow} hitSlop={8}>
            <ArrowLeft size={20} color={COLORS.textPrimary} strokeWidth={2} />
            <Text style={styles.backLabel}>Back to sign in</Text>
          </Pressable>

          <View style={styles.card}>
            <Text style={TYPOGRAPHY.screenTitle}>Create account</Text>
            <Text style={styles.subtitle}>Join CrowdLens to track nearby places and share live crowd reports.</Text>

            {formError ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{formError}</Text>
              </View>
            ) : null}

            <FormInput
              label="Full name"
              value={fullName}
              onChangeText={(text) => { setFullName(text); clearError('fullName'); }}
              placeholder="e.g. Aarav Mehta"
              leftIcon={User}
              autoCapitalize="words"
              autoComplete="name"
              error={errors.fullName}
            />

            <FormInput
              label="Email"
              value={email}
              onChangeText={(text) => { setEmail(text); clearError('email'); }}
              placeholder="you@example.com"
              leftIcon={Mail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              error={errors.email}
            />

            <FormInput
              label="Password"
              value={password}
              onChangeText={(text) => { setPassword(text); clearError('password'); }}
              placeholder="Minimum 6 characters"
              leftIcon={Lock}
              secureTextEntry
              autoCapitalize="none"
              error={errors.password}
            />

            <FormInput
              label="Confirm password"
              value={confirmPassword}
              onChangeText={(text) => { setConfirmPassword(text); clearError('confirmPassword'); }}
              placeholder="Re-enter your password"
              leftIcon={Lock}
              secureTextEntry
              autoCapitalize="none"
              returnKeyType="done"
              onSubmitEditing={handleRegister}
              error={errors.confirmPassword}
            />

            <Pressable
              onPress={handleRegister}
              disabled={isSubmitting}
              style={({ pressed }) => [styles.primaryButton, isSubmitting && styles.buttonDisabled, pressed && !isSubmitting && styles.buttonPressed]}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={COLORS.accentText} />
              ) : (
                <>
                  <Text style={styles.primaryButtonText}>Create Account</Text>
                  <ArrowRight size={18} color={COLORS.accentText} strokeWidth={2} />
                </>
              )}
            </Pressable>

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Already have an account?</Text>
              <Pressable onPress={() => router.back()} hitSlop={8}>
                <Text style={styles.linkText}>Sign in</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1, paddingHorizontal: SPACING.base, paddingBottom: SPACING.xl },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, paddingVertical: SPACING.md },
  backLabel: { fontSize: 15, fontWeight: '500', color: COLORS.textPrimary },
  card: { marginTop: SPACING.xs, backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.border, padding: SPACING.lg },
  subtitle: { marginTop: SPACING.xs, marginBottom: SPACING.lg, fontSize: 14, lineHeight: 20, color: COLORS.textSecondary },
  errorBanner: { backgroundColor: COLORS.errorBg, borderRadius: RADIUS.sm, padding: SPACING.md, marginBottom: SPACING.base },
  errorBannerText: { fontSize: 13, fontWeight: '500', color: COLORS.error },
  primaryButton: { marginTop: SPACING.xs, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, backgroundColor: COLORS.accent, borderRadius: RADIUS.md, minHeight: 48, paddingHorizontal: SPACING.base },
  buttonDisabled: { opacity: 0.7 },
  buttonPressed: { opacity: 0.82 },
  primaryButtonText: { fontSize: 15, fontWeight: '600', color: COLORS.accentText },
  footerRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: SPACING.base, paddingTop: SPACING.base, borderTopWidth: 1, borderTopColor: COLORS.surfaceMuted },
  footerText: { fontSize: 14, color: COLORS.textSecondary },
  linkText: { fontSize: 14, fontWeight: '600', color: COLORS.accent },
});
