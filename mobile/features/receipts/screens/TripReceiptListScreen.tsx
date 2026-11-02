import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import type { Href } from 'expo-router';
import {
  Calendar,
  Fuel,
  Navigation,
  Plus,
  Receipt,
} from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { AppScreen } from '@/components/AppScreen';
import { EmptyState } from '@/components/EmptyState';
import {
  formatPeso,
  formatReceiptDate,
  receiptErrorMessage,
  receiptSummary,
  receiptTypeLabel,
} from '@/features/receipts/receiptUtils';
import { getDriverTripReceipts } from '@/services/driverReceipts';
import { colors, radii, shadows, spacing } from '@/theme';
import type { TripExpenseReceipt } from '@/types';

const SAMPLE_RECENT_RECEIPTS = [
  {
    id: 'demo-rcpt-1',
    expenseType: 'FUEL' as const,
    amount: '2850.00',
    transactionAt: '2026-11-01T08:45:00Z',
    merchantName: 'Petron - Makati Avenue',
    fuelVolumeLiters: '41.2',
    odometerKm: 45190,
  },
  {
    id: 'demo-rcpt-2',
    expenseType: 'TOLL' as const,
    amount: '264.00',
    transactionAt: '2026-10-31T17:30:00Z',
    merchantName: 'Skyway Stage 3 RFID',
    fuelVolumeLiters: null,
    odometerKm: null,
  },
  {
    id: 'demo-rcpt-3',
    expenseType: 'PARKING' as const,
    amount: '150.00',
    transactionAt: '2026-10-30T14:15:00Z',
    merchantName: 'SMX Parking Terminal',
    fuelVolumeLiters: null,
    odometerKm: null,
  },
];

