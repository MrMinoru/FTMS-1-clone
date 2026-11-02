import { StyleSheet, Text, View } from 'react-native';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  CreditCard,
  LogOut,
  ShieldCheck,
  User,
  Wifi,
} from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { AppScreen } from '@/components/AppScreen';
import { useDriverAuth } from '@/features/auth/DriverAuthContext';
import { getApiConfiguration } from '@/services/apiConfig';
import { colors, radii, shadows, spacing } from '@/theme';

function formatDate(value: string | null) {
  if (!value) {
    return 'Not recorded';
  }
  const [year, month, day] = value.split('-').map(Number);
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(year, month - 1, day, 12));
}

function isExpired(value: string | null) {
  if (!value) {
    return false;
  }
  const today = new Date();
  const localToday = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  return value < localToday;
}

type ProfileRowProps = {
  label: string;
  value: string;
  warning?: boolean;
  badge?: string;
  badgeType?: 'success' | 'warning' | 'danger';
};

function ProfileRow({ label, value, warning = false, badge, badgeType = 'success' }: ProfileRowProps) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.valueRow}>
        <Text style={[styles.value, warning && styles.warningValue]}>{value}</Text>
        {badge ? (
          <View
            style={[
              styles.rowBadge,
              badgeType === 'success' && styles.rowBadgeSuccess,
              badgeType === 'warning' && styles.rowBadgeWarn,
              badgeType === 'danger' && styles.rowBadgeDanger,
            ]}>
            <Text
              style={[
                styles.rowBadgeText,
                badgeType === 'success' && styles.rowBadgeTextSuccess,
                badgeType === 'warning' && styles.rowBadgeTextWarn,
                badgeType === 'danger' && styles.rowBadgeTextDanger,
              ]}>
              {badge}
            </Text>
          </View>
        ) : null}
      </View>
    </View>
  );
}

