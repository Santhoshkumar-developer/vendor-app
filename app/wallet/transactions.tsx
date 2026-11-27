import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { AppHeader } from '../../src/components/AppHeader';
import { useAppStore } from '../../src/store/authStore';
import { Colors, Shadows } from '../../src/theme/colors';

/**
 * Screen 2.1 - Transaction History Screen (Sub-screen of Wallet)
 * Preserves:
 * - Header: Back arrow + "Transaction History"
 * - Penalty & Payout rows:
 *   e.g. "VendorPenalty for PNM09918077_Delay/App not used_6181 Created"
 *   "Sun 26 Jul 2026 10:32 pm • Closing balance: -₹38922"
 *   Right side: "- ₹500", "- ₹400", "- ₹1961" + "Debited" in red
 * - Centered "Load More" pagination button
 */
export default function TransactionHistoryScreen() {
  const transactions = useAppStore(state => state.transactions);
  const [visibleCount, setVisibleCount] = useState(5);
  const [filter, setFilter] = useState<'All' | 'Penalty' | 'Payout'>('All');

  const filtered = transactions.filter(t => {
    if (filter === 'Penalty') return t.title.includes('VendorPenalty');
    if (filter === 'Payout') return t.title.includes('VendorOrderPayout');
    return true;
  });

  const displayed = filtered.slice(0, visibleCount);

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Transaction History"
        subtitle="Audit Ledger • Penalties & Order Payouts"
        showBack
      />

      {/* Filter Chips */}
      <View style={styles.filterStrip}>
        {(['All', 'Penalty', 'Payout'] as const).map(tab => {
          const active = filter === tab;
          return (
            <TouchableOpacity
              key={tab}
              style={[styles.filterPill, active && styles.filterPillActive]}
              onPress={() => setFilter(tab)}
            >
              <Text
                style={[styles.filterText, active && styles.filterTextActive]}
              >
                {tab === 'All'
                  ? `All Entries (${transactions.length})`
                  : tab === 'Penalty'
                  ? 'Penalties'
                  : 'Order Payouts'}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {displayed.map(txn => {
          const isPenalty = txn.title.includes('VendorPenalty');
          const isDebit = txn.type === 'Debited';

          return (
            <View key={txn.txn_id} style={styles.ledgerCard}>
              <View style={styles.leftRow}>
                <View
                  style={[
                    styles.iconAvatar,
                    isPenalty ? styles.penaltyAvatar : styles.payoutAvatar,
                  ]}
                >
                  <MaterialCommunityIcons
                    name={
                      isPenalty
                        ? 'clock-alert-outline'
                        : 'truck-delivery-outline'
                    }
                    size={20}
                    color={isPenalty ? Colors.roseDark : Colors.brandBlue}
                  />
                </View>

                <View style={styles.detailsCol}>
                  <View style={styles.refChipRow}>
                    <View style={styles.bookingRefChip}>
                      <Text style={styles.bookingRefText}>
                        {txn.booking_ref}
                      </Text>
                    </View>
                    <Text style={styles.reasonTag}>{txn.reason_code}</Text>
                  </View>

                  <Text style={styles.txnTitle}>{txn.title}</Text>

                  <Text style={styles.timestampText}>
                    {txn.created_at} •{' '}
                    <Text style={styles.closingBalanceText}>
                      Closing balance: {txn.closing_balance < 0 ? '-' : ''}₹
                      {Math.abs(txn.closing_balance)}
                    </Text>
                  </Text>
                </View>
              </View>

              <View style={styles.rightCol}>
                <Text style={styles.amountText}>
                  {txn.amount < 0
                    ? `- ₹${Math.abs(txn.amount)}`
                    : `+ ₹${txn.amount}`}
                </Text>
                <View
                  style={[
                    styles.statusPill,
                    isDebit ? styles.debitPill : styles.creditPill,
                  ]}
                >
                  <Text
                    style={[
                      styles.statusText,
                      isDebit ? styles.debitText : styles.creditText,
                    ]}
                  >
                    {txn.type}
                  </Text>
                </View>
              </View>
            </View>
          );
        })}

        {/* Pagination: Load More */}
        <TouchableOpacity
          style={styles.loadMoreBtn}
          onPress={() => setVisibleCount(prev => prev + 5)}
          activeOpacity={0.8}
        >
          <Ionicons
            name="cloud-download-outline"
            size={16}
            color={Colors.brandBlue}
          />
          <Text style={styles.loadMoreText}>
            {visibleCount < filtered.length
              ? 'Load More'
              : 'Load More (All synced from Google Sheet)'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  filterStrip: {
    flexDirection: 'row',
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 6,
    gap: 8,
  },
  filterPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterPillActive: {
    backgroundColor: Colors.navyDeep,
    borderColor: Colors.navyDeep,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  filterTextActive: {
    color: Colors.white,
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 36,
  },
  ledgerCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    ...Shadows.card,
  },
  leftRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    flex: 1,
    paddingRight: 10,
  },
  iconAvatar: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  penaltyAvatar: {
    backgroundColor: Colors.roseLight,
  },
  payoutAvatar: {
    backgroundColor: Colors.brandBlueLight,
  },
  detailsCol: {
    flex: 1,
  },
  refChipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
    flexWrap: 'wrap',
  },
  bookingRefChip: {
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  bookingRefText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  reasonTag: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  txnTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
    lineHeight: 19,
  },
  timestampText: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 6,
    lineHeight: 16,
  },
  closingBalanceText: {
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  rightCol: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  amountText: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  statusPill: {
    marginTop: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  debitPill: {
    backgroundColor: Colors.roseLight,
  },
  creditPill: {
    backgroundColor: Colors.emeraldLight,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '800',
  },
  debitText: {
    color: Colors.roseDark,
  },
  creditText: {
    color: Colors.emeraldDark,
  },
  loadMoreBtn: {
    marginTop: 8,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: Colors.brandBlueLight,
    borderWidth: 1,
    borderColor: Colors.brandBlueSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  loadMoreText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.brandBlue,
  },
});
