import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Link } from 'expo-router';
import { ArrowRight, Lock, Mail, MapPin } from 'lucide-react-native';
import AppScreen from '../../components/common/AppScreen';
import FormInput from '../../components/common/FormInput';
import { COLORS, RADIUS, SPACING, TYPOGRAPHY } from '../../constants/colors';
import { APP_INFO } from '../../constants/config';
import { useAuthStore } from '../../store/authStore';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const login = useAuthStore((state) => state.login);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validate = () => {
    const nextErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) nextErrors.email = 'Email address is required.';
    else if (!EMAIL_PATTERN.test(trimmedEmail)) nextErrors.email = 'Enter a valid email address.';

    if (!password) nextErrors.password = 'Password is required.';
    else if (password.length < 6) nextErrors.password = 'Password must be at least 6 characters.';

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleLogin = async () => {
    setFormError('');
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      await login({ email: email.trim().toLowerCase(), password });
    } catch (error) {
      setFormError(error.message || 'Unable to sign in. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AppScreen edges={['top', 'bottom', 'left', 'right']} padded={false}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.brandHeader}>
            <View style={styles.logoBadge}>
              <MapPin size={22} color={COLORS.accentText} strokeWidth={2} />
            </View>
            <Text style={styles.brandName}>{APP_INFO.name}</Text>
            <Text style={styles.tagline}>{APP_INFO.tagline}</Text>
          </View>

          <View style={styles.card}>
            <Text style={TYPOGRAPHY.screenTitle}>Welcome back</Text>
            <Text style={styles.subtitle}>Sign in to check live crowd levels and share updates nearby.</Text>

            {formError ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{formError}</Text>
              </View>
            ) : null}

            <FormInput
              label="Email"
              value={email}
              onChangeText={(text) => { setEmail(text); if (errors.email) setErrors((p) => ({ ...p, email: '' })); }}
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
              onChangeText={(text) => { setPassword(text); if (errors.password) setErrors((p) => ({ ...p, password: '' })); }}
              placeholder="Minimum 6 characters"
              leftIcon={Lock}
              secureTextEntry
              autoCapitalize="none"
              returnKeyType="done"
              onSubmitEditing={handleLogin}
              error={errors.password}
            />

            <Pressable
              onPress={handleLogin}
              disabled={isSubmitting}
              style={({ pressed }) => [styles.primaryButton, isSubmitting && styles.buttonDisabled, pressed && !isSubmitting && styles.buttonPressed]}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={COLORS.accentText} />
              ) : (
                <>
                  <Text style={styles.primaryButtonText}>Sign In</Text>
                  <ArrowRight size={18} color={COLORS.accentText} strokeWidth={2} />
                </>
              )}
            </Pressable>

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>New to CrowdLens?</Text>
              <Link href="/(auth)/register" asChild>
                <Pressable hitSlop={8}>
                  <Text style={styles.linkText}>Create account</Text>
                </Pressable>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', paddingHorizontal: SPACING.base, paddingVertical: SPACING.xl },
  brandHeader: { marginBottom: SPACING.lg },
  logoBadge: { width: 44, height: 44, borderRadius: RADIUS.md, backgroundColor: COLORS.accent, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.md },
  brandName: { fontSize: 24, fontWeight: '700', color: COLORS.textPrimary },
  tagline: { marginTop: 2, fontSize: 14, color: COLORS.textSecondary },
  card: { backgroundColor: COLORS.surface, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.border, padding: SPACING.lg },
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
