import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import {
  AlertTriangle,
  ArrowRight,
  Car,
  ClipboardCheck,
  MapPin,
  Navigation,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Users,
} from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { AppScreen } from '@/components/AppScreen';
import { ApiError } from '@/services/api';
import { getDriverTrips } from '@/services/driverTrips';
import { colors, radii, shadows, spacing } from '@/theme';
import type { DriverTrip } from '@/types';

function formatSchedule(value: string) {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(new Date(value));
}

function tripErrorMessage(error: unknown) {
  if (error instanceof ApiError && error.status === 401) {
    return 'Your driver session has expired. Sign in again to reload assignments.';
  }
  if (error instanceof ApiError) {
    return error.message;
  }
  return 'Unable to load assigned trips.';
}

export default function MyTripsScreen() {
  const router = useRouter();
  const [trips, setTrips] = useState<DriverTrip[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadTrips = useCallback(async (signal?: AbortSignal) => {
    setIsLoading(true);
    setError(null);
    try {
      setTrips(await getDriverTrips(signal));
    } catch (loadError) {
      if (loadError instanceof Error && loadError.name === 'AbortError') {
        return;
      }
      setError(tripErrorMessage(loadError));
    } finally {
      if (!signal?.aborted) {
        setIsLoading(false);
      }
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      const controller = new AbortController();
      void loadTrips(controller.signal);
      return () => controller.abort();
    }, [loadTrips]),
  );

  return (
    <AppScreen
      eyebrow="Fleet Dispatch · FTMS"
      title="Driver Trips & Operations"
      description="Active dispatch assignments, route navigation, and daily vehicle tasks."
      headerBadge={trips.length > 0 ? `${trips.length} ACTIVE` : 'ON STANDBY'}>

      {/* QUICK OPERATIONAL ACTIONS BAR */}
      <View style={styles.quickActionsContainer}>
        <Text style={styles.quickSectionTitle}>Quick Operations</Text>
        <View style={styles.actionGrid}>
          <Pressable
            onPress={() => router.push('/inspection')}
            style={[styles.actionCard, shadows.card]}>
            <View style={[styles.iconWrapper, { backgroundColor: colors.burgundySoft }]}>
              <ClipboardCheck color={colors.maroon} size={20} />
            </View>
            <Text style={styles.actionTitle}>Vehicle Inspection</Text>
            <Text style={styles.actionDesc}>Pre/Post-trip check</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/receipts')}
            style={[styles.actionCard, shadows.card]}>
            <View style={[styles.iconWrapper, { backgroundColor: colors.goldLight }]}>
              <Receipt color={colors.goldDark} size={20} />
            </View>
            <Text style={styles.actionTitle}>Fuel & Receipts</Text>
            <Text style={styles.actionDesc}>Log gas & toll fees</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/safety')}
            style={[styles.actionCard, shadows.card]}>
            <View style={[styles.iconWrapper, { backgroundColor: colors.positiveBg }]}>
              <ShieldCheck color={colors.positive} size={20} />
            </View>
            <Text style={styles.actionTitle}>Safety Score</Text>
            <Text style={styles.actionDesc}>96/100 · Tier 1</Text>
          </Pressable>

          <Pressable
            onPress={() => router.push('/incident')}
            style={[styles.actionCard, styles.actionCardAlert, shadows.card]}>
            <View style={[styles.iconWrapper, { backgroundColor: colors.dangerBg }]}>
              <AlertTriangle color={colors.danger} size={20} />
            </View>
            <Text style={[styles.actionTitle, styles.actionTitleAlert]}>Incident / SOS</Text>
            <Text style={styles.actionDesc}>Road breakdown aid</Text>
          </Pressable>
        </View>
      </View>

      {/* DISPATCH TRIPS SECTION */}
      <View style={styles.tripsHeaderRow}>
        <Text style={styles.tripsSectionTitle}>Assigned Dispatch Trips</Text>
        <Pressable onPress={() => void loadTrips()} hitSlop={8} style={styles.refreshBtn}>
          <RefreshCw color={colors.maroon} size={14} />
          <Text style={styles.refreshText}>Refresh</Text>
        </Pressable>
      </View>

      {isLoading ? (
        <View style={[styles.stateCard, shadows.card]}>
          <ActivityIndicator color={colors.maroon} size="large" />
          <Text style={styles.stateText}>Syncing assigned trips with dispatch desk…</Text>
        </View>
      ) : error ? (
        <View style={[styles.stateCard, shadows.card]}>
          <Text style={styles.errorTitle}>Dispatch Synchronization Failed</Text>
          <Text style={styles.stateText}>{error}</Text>
          <AppButton label="Retry Connection" onPress={() => void loadTrips()} size="sm" />
        </View>
      ) : trips.length === 0 ? (
        <View style={[styles.standbyCard, shadows.card]}>
          <View style={styles.standbyIconCircle}>
            <Car color={colors.maroon} size={28} />
          </View>
          <Text style={styles.standbyTitle}>Ready for Dispatch</Text>
          <Text style={styles.standbyMessage}>
            You currently have no pending trips. You will receive an immediate alert once the dispatch desk assigns a guest or staff transport.
          </Text>
          <View style={styles.standbyTipBox}>
            <Text style={styles.standbyTipTitle}>Operational Readiness Tip:</Text>
            <Text style={styles.standbyTipText}>
              Ensure your pre-trip walk-around inspection is completed before departing the hotel driveway.
            </Text>
          </View>
        </View>
      ) : (
        <View style={styles.list}>
          {trips.map((trip) => (
            <Pressable
              key={trip.id}
              accessibilityRole="button"
              accessibilityLabel={`Open ${trip.requestNumber}`}
              onPress={() =>
                router.push({ pathname: '/trips/[tripId]', params: { tripId: trip.id } })
              }
              style={({ pressed }) => [
                styles.tripCard,
                shadows.card,
                pressed && styles.pressed,
              ]}>
              <View style={styles.cardHeader}>
                <View style={styles.headerCopy}>
                  <Text style={styles.requestNumber}>{trip.requestNumber}</Text>
                  <Text style={styles.schedule}>{formatSchedule(trip.scheduledPickupAt)}</Text>
                </View>
                <View
                  style={[
                    styles.statusBadge,
                    trip.execution.status !== 'ASSIGNED' && styles.readyBadge,
                  ]}>
                  <Text
                    style={[
                      styles.statusText,
                      trip.execution.status !== 'ASSIGNED' && styles.readyText,
                    ]}>
                    {trip.execution.statusLabel}
                  </Text>
                </View>
              </View>

              <View style={styles.routeContainer}>
                <View style={styles.route}>
                  <MapPin color={colors.maroon} size={16} style={styles.routeIcon} />
                  <View style={styles.routeCopy}>
                    <Text style={styles.locationLabel}>Pickup Point</Text>
                    <Text style={styles.locationName}>{trip.pickup.name}</Text>
                    <Text style={styles.address}>{trip.pickup.address}</Text>
                  </View>
                </View>

                <View style={styles.routeLine} />

                <View style={styles.route}>
                  <Navigation color={colors.ink} size={16} style={styles.routeIcon} />
                  <View style={styles.routeCopy}>
                    <Text style={styles.locationLabel}>Destination</Text>
                    <Text style={styles.locationName}>{trip.destination.name}</Text>
                    <Text style={styles.address}>{trip.destination.address}</Text>
                  </View>
                </View>
              </View>

              <View style={styles.cardFooter}>
                <View style={styles.vehicleRow}>
                  <Car color={colors.muted} size={15} />
                  <Text style={styles.vehicle}>
                    {trip.vehicle.displayName} · <Text style={styles.plate}>{trip.vehicle.plateNumber}</Text>
                  </Text>
                </View>
                <View style={styles.openDetailsRow}>
                  <Text style={styles.openLabel}>View details</Text>
                  <ArrowRight color={colors.maroon} size={14} />
                </View>
              </View>
            </Pressable>
          ))}
        </View>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  quickActionsContainer: {
    gap: spacing.sm,
  },
  quickSectionTitle: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '800',
  },
  actionGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.sm,
  },
  actionCard: {
    width: '48.5%',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: 3,
  },
  actionCardAlert: {
    borderColor: colors.dangerBorder,
    backgroundColor: colors.dangerBg,
  },
  iconWrapper: {
    width: 36,
    height: 36,
    borderRadius: radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  actionTitle: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '800',
  },
  actionTitleAlert: {
    color: colors.danger,
  },
  actionDesc: {
    color: colors.muted,
    fontSize: 11,
  },

  tripsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  tripsSectionTitle: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '800',
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  refreshText: {
    color: colors.maroon,
    fontSize: 13,
    fontWeight: '700',
  },

  list: {
    gap: spacing.md,
  },
  stateCard: {
    minHeight: 180,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.xl,
    backgroundColor: colors.surface,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radii.lg,
  },
  stateText: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
  },
  errorTitle: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '700',
    textAlign: 'center',
  },

  standbyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.xl,
    padding: spacing.xl,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.md,
  },
  standbyIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.burgundySoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(134, 26, 43, 0.2)',
  },
  standbyTitle: {
    color: colors.ink,
    fontSize: 19,
    fontWeight: '800',
  },
  standbyMessage: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 340,
  },
  standbyTipBox: {
    width: '100%',
    backgroundColor: colors.goldLight,
    padding: spacing.md,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: 'rgba(216, 168, 78, 0.4)',
    gap: 2,
  },
  standbyTipTitle: {
    color: colors.goldDark,
    fontSize: 12,
    fontWeight: '800',
  },
  standbyTipText: {
    color: colors.ink,
    fontSize: 12,
    lineHeight: 17,
  },

  // TRIP CARD
  tripCard: {
    padding: spacing.lg,
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderColor: colors.borderSubtle,
    borderWidth: 1.5,
    borderRadius: radii.lg,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.995 }],
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  headerCopy: {
    flex: 1,
    gap: 2,
  },
  requestNumber: {
    color: colors.ink,
    fontSize: 18,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  schedule: {
    color: colors.muted,
    fontSize: 13,
  },
  statusBadge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    backgroundColor: colors.warningBg,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.warningBorder,
  },
  readyBadge: {
    backgroundColor: colors.positiveBg,
    borderColor: colors.positiveBorder,
  },
  statusText: {
    color: colors.warning,
    fontSize: 11,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  readyText: {
    color: colors.positive,
  },

  routeContainer: {
    backgroundColor: colors.surfaceSubtle,
    padding: spacing.md,
    borderRadius: radii.md,
    gap: spacing.xs,
  },
  route: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  routeIcon: {
    marginTop: 2,
  },
  routeLine: {
    width: 2,
    height: 14,
    marginVertical: -2,
    marginLeft: 7,
    backgroundColor: colors.border,
  },
  routeCopy: {
    flex: 1,
    gap: 1,
  },
  locationLabel: {
    color: colors.goldDark,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  locationName: {
    color: colors.ink,
    fontSize: 14,
    fontWeight: '700',
  },
  address: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 16,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    paddingTop: spacing.sm,
    borderTopColor: colors.borderSubtle,
    borderTopWidth: 1,
  },
  vehicleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    flex: 1,
  },
  vehicle: {
    color: colors.muted,
    fontSize: 13,
  },
  plate: {
    color: colors.ink,
    fontWeight: '700',
  },
  openDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  openLabel: {
    color: colors.maroon,
    fontSize: 13,
    fontWeight: '800',
  },
});