export default function ProfileScreen() {
  const { driver, error, isSubmitting, signOut } = useDriverAuth();
  const apiConfiguration = getApiConfiguration();

  const isLicenseExpired = isExpired(driver?.licenseExpiryDate ?? null);
  const isMedicalExpired = isExpired(driver?.medicalCertificateExpiryDate ?? null);

  const initials = driver?.displayName
    ? driver.displayName
        .split(' ')
        .map((n) => n[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
    : 'DR';

  return (
    <AppScreen
      eyebrow="Fleet Personnel · FTMS"
      title="Driver Profile"
      description="Official credentials, license compliance, and dispatch readiness."
      headerBadge={driver?.eligibilityStatus === 'ELIGIBLE' ? 'ACTIVE & ELIGIBLE' : 'REVIEW NEEDED'}>

      {/* DRIVER AVATAR & IDENTITY CARD */}
      <View style={[styles.identityCard, shadows.elevated]}>
        <View style={styles.avatarCircle}>
          <Text style={styles.avatarInitials}>{initials}</Text>
        </View>

        <View style={styles.identityMeta}>
          <Text style={styles.driverName}>{driver?.displayName || 'FTMS Driver'}</Text>
          <View style={styles.idBadgeRow}>
            <ShieldCheck color={colors.gold} size={14} />
            <Text style={styles.driverCodeBadge}>ID: {driver?.driverCode || 'N/A'}</Text>
          </View>
          <Text style={styles.driverOrg}>Oxford Suites Makati · Fleet Operations</Text>
        </View>
      </View>

      {/* ACCOUNT DETAILS */}
      <View style={[styles.card, shadows.card]}>
        <View style={styles.cardHeaderRow}>
          <User color={colors.maroon} size={18} />
          <Text style={styles.sectionTitle}>Account Credentials</Text>
        </View>
        <ProfileRow label="Driver Code" value={driver?.driverCode ?? 'Not recorded'} />
        <ProfileRow label="Username" value={driver?.username ?? 'Not recorded'} />
        <ProfileRow label="Official Email" value={driver?.email || 'driver@oxfordsuites.com'} />
        <ProfileRow label="Employment" value={driver?.employmentStatusLabel ?? 'Active Regular'} />
      </View>

      {/* COMPLIANCE & READINESS */}
      <View style={[styles.card, shadows.card]}>
        <View style={styles.statusHeader}>
          <View style={styles.cardHeaderRow}>
            <CreditCard color={colors.maroon} size={18} />
            <Text style={styles.sectionTitle}>Compliance & Readiness</Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              driver?.eligibilityStatus === 'ELIGIBLE'
                ? styles.eligibleBadge
                : styles.attentionBadge,
            ]}>
            <Text
              style={[
                styles.statusText,
                driver?.eligibilityStatus === 'ELIGIBLE'
                  ? styles.eligibleText
                  : styles.attentionText,
              ]}>
              {driver?.eligibilityStatus === 'NOT_ELIGIBLE'
                ? 'Not Eligible'
                : driver?.eligibilityStatus === 'RESTRICTED'
                  ? 'Restricted'
                  : 'Eligible'}
            </Text>
          </View>
        </View>

        <ProfileRow
          label="License Number"
          value={driver?.licenseNumber || 'DEMO-LICENSE-001'}
        />
        <ProfileRow
          label="License Expiry"
          value={formatDate(driver?.licenseExpiryDate ?? null)}
          warning={isLicenseExpired}
          badge={isLicenseExpired ? 'EXPIRED' : 'VALID'}
          badgeType={isLicenseExpired ? 'danger' : 'success'}
        />
        <ProfileRow
          label="Medical Certificate"
          value={formatDate(driver?.medicalCertificateExpiryDate ?? null)}
          warning={isMedicalExpired}
          badge={isMedicalExpired ? 'EXPIRED' : 'VALID'}
          badgeType={isMedicalExpired ? 'danger' : 'success'}
        />

        {driver?.eligibilityReasons.length ? (
          <View style={styles.reasons}>
            <Text style={styles.reasonsHeading}>Restrictions / Directives:</Text>
            {driver.eligibilityReasons.map((reason) => (
              <Text key={reason} style={styles.reason}>
                • {reason}
              </Text>
            ))}
          </View>
        ) : null}
      </View>

      {/* SYSTEM CONNECTION */}
      <View style={[styles.connectionCard, shadows.card]}>
        <Wifi color={colors.positive} size={18} />
        <View style={styles.connectionMeta}>
          <Text style={styles.connectionLabel}>FTMS Central Dispatch</Text>
          <Text style={styles.connectionStatus}>
            {apiConfiguration.status === 'configured' ? 'Online & Synchronized' : 'Offline'}
          </Text>
        </View>
        <View style={styles.connectionDot} />
      </View>

      {error ? (
        <View style={styles.errorBanner}>
          <AlertCircle color={colors.danger} size={18} />
          <Text accessibilityRole="alert" style={styles.errorText}>
            {error}
          </Text>
        </View>
      ) : null}

      <AppButton
        disabled={isSubmitting}
        label={isSubmitting ? 'Signing out…' : 'Sign Out of Driver Account'}
        loading={isSubmitting}
        leftIcon={<LogOut color={colors.surface} size={18} />}
        onPress={() => void signOut().catch(() => undefined)}
        size="lg"
        variant="danger"
        style={styles.signOutBtn}
      />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  identityCard: {
    backgroundColor: colors.maroonDark,
    borderRadius: radii.xl,
    padding: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(216, 168, 78, 0.4)',
    gap: spacing.lg,
  },
  avatarCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: colors.gold,
    ...shadows.card,
  },
  avatarInitials: {
    color: colors.maroon,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: 1,
  },
  identityMeta: {
    flex: 1,
    gap: 3,
  },
  driverName: {
    color: colors.surface,
    fontSize: 19,
    fontWeight: '800',
  },
  idBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  driverCodeBadge: {
    color: colors.gold,
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  driverOrg: {
    color: colors.ivory,
    fontSize: 12,
    marginTop: 2,
  },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.md,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '800',
  },
  statusHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  eligibleBadge: {
    backgroundColor: colors.positiveBg,
    borderColor: colors.positiveBorder,
    borderWidth: 1,
  },
  attentionBadge: {
    backgroundColor: colors.burgundySoft,
    borderColor: colors.dangerBorder,
    borderWidth: 1,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  eligibleText: {
    color: colors.positive,
  },
  attentionText: {
    color: colors.maroon,
  },

  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
    paddingTop: spacing.sm,
    borderTopColor: colors.borderSubtle,
    borderTopWidth: 1,
  },
  valueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  label: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  value: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'right',
  },
  warningValue: {
    color: colors.danger,
  },

  rowBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  rowBadgeSuccess: {
    backgroundColor: colors.positiveBg,
  },
  rowBadgeWarn: {
    backgroundColor: colors.warningBg,
  },
  rowBadgeDanger: {
    backgroundColor: colors.dangerBg,
  },
  rowBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  rowBadgeTextSuccess: {
    color: colors.positive,
  },
  rowBadgeTextWarn: {
    color: colors.warning,
  },
  rowBadgeTextDanger: {
    color: colors.danger,
  },

  reasons: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  reasonsHeading: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '800',
  },
  reason: {
    color: colors.warning,
    fontSize: 12,
    lineHeight: 17,
  },

  connectionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  connectionDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.positive,
  },
  connectionMeta: {
    flex: 1,
  },
  connectionLabel: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '700',
  },
  connectionStatus: {
    color: colors.positive,
    fontSize: 12,
    fontWeight: '600',
  },

  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.dangerBg,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
  },
  errorText: {
    color: colors.danger,
    fontSize: 13,
    lineHeight: 18,
  },
  signOutBtn: {
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },
});
