import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  Gauge,
  Info,
  ShieldCheck,
  Zap,
} from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { AppScreen } from '@/components/AppScreen';
import { colors, radii, shadows, spacing } from '@/theme';

export default function SafetyScoreScreen() {
  const router = useRouter();

  return (
    <AppScreen
      eyebrow="Fleet Telemetry · FTMS"
      title="Driver Safety & Performance"
      description="Real-time telematics evaluation, defensive driving score, and compliance record."
      headerBadge="EXCELLENT">

      {/* OVERALL SCORE HERO CARD */}
      <View style={[styles.heroScoreCard, shadows.elevated]}>
        <View style={styles.scoreTopRow}>
          <View>
            <View style={styles.badgeRow}>
              <Award color={colors.gold} size={16} />
              <Text style={styles.scoreSublabel}>COMPOSITE SAFETY RATING</Text>
            </View>
            <Text style={styles.scoreTier}>Tier 1 · Elite Driver</Text>
          </View>
          <View style={styles.scoreCircle}>
            <Text style={styles.scoreNumber}>96</Text>
            <Text style={styles.scoreMax}>/100</Text>
          </View>
        </View>

        <View style={styles.scoreDivider} />

        <View style={styles.statsGrid}>
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>42</Text>
            <Text style={styles.statLabel}>Trips Done</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>1,280</Text>
            <Text style={styles.statLabel}>Kilometers</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>0</Text>
            <Text style={styles.statLabel}>Violations</Text>
          </View>
        </View>
      </View>

      {/* DETAILED TELEMETRY METRICS */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Telemetry Performance Factors</Text>
      </View>

      <View style={[styles.card, shadows.card]}>
        {/* Metric 1 */}
        <View style={styles.metricItem}>
          <View style={styles.metricHeader}>
            <View style={styles.metricTitleRow}>
              <Gauge color={colors.positive} size={16} />
              <Text style={styles.metricName}>Speed Limit Adherence</Text>
            </View>
            <Text style={styles.metricVal}>99.2%</Text>
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: '99.2%', backgroundColor: colors.positive }]} />
          </View>
          <Text style={styles.metricHint}>Zero speeding events over 60 km/h in city arterial zones.</Text>
        </View>

        <View style={styles.cardSeparator} />

        {/* Metric 2 */}
        <View style={styles.metricItem}>
          <View style={styles.metricHeader}>
            <View style={styles.metricTitleRow}>
              <Zap color={colors.positive} size={16} />
              <Text style={styles.metricName}>Smooth Braking & Cornering</Text>
            </View>
            <Text style={styles.metricVal}>98.5%</Text>
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: '98.5%', backgroundColor: colors.positive }]} />
          </View>
          <Text style={styles.metricHint}>Smooth acceleration and gentle passenger comfort stops.</Text>
        </View>

        <View style={styles.cardSeparator} />

        {/* Metric 3 */}
        <View style={styles.metricItem}>
          <View style={styles.metricHeader}>
            <View style={styles.metricTitleRow}>
              <Clock color={colors.goldDark} size={16} />
              <Text style={styles.metricName}>Punctuality & Schedule</Text>
            </View>
            <Text style={styles.metricVal}>97.0%</Text>
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: '97.0%', backgroundColor: colors.gold }]} />
          </View>
          <Text style={styles.metricHint}>On-time passenger pickup rate based on dispatch schedule.</Text>
        </View>

        <View style={styles.cardSeparator} />

        {/* Metric 4 */}
        <View style={styles.metricItem}>
          <View style={styles.metricHeader}>
            <View style={styles.metricTitleRow}>
              <ShieldCheck color={colors.positive} size={16} />
              <Text style={styles.metricName}>Shift & Rest Compliance</Text>
            </View>
            <Text style={styles.metricVal}>100%</Text>
          </View>
          <View style={styles.progressBarBg}>
            <View style={[styles.progressBarFill, { width: '100%', backgroundColor: colors.positive }]} />
          </View>
          <Text style={styles.metricHint}>Full adherence to maximum 8-hour driving shifts and rest periods.</Text>
        </View>
      </View>

      {/* QUICK EMERGENCY / INCIDENT SHORTCUT */}
      <View style={[styles.incidentAlertCard, shadows.card]}>
        <View style={styles.incidentAlertContent}>
          <View style={styles.alertHeaderRow}>
            <AlertTriangle color={colors.danger} size={16} />
            <Text style={styles.incidentAlertTitle}>Need to report an issue?</Text>
          </View>
          <Text style={styles.incidentAlertDesc}>
            Log breakdowns, flat tires, or passenger concerns immediately with fleet dispatch.
          </Text>
        </View>
        <AppButton
          label="Report Incident"
          onPress={() => router.push('/incident')}
          size="sm"
          variant="danger"
          style={styles.incidentBtn}
        />
      </View>

      {/* DEFENSIVE DRIVING TIPS */}
      <View style={[styles.card, shadows.card]}>
        <View style={styles.cardHeaderRow}>
          <Info color={colors.maroon} size={18} />
          <Text style={styles.cardHeader}>Oxford Suites Fleet Directives</Text>
        </View>
        <View style={styles.tipRow}>
          <CheckCircle2 color={colors.positive} size={14} style={styles.tipIcon} />
          <Text style={styles.tipText}>Maintain at least a 3-second following distance behind vehicles on wet roads.</Text>
        </View>
        <View style={styles.tipRow}>
          <CheckCircle2 color={colors.positive} size={14} style={styles.tipIcon} />
          <Text style={styles.tipText}>Always conduct pre-trip walk-arounds to verify tire pressure and fluid levels.</Text>
        </View>
        <View style={styles.tipRow}>
          <CheckCircle2 color={colors.positive} size={14} style={styles.tipIcon} />
          <Text style={styles.tipText}>Wear your safety seatbelt at all times and politely remind all guests to buckle up.</Text>
        </View>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  heroScoreCard: {
    backgroundColor: colors.maroonDark,
    borderRadius: radii.xl,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: 'rgba(216, 168, 78, 0.4)',
    gap: spacing.lg,
  },
  scoreTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  scoreSublabel: {
    color: colors.gold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
  },
  scoreTier: {
    color: colors.surface,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 2,
  },
  scoreCircle: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    borderColor: colors.gold,
  },
  scoreNumber: {
    color: colors.gold,
    fontSize: 32,
    fontWeight: '900',
  },
  scoreMax: {
    color: colors.ivory,
    fontSize: 14,
    fontWeight: '700',
  },
  scoreDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  statsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  statCol: {
    alignItems: 'center',
    gap: 2,
  },
  statNumber: {
    color: colors.surface,
    fontSize: 18,
    fontWeight: '800',
  },
  statLabel: {
    color: colors.ivory,
    fontSize: 12,
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },

  sectionHeader: {
    marginTop: spacing.xs,
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '800',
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
    marginBottom: spacing.xxs,
  },
  cardHeader: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '800',
  },
  cardSeparator: {
    height: 1,
    backgroundColor: colors.borderSubtle,
  },

  metricItem: {
    gap: spacing.xs,
  },
  metricHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metricTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metricName: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '700',
  },
  metricVal: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '800',
  },
  progressBarBg: {
    height: 8,
    backgroundColor: colors.surfaceSunken,
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  metricHint: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
  },

  incidentAlertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.dangerBg,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    gap: spacing.md,
  },
  incidentAlertContent: {
    flex: 1,
    gap: 2,
  },
  alertHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  incidentAlertTitle: {
    color: colors.danger,
    fontSize: 15,
    fontWeight: '800',
  },
  incidentAlertDesc: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
  },
  incidentBtn: {
    alignSelf: 'center',
  },

  tipRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  tipIcon: {
    marginTop: 2,
  },
  tipText: {
    flex: 1,
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
  },
});
