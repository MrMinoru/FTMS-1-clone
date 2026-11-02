import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  AlertOctagon,
  AlertTriangle,
  Car,
  CheckCircle2,
  HeartPulse,
  MapPin,
  PhoneCall,
  RotateCcw,
  Wrench,
} from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { AppScreen } from '@/components/AppScreen';
import { colors, radii, shadows, spacing } from '@/theme';

type IncidentCategory =
  | 'breakdown'
  | 'collision'
  | 'flat_tire'
  | 'road_obstruction'
  | 'medical';

type UrgencyLevel = 'low' | 'moderate' | 'critical';

const CATEGORIES: {
  id: IncidentCategory;
  label: string;
  icon: typeof Wrench;
  desc: string;
}[] = [
  {
    id: 'breakdown',
    label: 'Vehicle Breakdown',
    icon: Wrench,
    desc: 'Engine failure, overheating, transmission, or electrical issues.',
  },
  {
    id: 'collision',
    label: 'Traffic Collision',
    icon: Car,
    desc: 'Minor or major accident involving another vehicle or obstacle.',
  },
  {
    id: 'flat_tire',
    label: 'Flat Tire / Puncture',
    icon: AlertOctagon,
    desc: 'Punctured or blown tire requiring spare installation or towing.',
  },
  {
    id: 'road_obstruction',
    label: 'Road Obstruction / Flood',
    icon: AlertTriangle,
    desc: 'Passage impassable due to roadworks, flash flooding, or protests.',
  },
  {
    id: 'medical',
    label: 'Passenger Medical Issue',
    icon: HeartPulse,
    desc: 'Guest or passenger requires urgent first aid or hospital transport.',
  },
];

