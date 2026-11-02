import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  ShieldCheck,
  User,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppButton } from '@/components/AppButton';
import { useDriverAuth } from '@/features/auth/DriverAuthContext';
import { colors, radii, shadows, spacing } from '@/theme';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const parameters = useLocalSearchParams<{ setup?: string }>();
  const { error, isSubmitting, signIn } = useDriverAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<'username' | 'password' | null>(null);

  async function submit() {
    if (!username.trim() || !password || isSubmitting) {
      return;
    }
    try {
      await signIn(username.trim(), password);
    } catch {
      // Controlled error message exposed via Provider
    }
  }

  const isFormValid = username.trim().length > 0 && password.length > 0;

  return (
    <View style={styles.screenWrapper}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
        style={styles.keyboardContainer}>
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom, 16) + 32 },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          automaticallyAdjustKeyboardInsets={true}
          bounces={false}>
          
          {/* TOP BRAND HERO BANNER */}
          <View style={[styles.heroBanner, { paddingTop: Math.max(insets.top, 16) + 12 }]}>
            {/* Road band accent at the bottom of hero */}
            <View style={styles.roadBand}>
              <View style={styles.roadSurface} />
              <View style={styles.roadTopLine} />
              <View style={styles.roadCenterLine} />
              <View style={styles.roadBottomLine} />
            </View>

            <View style={styles.brandContainer}>
              <View style={styles.logoChip}>
                <Image
                  source={require('@/assets/images/oxford-suites-logo.png')}
                  style={styles.logoImage}
                  resizeMode="contain"
                />
              </View>
              <Text style={styles.systemTitle}>FLEET & TRANSPORTATION</Text>
              <Text style={styles.systemSubtitle}>MANAGEMENT SYSTEM</Text>
              
              <View style={styles.portalPill}>
                <ShieldCheck color={colors.gold} size={13} />
                <Text style={styles.portalPillText}>Driver Mobile Portal</Text>
              </View>
            </View>
          </View>

          {/* MAIN FORM CARD */}
          <View style={styles.formCardWrapper}>
            <View style={[styles.formCard, shadows.card]}>
              <View style={styles.formHeader}>
                <Text style={styles.formTitle}>Driver Sign In</Text>
                <Text style={styles.formSubtitle}>
                  Enter your credentials to access active trips, vehicle inspections, and dispatch alerts.
                </Text>
              </View>

              {parameters.setup === 'success' ? (
                <View style={styles.successBanner}>
                  <CheckCircle2 color={colors.positive} size={16} />
                  <Text style={styles.successText}>
                    Password set successfully. Sign in to continue.
                  </Text>
                </View>
              ) : null}

              {error ? (
                <View style={styles.errorBanner}>
                  <AlertCircle color={colors.danger} size={16} style={styles.errorIcon} />
                  <Text accessibilityRole="alert" style={styles.errorText}>
                    {error}
                  </Text>
                </View>
              ) : null}

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Username / Driver ID</Text>
                <View
                  style={[
                    styles.inputContainer,
                    focusedField === 'username' && styles.inputFocused,
                  ]}>
                  <User
                    color={focusedField === 'username' ? colors.maroon : colors.muted}
                    size={18}
                    style={styles.fieldIcon}
                  />
                  <TextInput
                    autoCapitalize="none"
                    autoComplete="username"
                    autoCorrect={false}
                    editable={!isSubmitting}
                    onBlur={() => setFocusedField(null)}
                    onChangeText={setUsername}
                    onFocus={() => setFocusedField('username')}
                    placeholder="Enter your username (e.g. demo-transport-driver-001)"
                    placeholderTextColor={colors.mutedLight}
                    returnKeyType="next"
                    style={styles.textInput}
                    value={username}
                  />
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Password</Text>
                <View
                  style={[
                    styles.inputContainer,
                    focusedField === 'password' && styles.inputFocused,
                  ]}>
                  <Lock
                    color={focusedField === 'password' ? colors.maroon : colors.muted}
                    size={18}
                    style={styles.fieldIcon}
                  />
                  <TextInput
                    autoCapitalize="none"
                    autoComplete="current-password"
                    editable={!isSubmitting}
                    onBlur={() => setFocusedField(null)}
                    onChangeText={setPassword}
                    onFocus={() => setFocusedField('password')}
                    onSubmitEditing={() => void submit()}
                    placeholder="Enter password"
                    placeholderTextColor={colors.mutedLight}
                    returnKeyType="done"
                    secureTextEntry={!showPassword}
                    style={styles.textInput}
                    value={password}
                  />
                  <Pressable
                    onPress={() => setShowPassword((prev) => !prev)}
                    style={styles.togglePasswordButton}
                    hitSlop={12}>
                    {showPassword ? (
                      <EyeOff color={colors.maroon} size={18} />
                    ) : (
                      <Eye color={colors.muted} size={18} />
                    )}
                  </Pressable>
                </View>
              </View>

              <AppButton
                disabled={isSubmitting || !isFormValid}
                label={isSubmitting ? 'Verifying Driver Session…' : 'Sign In as Driver'}
                loading={isSubmitting}
                onPress={() => void submit()}
                size="lg"
                style={styles.submitButton}
              />
            </View>

            {/* FOOTER NOTICE */}
            <View style={styles.footerContainer}>
              <Text style={styles.footerText}>
                Oxford Suites Makati · Fleet Operations
              </Text>
              <Text style={styles.footerSubtext}>
                Authorized Driver Personnel Only · Direct network connection required
              </Text>
            </View>
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  screenWrapper: {
    flex: 1,
    backgroundColor: colors.maroonDark,
  },
  keyboardContainer: {
    flex: 1,
    backgroundColor: colors.canvas,
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: colors.canvas,
  },

  heroBanner: {
    backgroundColor: colors.maroonDark,
    paddingBottom: spacing.xl + 6,
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  roadBand: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 10,
    backgroundColor: '#3b0b14',
    justifyContent: 'center',
  },
  roadSurface: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#3b0b14',
  },
  roadTopLine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(216, 168, 78, 0.4)',
  },
  roadCenterLine: {
    height: 1.5,
    backgroundColor: colors.gold,
    opacity: 0.8,
  },
  roadBottomLine: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(216, 168, 78, 0.2)',
  },
  brandContainer: {
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    zIndex: 1,
  },
  logoChip: {
    backgroundColor: 'rgba(250, 246, 241, 0.98)',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(216, 168, 78, 0.35)',
    marginBottom: spacing.xs,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  logoImage: {
    width: 175,
    height: 48,
  },
  systemTitle: {
    color: colors.gold,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.5,
    textAlign: 'center',
  },
  systemSubtitle: {
    color: colors.ivory,
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 1.2,
    textAlign: 'center',
    marginTop: 2,
  },
  portalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: spacing.md,
    paddingVertical: 3,
    borderRadius: radii.pill,
    marginTop: spacing.sm,
    borderWidth: 1,
    borderColor: 'rgba(216, 168, 78, 0.25)',
  },
  portalPillText: {
    color: colors.ivory,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.4,
  },

  formCardWrapper: {
    paddingHorizontal: spacing.lg,
    marginTop: -spacing.md,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  formCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.md,
  },
  formHeader: {
    alignItems: 'center',
    gap: spacing.xxs,
    marginBottom: spacing.xs,
  },
  formTitle: {
    color: colors.ink,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.2,
    textAlign: 'center',
  },
  formSubtitle: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    maxWidth: 320,
  },

  successBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.positiveBg,
    borderWidth: 1,
    borderColor: colors.positiveBorder,
    padding: spacing.md,
    borderRadius: radii.md,
  },
  successText: {
    color: colors.positive,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
  },

  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.dangerBg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    padding: spacing.md,
    borderRadius: radii.md,
  },
  errorIcon: {
    flexShrink: 0,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
    lineHeight: 18,
  },

  inputGroup: {
    gap: 6,
  },
  inputLabel: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    height: 48,
  },
  inputFocused: {
    borderColor: colors.maroon,
    backgroundColor: colors.surface,
  },
  fieldIcon: {
    marginRight: spacing.sm,
  },
  textInput: {
    flex: 1,
    fontSize: 14,
    color: colors.ink,
    paddingVertical: 0,
    height: '100%',
  },
  togglePasswordButton: {
    padding: spacing.xs,
    justifyContent: 'center',
    alignItems: 'center',
  },

  submitButton: {
    marginTop: spacing.xs,
  },

  footerContainer: {
    alignItems: 'center',
    paddingVertical: spacing.lg,
    gap: spacing.xxs,
  },
  footerText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  footerSubtext: {
    color: colors.mutedLight,
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
  },
});
