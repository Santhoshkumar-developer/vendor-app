import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { AppHeader } from '../../src/components/AppHeader';
import { useAppStore } from '../../src/store/authStore';
import { Colors, Shadows } from '../../src/theme/colors';

function formatCurrency(val: number): string {
  const abs = Math.abs(val);
  const sign = val < 0 ? '-' : '';
  return `${sign}₹${abs}`;
}

/**
 * Screen 2 - Wallet Screen (Redesigned Modern Fintech Hub)
 * Preserves:
 * - Wallet Balance: -₹38922 in prominent red + "Pay Dues" button (Read-Only)
 * - Security Deposit note: "Security Deposit ₹30000 need to be maintained"
 * - "Already Paid" ₹5000 + "Pay , ₹25000" button (Read-Only)
 * - "Transaction History" navigation link -> Screen 2.1
 */
export default function WalletScreen() {
  const router = useRouter();
  const vendor = useAppStore(state => state.vendor);
  const transactions = useAppStore(state => state.transactions);

  const [readOnlyNotice, setReadOnlyNotice] = useState<string | null>(null);

  const depositShortfall = Math.max(
    0,
    vendor.security_deposit_required - vendor.security_deposit_paid
  );
  const depositProgressPct = Math.min(
    100,
    Math.round(
      (vendor.security_deposit_paid / vendor.security_deposit_required) * 100
    )
  );

  const handleReadOnlyAction = (label: string) => {
    setReadOnlyNotice(
      `${label} is currently in read-only mode. Wallet payment gateway will be connected in the next phase.`
    );
    setTimeout(() => setReadOnlyNotice(null), 4000);
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Wallet"
        subtitle="Partner Settlement & Security Deposit Ledger"
        showBack
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Read-Only Informational Toast */}
        {readOnlyNotice && (
          <View style={styles.noticeBanner}>
            <Ionicons
              name="information-circle"
              size={18}
              color={Colors.brandBlue}
            />
            <Text style={styles.noticeBannerText}>{readOnlyNotice}</Text>
          </View>
        )}

        {/* Section 1: Fintech Wallet Balance Card */}
        <View style={styles.balanceHeroCard}>
          <View style={styles.balanceTopRow}>
            <View>
              <Text style={styles.balanceLabel}>Wallet Balance</Text>
              <Text
                style={[
                  styles.balanceAmount,
                  vendor.wallet_balance < 0 && styles.negativeBalanceText,
                ]}
              >
                {formatCurrency(vendor.wallet_balance)}
              </Text>
            </View>

            <View style={styles.overdueChip}>
              <MaterialCommunityIcons
                name="alert-decagram"
                size={14}
                color="#FCA5A5"
              />
              <Text style={styles.overdueChipText}>Dues Pending</Text>
            </View>
          </View>

          <Text style={styles.balanceHelperText}>
            Outstanding penalties and payout adjustments are reflected in your
            running partner ledger.
          </Text>

          <View style={styles.balanceFooterRow}>
            <TouchableOpacity
              style={styles.payDuesButton}
              onPress={() => handleReadOnlyAction('Pay Dues')}
              activeOpacity={0.85}
            >
              <Ionicons name="card-outline" size={16} color={Colors.white} />
              <Text style={styles.payDuesButtonText}>Pay Dues</Text>
              <View style={styles.readOnlyTag}>
                <Text style={styles.readOnlyTagText}>Read-Only</Text>
              </View>
            </TouchableOpacity>
          </View>
        </View>

        {/* Section 2: Security Deposit Progress Card */}
        <View style={styles.depositCard}>
          <View style={styles.depositHeaderRow}>
            <View style={styles.depositIconBox}>
              <MaterialCommunityIcons
                name="shield-lock-outline"
                size={22}
                color={Colors.brandBlue}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.depositCardTitle}>Security Deposit</Text>
              <Text style={styles.depositNoteText}>
                Security Deposit ₹{vendor.security_deposit_required} need to be
                maintained
              </Text>
            </View>
          </View>

          {/* Progress Bar */}
          <View style={styles.progressContainer}>
            <View style={styles.progressLabelsRow}>
              <Text style={styles.alreadyPaidLabel}>
                Already Paid:{' '}
                <Text style={styles.alreadyPaidValue}>
                  ₹{vendor.security_deposit_paid}
                </Text>
              </Text>
              <Text style={styles.targetLabel}>
                Target: ₹{vendor.security_deposit_required} ({depositProgressPct}
                %)
              </Text>
            </View>
            <View style={styles.progressBarTrack}>
              <View
                style={[
                  styles.progressBarFill,
                  { width: `${depositProgressPct}%` },
                ]}
              />
            </View>
          </View>

          <View style={styles.depositActionRow}>
            <View>
              <Text style={styles.shortfallCaption}>Remaining Balance</Text>
              <Text style={styles.shortfallValue}>₹{depositShortfall}</Text>
            </View>

            <TouchableOpacity
              style={styles.payDepositButton}
              onPress={() =>
                handleReadOnlyAction(`Pay , ₹${depositShortfall}`)
              }
              activeOpacity={0.85}
            >
              <Text style={styles.payDepositButtonText}>
                Pay , ₹{depositShortfall}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Section 3: Transaction History Navigation Tile & Preview */}
        <TouchableOpacity
          style={styles.historyLinkCard}
          onPress={() => router.push('/wallet/transactions')}
          activeOpacity={0.85}
        >
          <View style={styles.historyLinkLeft}>
            <View style={styles.historyIconBox}>
              <MaterialCommunityIcons
                name="swap-vertical-bold"
                size={22}
                color={Colors.indigoAccent}
              />
            </View>
            <View>
              <Text style={styles.historyLinkTitle}>Transaction History</Text>
              <Text style={styles.historyLinkSubtitle}>
                View {transactions.length} penalty & order payout ledger entries
              </Text>
            </View>
          </View>

          <View style={styles.historyArrowCircle}>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={Colors.brandBlue}
            />
          </View>
        </TouchableOpacity>

        {/* Recent 3 Ledger Entries Preview */}
        <View style={styles.recentPreviewHeader}>
          <Text style={styles.recentPreviewTitle}>RECENT LEDGER ACTIVITY</Text>
          <TouchableOpacity onPress={() => router.push('/wallet/transactions')}>
            <Text style={styles.viewAllText}>See Full Ledger →</Text>
          </TouchableOpacity>
        </View>

        {transactions.slice(0, 3).map(txn => (
          <TouchableOpacity
            key={txn.txn_id}
            style={styles.previewRowCard}
            onPress={() => router.push('/wallet/transactions')}
            activeOpacity={0.8}
          >
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.previewTxnTitle} numberOfLines={1}>
                {txn.title}
              </Text>
              <Text style={styles.previewTxnMeta}>
                {txn.created_at} • Closing balance: -₹
                {Math.abs(txn.closing_balance)}
              </Text>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={styles.previewTxnAmount}>
                {txn.amount < 0 ? `- ₹${Math.abs(txn.amount)}` : `+ ₹${txn.amount}`}
              </Text>
              <Text
                style={[
                  styles.previewTxnStatus,
                  txn.type === 'Credited' && { color: Colors.emerald },
                ]}
              >
                {txn.type}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: 18,
    paddingBottom: 34,
  },
  noticeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.brandBlueLight,
    borderWidth: 1,
    borderColor: Colors.brandBlueSoft,
    padding: 12,
    borderRadius: 14,
    marginBottom: 14,
  },
  noticeBannerText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.brandBlueDark,
    flex: 1,
    lineHeight: 17,
  },
  balanceHeroCard: {
    backgroundColor: Colors.navyDeep,
    borderRadius: 24,
    padding: 22,
    marginBottom: 16,
    ...Shadows.elevated,
  },
  balanceTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  balanceLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: '#94A3B8',
    letterSpacing: 0.3,
  },
  balanceAmount: {
    fontSize: 34,
    fontWeight: '900',
    color: Colors.white,
    marginTop: 6,
    letterSpacing: -0.6,
  },
  negativeBalanceText: {
    color: '#F87171',
  },
  overdueChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(244, 63, 94, 0.18)',
    borderWidth: 1,
    borderColor: 'rgba(244, 63, 94, 0.4)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  overdueChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FCA5A5',
  },
  balanceHelperText: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 10,
    lineHeight: 18,
  },
  balanceFooterRow: {
    marginTop: 18,
    flexDirection: 'row',
  },
  payDuesButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.brandBlue,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 999,
  },
  payDuesButtonText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
  readOnlyTag: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  readOnlyTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.white,
  },
  depositCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    marginBottom: 16,
    ...Shadows.card,
  },
  depositHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  depositIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Colors.brandBlueLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  depositCardTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  depositNoteText: {
    fontSize: 12,
    fontWeight: '500',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  progressContainer: {
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
  },
  progressLabelsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  alreadyPaidLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  alreadyPaidValue: {
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  targetLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  progressBarTrack: {
    height: 9,
    borderRadius: 999,
    backgroundColor: Colors.surfaceMuted,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: Colors.brandBlue,
    borderRadius: 999,
  },
  depositActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  shortfallCaption: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  shortfallValue: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
    marginTop: 2,
  },
  payDepositButton: {
    backgroundColor: Colors.brandBlue,
    paddingVertical: 11,
    paddingHorizontal: 20,
    borderRadius: 999,
  },
  payDepositButtonText: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: '800',
  },
  historyLinkCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    ...Shadows.card,
  },
  historyLinkLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  historyIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyLinkTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.brandBlue,
  },
  historyLinkSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  historyArrowCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.brandBlueLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  recentPreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  recentPreviewTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.7,
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.brandBlue,
  },
  previewRowCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  previewTxnTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  previewTxnMeta: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 4,
  },
  previewTxnAmount: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  previewTxnStatus: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.rose,
    marginTop: 2,
  },
});
