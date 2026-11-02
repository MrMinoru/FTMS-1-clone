import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  MapPin,
  Navigation,
  Users,
} from 'lucide-react-native';

import { AppScreen } from '@/components/AppScreen';
import { colors, radii, shadows, spacing } from '@/theme';

type HistoryTrip = {
  id: string;
  requestNumber: string;
  category: string;
  date: string;
  duration: string;
  pickup: string;
  destination: string;
  passengers: number;
  vehicle: string;
  status: 'COMPLETED' | 'CANCELLED';
};

const COMPLETED_TRIPS: HistoryTrip[] = [
  {
    id: 'trip-hist-1',
    requestNumber: 'TR-2026-0042',
    category: 'Airport VIP Transfer',
    date: 'Nov 1, 2026 · 09:30 AM',
    duration: '45 mins · 18.4 km',
    pickup: 'NAIA Terminal 3 International Arrival',
    destination: 'Oxford Suites Makati (Main Lobby)',
    passengers: 2,
    vehicle: 'Toyota HiAce Grandia (ABC-1234)',
    status: 'COMPLETED',
  },
  {
    id: 'trip-hist-2',
    requestNumber: 'TR-2026-0039',
    category: 'Executive Staff Shuttle',
    date: 'Oct 31, 2026 · 05:15 PM',
    duration: '32 mins · 12.1 km',
    pickup: 'Oxford Suites Makati',
    destination: 'BGC Corporate Center, Taguig',
    passengers: 4,
    vehicle: 'Toyota Innova 2.8 E (XYZ-5678)',
    status: 'COMPLETED',
  },
  {
    id: 'trip-hist-3',
    requestNumber: 'TR-2026-0035',
    category: 'Hotel Event Logistics',
    date: 'Oct 30, 2026 · 02:00 PM',
    duration: '50 mins · 21.0 km',
    pickup: 'SMX Convention Center Manila',
    destination: 'Oxford Suites Makati',
    passengers: 3,
    vehicle: 'Toyota HiAce Grandia (ABC-1234)',
    status: 'COMPLETED',
  },
  {
    id: 'trip-hist-4',
    requestNumber: 'TR-2026-0031',
    category: 'Guest City Tour',
    date: 'Oct 29, 2026 · 10:00 AM',
    duration: '2h 15m · 35.6 km',
    pickup: 'Oxford Suites Makati',
    destination: 'Intramuros Historic District, Manila',
    passengers: 3,
    vehicle: 'Nissan Urvan NV350 (NDB-9012)',
    status: 'COMPLETED',
  },
];

export default function TripHistoryScreen() {
  const [filter, setFilter] = useState<'all' | 'vip' | 'staff'>('all');

  const filteredTrips = COMPLETED_TRIPS.filter((t) => {
    if (filter === 'vip') return t.category.includes('VIP') || t.category.includes('Guest');
    if (filter === 'staff') return t.category.includes('Staff') || t.category.includes('Logistics');
    return true;
  });

  return (
    <AppScreen
      eyebrow="Trip Archive · FTMS"
      title="Trip History"
      description="Record of completed dispatch assignments, guest shuttles, and passenger logs."
      headerBadge={`${COMPLETED_TRIPS.length} LOGGED`}>

      {/* FILTER PILLS */}
      <View style={styles.filterRow}>
        <Pressable
          onPress={() => setFilter('all')}
          style={[styles.filterPill, filter === 'all' && styles.filterPillActive]}>
          <Text style={[styles.filterText, filter === 'all' && styles.filterTextActive]}>
            All Trips ({COMPLETED_TRIPS.length})
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setFilter('vip')}
          style={[styles.filterPill, filter === 'vip' && styles.filterPillActive]}>
          <Text style={[styles.filterText, filter === 'vip' && styles.filterTextActive]}>
            Guest & VIP
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setFilter('staff')}
          style={[styles.filterPill, filter === 'staff' && styles.filterPillActive]}>
          <Text style={[styles.filterText, filter === 'staff' && styles.filterTextActive]}>
            Staff & Logistics
          </Text>
        </Pressable>
      </View>

      {/* TRIP CARDS LIST */}
      <View style={styles.list}>
        {filteredTrips.map((trip) => (
          <View key={trip.id} style={[styles.historyCard, shadows.card]}>
            <View style={styles.cardTopRow}>
              <View>
                <Text style={styles.tripReq}>{trip.requestNumber}</Text>
                <Text style={styles.tripCat}>{trip.category}</Text>
              </View>
              <View style={styles.completedBadge}>
                <CheckCircle2 color={colors.positive} size={12} />
                <Text style={styles.completedBadgeText}>COMPLETED</Text>
              </View>
            </View>

            <View style={styles.routeContainer}>
              <View style={styles.routeItem}>
                <MapPin color={colors.maroon} size={15} style={styles.routeIcon} />
                <View style={styles.routeMeta}>
                  <Text style={styles.routePointLabel}>Pickup Point</Text>
                  <Text style={styles.routePointName}>{trip.pickup}</Text>
                </View>
              </View>

              <View style={styles.routeConnector} />

              <View style={styles.routeItem}>
                <Navigation color={colors.ink} size={15} style={styles.routeIcon} />
                <View style={styles.routeMeta}>
                  <Text style={styles.routePointLabel}>Destination</Text>
                  <Text style={styles.routePointName}>{trip.destination}</Text>
                </View>
              </View>
            </View>

            <View style={styles.footerRow}>
              <View style={styles.metaRow}>
                <Calendar color={colors.muted} size={13} />
                <Text style={styles.footerMeta}>{trip.date}</Text>
              </View>
              <View style={styles.metaRow}>
                <Clock color={colors.muted} size={13} />
                <Text style={styles.footerMeta}>{trip.duration}</Text>
              </View>
            </View>

            <View style={styles.vehicleRow}>
              <View style={styles.metaRow}>
                <Car color={colors.ink} size={13} />
                <Text style={styles.vehicleText}>{trip.vehicle}</Text>
              </View>
              <View style={styles.metaRow}>
                <Users color={colors.muted} size={13} />
                <Text style={styles.passengerText}>{trip.passengers} Pax</Text>
              </View>
            </View>
          </View>
        ))}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  filterRow: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  filterPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  filterPillActive: {
    backgroundColor: colors.maroon,
    borderColor: colors.maroon,
  },
  filterText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  filterTextActive: {
    color: colors.surface,
  },

  list: {
    gap: spacing.md,
    paddingBottom: spacing.lg,
  },
  historyCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    gap: spacing.md,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  tripReq: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '800',
  },
  tripCat: {
    color: colors.goldDark,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 1,
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.positiveBg,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.positiveBorder,
  },
  completedBadgeText: {
    color: colors.positive,
    fontSize: 10,
    fontWeight: '800',
  },

  routeContainer: {
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radii.md,
    padding: spacing.md,
    gap: spacing.xs,
  },
  routeItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  routeIcon: {
    marginTop: 2,
  },
  routeConnector: {
    width: 2,
    height: 12,
    marginLeft: 6,
    backgroundColor: colors.border,
    marginVertical: -2,
  },
  routeMeta: {
    flex: 1,
  },
  routePointLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  routePointName: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '600',
  },

  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: spacing.xs,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerMeta: {
    color: colors.muted,
    fontSize: 12,
  },
  vehicleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.borderSubtle,
  },
  vehicleText: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '700',
  },
  passengerText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
});