export default function IncidentReportScreen() {
  const [category, setCategory] = useState<IncidentCategory>('breakdown');
  const [urgency, setUrgency] = useState<UrgencyLevel>('moderate');
  const [location, setLocation] = useState('Makati Avenue near Oxford Suites');
  const [details, setDetails] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [incidentId, setIncidentId] = useState<string | null>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  const handleCallDispatch = () => {
    Linking.openURL('tel:+63288991111').catch(() => {
      Alert.alert(
        'Dispatch Hotline',
        'Direct hotline: +63 (2) 8899-1111 (Oxford Suites Dispatch Desk)',
      );
    });
  };

  const handleSubmit = () => {
    if (!location.trim()) {
      Alert.alert('Missing Location', 'Please provide the current location or nearest landmark.');
      return;
    }
    if (!details.trim()) {
      Alert.alert('Missing Details', 'Please describe what happened so dispatch can take action.');
      return;
    }

    const genId = 'INC-' + Math.floor(100000 + Math.random() * 900000);
    setIncidentId(genId);
    setSubmitted(true);
  };

  const handleReset = () => {
    setSubmitted(false);
    setIncidentId(null);
    setDetails('');
  };

  return (
    <AppScreen
      eyebrow="Safety & Emergency · FTMS"
      title="Incident & Emergency Report"
      description="Report road incidents, mechanical breakdowns, or request immediate fleet assistance."
      headerBadge={submitted ? 'LOGGED' : 'STANDBY'}
      scrollViewRef={scrollViewRef}>

      {/* DISPATCH HOTLINE HERO BANNER */}
      <View style={[styles.hotlineCard, shadows.elevated]}>
        <View style={styles.hotlineLeft}>
          <Text style={styles.hotlineBadge}>24/7 FLEET DISPATCH</Text>
          <Text style={styles.hotlineTitle}>Need Urgent Support?</Text>
          <Text style={styles.hotlineSubtitle}>Call Dispatch Office: (02) 8899-1111</Text>
        </View>
        <Pressable
          onPress={handleCallDispatch}
          style={styles.callButton}
          accessibilityRole="button">
          <PhoneCall color={colors.ink} size={15} />
          <Text style={styles.callButtonText}>CALL</Text>
        </Pressable>
      </View>

      {submitted ? (
        <View style={[styles.submittedCard, shadows.elevated]}>
          <View style={styles.successIconBadge}>
            <AlertTriangle color={colors.danger} size={32} />
          </View>
          <Text style={styles.submittedTitle}>Incident Dispatched to Fleet Ops</Text>
          <Text style={styles.submittedRefText}>Incident Ref: {incidentId}</Text>
          <Text style={styles.submittedDescription}>
            Fleet supervisors and dispatch officers have been notified with high priority. Stay in a safe roadside location.
          </Text>

          <View style={styles.instructionsBox}>
            <Text style={styles.instructionsTitle}>Safety Checklist:</Text>
            <Text style={styles.instructionItem}>1. Turn on Hazard Flashers immediately.</Text>
            <Text style={styles.instructionItem}>2. Deploy Early Warning Device (EWD) 4m behind car.</Text>
            <Text style={styles.instructionItem}>3. Keep passengers safely away from traffic lane.</Text>
          </View>

          <AppButton
            label="File Another Incident / Update"
            onPress={handleReset}
            variant="secondary"
            leftIcon={<RotateCcw color={colors.ink} size={16} />}
            style={styles.anotherButton}
          />
        </View>
      ) : (
        <>
          {/* CATEGORY SELECTION */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Incident Classification</Text>
          </View>

          <View style={styles.categoryList}>
            {CATEGORIES.map((cat) => {
              const isSelected = category === cat.id;
              const IconComp = cat.icon;
              return (
                <Pressable
                  key={cat.id}
                  onPress={() => setCategory(cat.id)}
                  style={[
                    styles.categoryCard,
                    shadows.card,
                    isSelected && styles.categoryCardSelected,
                  ]}>
                  <View style={[styles.catIconBox, isSelected && styles.catIconBoxSelected]}>
                    <IconComp
                      color={isSelected ? colors.maroon : colors.muted}
                      size={20}
                    />
                  </View>
                  <View style={styles.catContent}>
                    <Text
                      style={[
                        styles.catLabel,
                        isSelected && styles.catLabelSelected,
                      ]}>
                      {cat.label}
                    </Text>
                    <Text style={styles.catDesc}>{cat.desc}</Text>
                  </View>
                  <View
                    style={[
                      styles.radioCircle,
                      isSelected && styles.radioCircleSelected,
                    ]}
                  />
                </Pressable>
              );
            })}
          </View>

          {/* URGENCY LEVEL */}
          <View style={[styles.card, shadows.card]}>
            <Text style={styles.cardHeader}>Severity & Operational Impact</Text>
            <View style={styles.urgencyRow}>
              {(['low', 'moderate', 'critical'] as const).map((lvl) => {
                const isActive = urgency === lvl;
                return (
                  <Pressable
                    key={lvl}
                    onPress={() => setUrgency(lvl)}
                    style={[
                      styles.urgencyOption,
                      lvl === 'low' && isActive && styles.urgencyLowActive,
                      lvl === 'moderate' && isActive && styles.urgencyModActive,
                      lvl === 'critical' && isActive && styles.urgencyCritActive,
                    ]}>
                    <Text
                      style={[
                        styles.urgencyText,
                        isActive && styles.urgencyTextActive,
                      ]}>
                      {lvl.toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {/* LOCATION & LANDMARK */}
          <View style={[styles.card, shadows.card]}>
            <View style={styles.fieldHeaderRow}>
              <MapPin color={colors.maroon} size={16} />
              <Text style={styles.cardHeader}>Current Location & Landmark</Text>
            </View>
            <TextInput
              onChangeText={setLocation}
              placeholder="e.g. EDSA corner Ayala Ave near MRT station"
              placeholderTextColor={colors.mutedLight}
              style={styles.textInput}
              value={location}
            />
          </View>

          {/* INCIDENT DETAILS */}
          <View style={[styles.card, shadows.card]}>
            <Text style={styles.cardHeader}>Incident Description</Text>
            <TextInput
              multiline
              numberOfLines={4}
              onFocus={() => {
                setTimeout(() => {
                  scrollViewRef.current?.scrollToEnd({ animated: true });
                }, 120);
              }}
              onChangeText={setDetails}
              placeholder="Explain the situation, passenger condition, and required assistance (e.g. tow truck, replacement vehicle)..."
              placeholderTextColor={colors.mutedLight}
              style={[styles.textInput, styles.textArea]}
              value={details}
            />
          </View>

          <AppButton
            label="Transmit Incident Report to Dispatch"
            onPress={handleSubmit}
            size="lg"
            variant={urgency === 'critical' ? 'danger' : 'primary'}
            style={styles.submitBtn}
          />
        </>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  hotlineCard: {
    backgroundColor: colors.maroonDark,
    borderRadius: radii.xl,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(216, 168, 78, 0.4)',
  },
  hotlineLeft: {
    flex: 1,
    gap: 2,
  },
  hotlineBadge: {
    color: colors.gold,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 1,
  },
  hotlineTitle: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: '800',
  },
  hotlineSubtitle: {
    color: colors.ivory,
    fontSize: 12,
  },
  callButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.gold,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.md,
  },
  callButtonText: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '900',
  },

  sectionHeader: {
    marginTop: spacing.xs,
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '800',
  },

  categoryList: {
    gap: spacing.sm,
  },
  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1.5,
    borderColor: colors.borderSubtle,
    gap: spacing.md,
  },
  categoryCardSelected: {
    borderColor: colors.maroon,
    backgroundColor: colors.burgundySoft,
  },
  catIconBox: {
    width: 38,
    height: 38,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catIconBoxSelected: {
    backgroundColor: 'rgba(134, 26, 43, 0.12)',
  },
  catContent: {
    flex: 1,
    gap: 2,
  },
  catLabel: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '700',
  },
  catLabelSelected: {
    color: colors.maroon,
    fontWeight: '800',
  },
  catDesc: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.border,
  },
  radioCircleSelected: {
    borderColor: colors.maroon,
    backgroundColor: colors.maroon,
  },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.md,
  },
  fieldHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  cardHeader: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '800',
  },

  urgencyRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  urgencyOption: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  urgencyLowActive: {
    backgroundColor: colors.positiveBg,
    borderColor: colors.positive,
  },
  urgencyModActive: {
    backgroundColor: colors.warningBg,
    borderColor: colors.warning,
  },
  urgencyCritActive: {
    backgroundColor: colors.dangerBg,
    borderColor: colors.danger,
  },
  urgencyText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '800',
  },
  urgencyTextActive: {
    color: colors.ink,
  },

  textInput: {
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 14,
    color: colors.ink,
  },
  textArea: {
    minHeight: 90,
    textAlignVertical: 'top',
  },

  submitBtn: {
    marginTop: spacing.xs,
    marginBottom: spacing.xl,
  },

  // SUBMITTED CARD
  submittedCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    gap: spacing.md,
  },
  successIconBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.dangerBg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.dangerBorder,
  },
  submittedTitle: {
    color: colors.danger,
    fontSize: 19,
    fontWeight: '800',
    textAlign: 'center',
  },
  submittedRefText: {
    color: colors.maroon,
    fontSize: 13,
    fontWeight: '800',
    backgroundColor: colors.burgundySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  submittedDescription: {
    color: colors.muted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  instructionsBox: {
    width: '100%',
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  instructionsTitle: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '800',
    marginBottom: 2,
  },
  instructionItem: {
    color: colors.ink,
    fontSize: 12,
    lineHeight: 18,
  },
  anotherButton: {
    width: '100%',
    marginTop: spacing.xs,
  },
});