export default function TripReceiptListScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tripId?: string | string[]; requestNumber?: string | string[] }>();
  const tripId = Array.isArray(params.tripId) ? params.tripId[0] : params.tripId;
  const requestNumber = Array.isArray(params.requestNumber) ? params.requestNumber[0] : params.requestNumber;
  const [receipts, setReceipts] = useState<TripExpenseReceipt[]>([]);
  const [isLoading, setIsLoading] = useState(Boolean(tripId));
  const [error, setError] = useState<string | null>(null);

  const loadReceipts = useCallback(
    async (signal?: AbortSignal) => {
      if (!tripId) {
        setIsLoading(false);
        return;
      }
      setIsLoading(true);
      setError(null);
      try {
        setReceipts(await getDriverTripReceipts(tripId, signal));
      } catch (loadError) {
        if (loadError instanceof Error && loadError.name === 'AbortError') return;
        setError(receiptErrorMessage(loadError));
      } finally {
        if (!signal?.aborted) setIsLoading(false);
      }
    },
    [tripId],
  );

  useEffect(() => {
    const controller = new AbortController();
    void loadReceipts(controller.signal);
    return () => controller.abort();
  }, [loadReceipts]);

  useFocusEffect(
    useCallback(() => {
      void loadReceipts();
    }, [loadReceipts]),
  );

  const isGeneralView = !tripId;

  return (
    <AppScreen
      eyebrow="Financial Logistics · FTMS"
      title="Fuel & Expense Receipts"
      description={requestNumber ? `Expenses linked to assignment ${requestNumber}` : 'Record fuel purchases, RFID toll reloads, and parking tickets.'}
      headerBadge={isGeneralView ? 'EXPENSES' : requestNumber}>

      {/* MONTHLY SUMMARY CARD (When in general view) */}
      {isGeneralView ? (
        <View style={[styles.summaryCard, shadows.elevated]}>
          <Text style={styles.summarySub}>THIS MONTH'S TOTAL LOGGED</Text>
          <Text style={styles.summaryAmount}>₱3,264.00</Text>
          <View style={styles.summaryPillsRow}>
            <View style={styles.summaryPill}>
              <Text style={styles.pillLabel}>⛽ Fuel: ₱2,850.00</Text>
            </View>
            <View style={styles.summaryPill}>
              <Text style={styles.pillLabel}>🛣️ Toll: ₱264.00</Text>
            </View>
            <View style={styles.summaryPill}>
              <Text style={styles.pillLabel}>🅿️ Parking: ₱150.00</Text>
            </View>
          </View>
        </View>
      ) : null}

      {/* ADD RECEIPT ACTION */}
      <AppButton
        label="Log Fuel / Toll Receipt"
        leftIcon={<Plus color={colors.surface} size={18} />}
        onPress={() =>
          router.push({
            pathname: '/trip-receipt-new',
            params: { tripId: tripId ?? 'general-log', requestNumber: requestNumber ?? 'General Operations' },
          } as unknown as Href)
        }
        size="md"
        style={styles.addButton}
      />

      {isLoading ? (
        <View style={[styles.stateCard, shadows.card]}>
          <ActivityIndicator color={colors.maroon} size="large" />
          <Text style={styles.stateText}>Loading expense receipts…</Text>
        </View>
      ) : error ? (
        <View style={[styles.stateCard, shadows.card]}>
          <Text style={styles.errorTitle}>Receipts Unavailable</Text>
          <Text style={styles.stateText}>{error}</Text>
          <AppButton label="Retry" onPress={() => void loadReceipts()} size="sm" />
        </View>
      ) : isGeneralView ? (
        /* GENERAL VIEW SHOWING RECENT LOGS */
        <View style={styles.list}>
          <Text style={styles.listSectionTitle}>Recent Expense Submissions</Text>
          {SAMPLE_RECENT_RECEIPTS.map((rcpt) => (
            <View key={rcpt.id} style={[styles.receiptCard, shadows.card]}>
              <View style={styles.receiptHeader}>
                <View style={styles.typeRow}>
                  <View style={styles.typeBadgeContainer}>
                    {rcpt.expenseType === 'FUEL' ? (
                      <Fuel color={colors.goldDark} size={14} />
                    ) : (
                      <Navigation color={colors.goldDark} size={14} />
                    )}
                    <Text style={styles.typeBadge}>
                      {rcpt.expenseType}
                    </Text>
                  </View>
                  <Text style={styles.merchant}>{rcpt.merchantName}</Text>
                </View>
                <Text style={styles.amount}>₱{rcpt.amount}</Text>
              </View>

              <View style={styles.metaRow}>
                <Calendar color={colors.muted} size={12} />
                <Text style={styles.meta}>{formatReceiptDate(rcpt.transactionAt)}</Text>
              </View>
              
              {rcpt.fuelVolumeLiters ? (
                <Text style={styles.fuelDetail}>
                  Volume: {rcpt.fuelVolumeLiters} Liters · Odometer: {rcpt.odometerKm} km
                </Text>
              ) : null}
            </View>
          ))}
        </View>
      ) : receipts.length === 0 ? (
        <EmptyState
          title="No receipts submitted"
          message="Fuel and toll receipts for this trip will appear here after upload."
        />
      ) : (
        <View style={styles.list}>
          {receipts.map((receipt) => (
            <Pressable
              key={receipt.id}
              accessibilityRole="button"
              accessibilityLabel={`Open ${receiptTypeLabel(receipt.expenseType)}`}
              style={({ pressed }) => [
                styles.receiptCard,
                shadows.card,
                pressed && styles.pressed,
              ]}
              onPress={() =>
                router.push({
                  pathname: '/trip-receipt-detail',
                  params: { receiptId: String(receipt.id), tripId: tripId ?? '' },
                } as unknown as Href)
              }>
              <View style={styles.receiptHeader}>
                <Text style={styles.receiptType}>{receiptTypeLabel(receipt.expenseType)}</Text>
                <Text style={styles.amount}>{formatPeso(receipt.amount)}</Text>
              </View>
              <View style={styles.metaRow}>
                <Calendar color={colors.muted} size={12} />
                <Text style={styles.meta}>{formatReceiptDate(receipt.transactionAt)}</Text>
              </View>
              <Text style={styles.summary}>{receiptSummary(receipt)}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  summaryCard: {
    backgroundColor: colors.maroonDark,
    borderRadius: radii.xl,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: 'rgba(216, 168, 78, 0.4)',
    gap: spacing.xs,
  },
  summarySub: {
    color: colors.gold,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
  },
  summaryAmount: {
    color: colors.surface,
    fontSize: 28,
    fontWeight: '900',
  },
  summaryPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  summaryPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.pill,
  },
  pillLabel: {
    color: colors.ivory,
    fontSize: 11,
    fontWeight: '700',
  },

  addButton: {
    marginBottom: spacing.xs,
  },

  listSectionTitle: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: spacing.xs,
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

  list: {
    gap: spacing.md,
    paddingBottom: spacing.xl,
  },
  receiptCard: {
    gap: spacing.xs,
    padding: spacing.lg,
    backgroundColor: colors.surface,
    borderColor: colors.borderSubtle,
    borderWidth: 1,
    borderRadius: radii.lg,
  },
  pressed: {
    opacity: 0.8,
  },
  receiptHeader: {
    flexDirection: 'row',
    gap: spacing.md,
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  typeRow: {
    gap: 2,
    flex: 1,
  },
  typeBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  typeBadge: {
    color: colors.goldDark,
    fontSize: 11,
    fontWeight: '800',
  },
  merchant: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '700',
  },
  receiptType: {
    color: colors.ink,
    fontSize: 15,
    fontWeight: '800',
  },
  amount: {
    color: colors.maroon,
    fontSize: 17,
    fontWeight: '800',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  meta: {
    color: colors.muted,
    fontSize: 12,
  },
  fuelDetail: {
    color: colors.muted,
    fontSize: 12,
    marginTop: 2,
  },
  summary: {
    color: colors.ink,
    fontSize: 13,
    lineHeight: 18,
  },
});
