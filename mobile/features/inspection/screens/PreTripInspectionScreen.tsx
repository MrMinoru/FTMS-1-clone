import { useEffect, useRef, useState } from 'react';
import {
  Alert,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Gauge,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { AppScreen } from '@/components/AppScreen';
import { colors, radii, shadows, spacing } from '@/theme';

type ChecklistItem = {
  id: string;
  category: string;
  label: string;
  description: string;
};

const CHECKLIST_ITEMS: ChecklistItem[] = [
  {
    id: 'engine_oil',
    category: 'Fluids & Engine',
    label: 'Engine Oil & Coolant',
    description: 'Dipstick level optimal, radiator reservoir filled, no visible leaks.',
  },
  {
    id: 'brake_fluid',
    category: 'Fluids & Engine',
    label: 'Brake & Power Steering Fluid',
    description: 'Fluids within minimum and maximum lines, master cylinder clean.',
  },
  {
    id: 'tires_pressure',
    category: 'Tires & Brakes',
    label: 'Tire Pressure & Tread Depth',
    description: 'All 4 tires at recommended PSI (32-35 PSI) with safe tread remaining.',
  },
  {
    id: 'spare_tire',
    category: 'Tires & Brakes',
    label: 'Spare Tire & Jack Tools',
    description: 'Spare tire inflated, jack and lug wrench securely mounted in trunk.',
  },
  {
    id: 'service_brakes',
    category: 'Tires & Brakes',
    label: 'Brake & Handbrake Response',
    description: 'Foot pedal firm without sinking; handbrake holds vehicle on incline.',
  },
  {
    id: 'exterior_lights',
    category: 'Lights & Visibility',
    label: 'Headlights & Turn Signals',
    description: 'High/low beams, front and rear signal indicators working properly.',
  },
  {
    id: 'brake_hazards',
    category: 'Lights & Visibility',
    label: 'Brake Lights & Hazard Flashers',
    description: 'All 3 brake lights illuminate; hazard 4-way flashers functional.',
  },
  {
    id: 'wipers_washers',
    category: 'Lights & Visibility',
    label: 'Windshield Wipers & Mirrors',
    description: 'Blades wipe clear without streaking; rear-view mirrors intact and clean.',
  },
  {
    id: 'safety_equipment',
    category: 'Cabin & Safety',
    label: 'Seatbelts & Safety Gear',
    description: 'All passenger seatbelts latch firmly; fire extinguisher & EWD present.',
  },
  {
    id: 'cabin_sanitation',
    category: 'Cabin & Safety',
    label: 'Cabin Cleanliness & AC',
    description: 'Hotel standard air-conditioning cold, dashboard clean, trash-free.',
  },
];

type ItemStatus = 'pass' | 'attention' | 'fail';

export default function PreTripInspectionScreen() {
  const [inspectionType, setInspectionType] = useState<'pre_trip' | 'post_trip'>('pre_trip');
  const [odometer, setOdometer] = useState('45210');
  const [fuelLevel, setFuelLevel] = useState<'1/4' | '1/2' | '3/4' | 'Full'>('3/4');
  const [remarks, setRemarks] = useState('');
  const [isRemarksFocused, setIsRemarksFocused] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submissionTime, setSubmissionTime] = useState<string | null>(null);
  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      if (isRemarksFocused) {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }
    });
    return () => sub.remove();
  }, [isRemarksFocused]);

  const [statuses, setStatuses] = useState<Record<string, ItemStatus>>(() => {
    const initial: Record<string, ItemStatus> = {};
    for (const item of CHECKLIST_ITEMS) {
      initial[item.id] = 'pass';
    }
    return initial;
  });

  const setItemStatus = (id: string, status: ItemStatus) => {
    setStatuses((prev) => ({ ...prev, [id]: status }));
  };

  const failCount = Object.values(statuses).filter((s) => s === 'fail').length;
  const attentionCount = Object.values(statuses).filter((s) => s === 'attention').length;
  const passCount = Object.values(statuses).filter((s) => s === 'pass').length;

  const isVehicleFit = failCount === 0;

  const handleComplete = () => {
    if (!odometer.trim()) {
      Alert.alert('Missing Reading', 'Please enter the current odometer reading.');
      return;
    }

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ', ' + now.toLocaleDateString();
    setSubmissionTime(timeStr);
    setSubmitted(true);
  };

  const handleReset = () => {
    setSubmitted(false);
    setSubmissionTime(null);
  };

  return (
    <AppScreen
      eyebrow="Fleet Operations · FTMS"
      title={inspectionType === 'pre_trip' ? 'Pre-Trip Inspection' : 'Post-Trip Inspection'}
      description="Inspect vehicle roadworthiness and submit checklist before dispatch departure."
      headerBadge={isVehicleFit ? 'FIT FOR DISPATCH' : 'NEEDS ATTENTION'}
      scrollViewRef={scrollViewRef}>
      
      {/* SUCCESS MODAL / BANNER IF SUBMITTED */}
      {submitted ? (
        <View style={[styles.submittedCard, shadows.elevated]}>
          <View style={styles.successIconBadge}>
            <CheckCircle2 color={colors.positive} size={32} />
          </View>
          <Text style={styles.submittedTitle}>Inspection Report Logged</Text>
          <Text style={styles.submittedDescription}>
            Your {inspectionType === 'pre_trip' ? 'Pre-Trip' : 'Post-Trip'} inspection report has been recorded in the FTMS fleet database.
          </Text>

          <View style={styles.summaryBox}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Odometer:</Text>
              <Text style={styles.summaryValue}>{odometer} km</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Fuel Level:</Text>
              <Text style={styles.summaryValue}>{fuelLevel}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Checklist:</Text>
              <Text style={styles.summaryValue}>
                {passCount} Passed · {attentionCount} Flagged · {failCount} Failed
              </Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Logged At:</Text>
              <Text style={styles.summaryValue}>{submissionTime}</Text>
            </View>
          </View>

          <AppButton
            label="Perform Another Inspection"
            onPress={handleReset}
            variant="secondary"
            leftIcon={<RotateCcw color={colors.ink} size={16} />}
            style={styles.anotherButton}
          />
        </View>
      ) : (
        <>
          {/* TYPE TOGGLE (Pre-Trip vs Post-Trip) */}
          <View style={[styles.typeSwitchCard, shadows.card]}>
            <Pressable
              onPress={() => setInspectionType('pre_trip')}
              style={[
                styles.typeOption,
                inspectionType === 'pre_trip' && styles.typeOptionActive,
              ]}>
              <Text
                style={[
                  styles.typeOptionText,
                  inspectionType === 'pre_trip' && styles.typeOptionTextActive,
                ]}>
                Pre-Trip Checklist
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setInspectionType('post_trip')}
              style={[
                styles.typeOption,
                inspectionType === 'post_trip' && styles.typeOptionActive,
              ]}>
              <Text
                style={[
                  styles.typeOptionText,
                  inspectionType === 'post_trip' && styles.typeOptionTextActive,
                ]}>
                Post-Trip Return
              </Text>
            </Pressable>
          </View>

          {/* ODOMETER & FUEL CARD */}
          <View style={[styles.card, shadows.card]}>
            <View style={styles.cardHeaderRow}>
              <Gauge color={colors.maroon} size={18} />
              <Text style={styles.cardHeader}>Vehicle Readings</Text>
            </View>
            
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Current Odometer (km)</Text>
              <TextInput
                keyboardType="numeric"
                onChangeText={setOdometer}
                placeholder="e.g. 45210"
                placeholderTextColor={colors.mutedLight}
                style={styles.textInput}
                value={odometer}
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Fuel Gauge Level</Text>
              <View style={styles.fuelLevelRow}>
                {(['1/4', '1/2', '3/4', 'Full'] as const).map((level) => (
                  <Pressable
                    key={level}
                    onPress={() => setFuelLevel(level)}
                    style={[
                      styles.fuelOption,
                      fuelLevel === level && styles.fuelOptionActive,
                    ]}>
                    <Text
                      style={[
                        styles.fuelOptionText,
                        fuelLevel === level && styles.fuelOptionTextActive,
                      ]}>
                      {level}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          </View>

          {/* CHECKLIST ITEMS */}
          <View style={styles.checklistSection}>
            <View style={styles.checklistHeaderRow}>
              <Text style={styles.checklistSectionTitle}>Inspection Points</Text>
              <Text style={styles.checklistScoreText}>
                {passCount}/{CHECKLIST_ITEMS.length} Passed
              </Text>
            </View>

            {CHECKLIST_ITEMS.map((item) => {
              const currentStatus = statuses[item.id];
              return (
                <View key={item.id} style={[styles.itemCard, shadows.card]}>
                  <View style={styles.itemMeta}>
                    <Text style={styles.itemCategory}>{item.category}</Text>
                    <Text style={styles.itemLabel}>{item.label}</Text>
                    <Text style={styles.itemDescription}>{item.description}</Text>
                  </View>

                  <View style={styles.statusButtonGroup}>
                    <Pressable
                      onPress={() => setItemStatus(item.id, 'pass')}
                      style={[
                        styles.statusBtn,
                        currentStatus === 'pass' && styles.statusBtnPassActive,
                      ]}>
                      <Check
                        color={currentStatus === 'pass' ? colors.surface : colors.muted}
                        size={14}
                      />
                      <Text
                        style={[
                          styles.statusBtnText,
                          currentStatus === 'pass' && styles.statusBtnTextActive,
                        ]}>
                        Pass
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => setItemStatus(item.id, 'attention')}
                      style={[
                        styles.statusBtn,
                        currentStatus === 'attention' && styles.statusBtnWarnActive,
                      ]}>
                      <AlertTriangle
                        color={currentStatus === 'attention' ? colors.surface : colors.muted}
                        size={14}
                      />
                      <Text
                        style={[
                          styles.statusBtnText,
                          currentStatus === 'attention' && styles.statusBtnTextActive,
                        ]}>
                        Flag
                      </Text>
                    </Pressable>

                    <Pressable
                      onPress={() => setItemStatus(item.id, 'fail')}
                      style={[
                        styles.statusBtn,
                        currentStatus === 'fail' && styles.statusBtnFailActive,
                      ]}>
                      <X
                        color={currentStatus === 'fail' ? colors.surface : colors.muted}
                        size={14}
                      />
                      <Text
                        style={[
                          styles.statusBtnText,
                          currentStatus === 'fail' && styles.statusBtnTextActive,
                        ]}>
                        Fail
                      </Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>

          {/* REMARKS INPUT */}
          <View style={[styles.card, shadows.card]}>
            <Text style={styles.cardHeader}>Inspection Notes & Remarks</Text>
            <TextInput
              multiline
              numberOfLines={3}
              onFocus={() => {
                setIsRemarksFocused(true);
                setTimeout(() => {
                  scrollViewRef.current?.scrollToEnd({ animated: true });
                }, 120);
              }}
              onBlur={() => setIsRemarksFocused(false)}
              onChangeText={setRemarks}
              placeholder="Enter any vehicle notes, body dents, or parts requiring dispatch maintenance..."
              placeholderTextColor={colors.mutedLight}
              style={[
                styles.textInput,
                styles.textArea,
                isRemarksFocused && styles.inputFocused,
              ]}
              value={remarks}
            />
          </View>

          {/* SUBMIT BUTTON */}
          <AppButton
            label={
              failCount > 0
                ? `Submit Inspection (${failCount} Defects Found)`
                : 'Confirm & Sign Inspection Checklist'
            }
            onPress={handleComplete}
            size="lg"
            variant={failCount > 0 ? 'danger' : 'primary'}
            style={styles.submitBtn}
          />
        </>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  typeSwitchCard: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radii.md,
    padding: spacing.xs,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  typeOption: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: radii.sm,
  },
  typeOptionActive: {
    backgroundColor: colors.maroon,
  },
  typeOptionText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
  },
  typeOptionTextActive: {
    color: colors.surface,
  },

  card: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.md,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  cardHeader: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '800',
  },
  fieldGroup: {
    gap: spacing.xs,
  },
  fieldLabel: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '700',
  },
  textInput: {
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 15,
    color: colors.ink,
  },
  textArea: {
    minHeight: 80,
    textAlignVertical: 'top',
  },
  inputFocused: {
    borderColor: colors.maroon,
    backgroundColor: colors.surface,
  },

  fuelLevelRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  fuelOption: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fuelOptionActive: {
    backgroundColor: colors.goldLight,
    borderColor: colors.gold,
  },
  fuelOptionText: {
    color: colors.muted,
    fontSize: 13,
    fontWeight: '700',
  },
  fuelOptionTextActive: {
    color: colors.goldDark,
    fontWeight: '800',
  },

  checklistSection: {
    gap: spacing.md,
  },
  checklistHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  checklistSectionTitle: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '800',
  },
  checklistScoreText: {
    color: colors.maroon,
    fontSize: 13,
    fontWeight: '800',
  },

  itemCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.md,
  },
  itemMeta: {
    gap: 2,
  },
  itemCategory: {
    color: colors.goldDark,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  itemLabel: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '700',
  },
  itemDescription: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
    marginTop: 2,
  },

  statusButtonGroup: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  statusBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: spacing.xs,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceSubtle,
  },
  statusBtnPassActive: {
    backgroundColor: colors.positive,
    borderColor: colors.positive,
  },
  statusBtnWarnActive: {
    backgroundColor: colors.warning,
    borderColor: colors.warning,
  },
  statusBtnFailActive: {
    backgroundColor: colors.danger,
    borderColor: colors.danger,
  },
  statusBtnText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  statusBtnTextActive: {
    color: colors.surface,
  },

  submitBtn: {
    marginTop: spacing.sm,
    marginBottom: spacing.xl,
  },

  // SUBMITTED CARD
  submittedCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.md,
  },
  successIconBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.positiveBg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.positiveBorder,
  },
  submittedTitle: {
    color: colors.ink,
    fontSize: 20,
    fontWeight: '800',
  },
  submittedDescription: {
    color: colors.muted,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  summaryBox: {
    width: '100%',
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.xs,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    color: colors.muted,
    fontSize: 13,
  },
  summaryValue: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '700',
  },
  anotherButton: {
    width: '100%',
    marginTop: spacing.xs,
  },
});
