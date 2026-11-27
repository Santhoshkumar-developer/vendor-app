import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Linking,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { AppHeader } from '../../src/components/AppHeader';
import { useAppStore } from '../../src/store/authStore';
import { Colors, Shadows } from '../../src/theme/colors';

/**
 * Screen 3 - More Screen (Redesigned Partner Hub)
 * Preserves:
 * 1. "My Details" -> Screen 3.1
 * 2. "Completed Orders" -> Screen 3.2
 * 3. "Performance"
 * 4. "Logout" -> Clears 24h session & routes to 0.2 Login
 * 5. Customer Support Card: "Contact Us" ("For any queries or help") + "Call Us" button
 * 6. Footer: "Version 2.43.0"
 */
export default function MoreScreen() {
  const router = useRouter();
  const vendor = useAppStore(state => state.vendor);
  const orders = useAppStore(state => state.orders);
  const logout = useAppStore(state => state.logout);

  const [showPerformanceCard, setShowPerformanceCard] = useState(false);

  const completedOrdersCount = orders.filter(
    o => o.status === 'Completed'
  ).length;

  const handleLogout = async () => {
    await logout();
    router.replace('/login');
  };

  const handleCallSupport = () => {
    Linking.openURL(`tel:${vendor.support_phone || '+918000123456'}`);
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title="More"
        subtitle="Partner Account, Fulfillment History & Helpdesk"
        showBack
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Partner Identity Banner Card */}
        <View style={styles.partnerHeroCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarInitials}>
              {vendor.name
                .split(' ')
                .map(part => part[0])
                .join('')
                .slice(0, 2)
                .toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <View style={styles.nameBadgeRow}>
              <Text style={styles.partnerName}>{vendor.name}</Text>
              {vendor.active && (
                <View style={styles.verifiedPill}>
                  <Ionicons
                    name="checkmark-circle"
                    size={12}
                    color={Colors.emerald}
                  />
                  <Text style={styles.verifiedPillText}>Active</Text>
                </View>
              )}
            </View>
            <Text style={styles.partnerTradeName}>{vendor.trade_name}</Text>
            <Text style={styles.partnerMobile}>+91 {vendor.mobile}</Text>
          </View>
        </View>

        {/* Menu Tiles */}
        <View style={styles.menuGroup}>
          {/* 1. My Details */}
          <TouchableOpacity
            style={styles.menuTile}
            onPress={() => router.push('/more/my-details')}
            activeOpacity={0.8}
          >
            <View style={styles.menuTileLeft}>
              <View
                style={[
                  styles.menuIconBox,
                  { backgroundColor: Colors.brandBlueLight },
                ]}
              >
                <Ionicons
                  name="id-card-outline"
                  size={21}
                  color={Colors.brandBlue}
                />
              </View>
              <View>
                <Text style={styles.menuTileTitle}>My Details</Text>
                <Text style={styles.menuTileSub}>
                  KYC profile, trade name & verification status
                </Text>
              </View>
            </View>
            <Ionicons
              name="chevron-forward"
              size={19}
              color={Colors.textSecondary}
            />
          </TouchableOpacity>

          {/* 2. Completed Orders */}
          <TouchableOpacity
            style={styles.menuTile}
            onPress={() => router.push('/more/completed-orders')}
            activeOpacity={0.8}
          >
            <View style={styles.menuTileLeft}>
              <View
                style={[
                  styles.menuIconBox,
                  { backgroundColor: Colors.emeraldLight },
                ]}
              >
                <MaterialCommunityIcons
                  name="clipboard-check-multiple-outline"
                  size={21}
                  color={Colors.emeraldDark}
                />
              </View>
              <View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Text style={styles.menuTileTitle}>Completed Orders</Text>
                  <View style={styles.countChip}>
                    <Text style={styles.countChipText}>
                      {completedOrdersCount}
                    </Text>
                  </View>
                </View>
                <Text style={styles.menuTileSub}>
                  Full shifting history, payouts & modifications
                </Text>
              </View>
            </View>
            <Ionicons
              name="chevron-forward"
              size={19}
              color={Colors.textSecondary}
            />
          </TouchableOpacity>

          {/* 3. Performance */}
          <TouchableOpacity
            style={styles.menuTile}
            onPress={() => setShowPerformanceCard(prev => !prev)}
            activeOpacity={0.8}
          >
            <View style={styles.menuTileLeft}>
              <View
                style={[
                  styles.menuIconBox,
                  { backgroundColor: Colors.amberLight },
                ]}
              >
                <Ionicons
                  name="stats-chart"
                  size={20}
                  color={Colors.amberDark}
                />
              </View>
              <View>
                <Text style={styles.menuTileTitle}>Performance</Text>
                <Text style={styles.menuTileSub}>
                   SLA compliance, tier rating & customer score
                </Text>
              </View>
            </View>
            <Ionicons
              name={showPerformanceCard ? 'chevron-up' : 'chevron-forward'}
              size={19}
              color={Colors.textSecondary}
            />
          </TouchableOpacity>

          {showPerformanceCard && (
            <View style={styles.performanceDrawer}>
              <View style={styles.perfMetricBox}>
                <Text style={styles.perfMetricVal}>96.4%</Text>
                <Text style={styles.perfMetricLbl}>On-Time Arrival</Text>
              </View>
              <View style={styles.perfMetricBox}>
                <Text style={styles.perfMetricVal}>4.8 ★</Text>
                <Text style={styles.perfMetricLbl}>Customer Rating</Text>
              </View>
              <View style={styles.perfMetricBox}>
                <Text style={styles.perfMetricVal}>{vendor.tier}</Text>
                <Text style={styles.perfMetricLbl}>Current Tier</Text>
              </View>
            </View>
          )}

          {/* 4. Logout */}
          <TouchableOpacity
            style={[styles.menuTile, { marginBottom: 0 }]}
            onPress={handleLogout}
            activeOpacity={0.8}
          >
            <View style={styles.menuTileLeft}>
              <View
                style={[
                  styles.menuIconBox,
                  { backgroundColor: Colors.roseLight },
                ]}
              >
                <Ionicons
                  name="log-out-outline"
                  size={21}
                  color={Colors.roseDark}
                />
              </View>
              <View>
                <Text style={[styles.menuTileTitle, { color: Colors.roseDark }]}>
                  Logout
                </Text>
                <Text style={styles.menuTileSub}>
                  End current 24-hour partner session
                </Text>
              </View>
            </View>
            <Ionicons
              name="chevron-forward"
              size={19}
              color={Colors.roseDark}
            />
          </TouchableOpacity>
        </View>

        {/* Customer Support Card: Contact Us + Call Us */}
        <View style={styles.contactCard}>
          <View style={styles.contactLeft}>
            <View style={styles.supportHeadsetCircle}>
              <MaterialCommunityIcons
                name="headset"
                size={24}
                color={Colors.brandBlue}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.contactTitle}>Contact Us</Text>
              <Text style={styles.contactSubtitle}>
                For any queries or help
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.callUsButton}
            onPress={handleCallSupport}
            activeOpacity={0.85}
          >
            <Ionicons name="call" size={15} color={Colors.white} />
            <Text style={styles.callUsButtonText}>Call Us</Text>
          </TouchableOpacity>
        </View>

        {/* Footer Version */}
        <View style={styles.footerContainer}>
          <Text style={styles.versionText}>Version 2.43.0</Text>
          <Text style={styles.versionSubText}>
            PackerSolutions Vendor Order Management
          </Text>
        </View>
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
    paddingBottom: 36,
  },
  partnerHeroCard: {
    backgroundColor: Colors.navyDeep,
    borderRadius: 22,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 18,
    ...Shadows.elevated,
  },
  avatarCircle: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: Colors.brandBlue,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  avatarInitials: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.white,
  },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  partnerName: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.white,
  },
  verifiedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(16, 185, 129, 0.16)',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  verifiedPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6EE7B7',
  },
  partnerTradeName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#CBD5E1',
    marginTop: 2,
  },
  partnerMobile: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 2,
  },
  menuGroup: {
    gap: 12,
    marginBottom: 20,
  },
  menuTile: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Shadows.card,
  },
  menuTileLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    flex: 1,
  },
  menuIconBox: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTileTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  menuTileSub: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  countChip: {
    backgroundColor: Colors.emeraldLight,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  countChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.emeraldDark,
  },
  performanceDrawer: {
    flexDirection: 'row',
    backgroundColor: Colors.surfaceMuted,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    justifyContent: 'space-around',
  },
  perfMetricBox: {
    alignItems: 'center',
  },
  perfMetricVal: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  perfMetricLbl: {
    fontSize: 11,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  contactCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 18,
    borderWidth: 1.5,
    borderColor: Colors.brandBlueSoft,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Shadows.card,
  },
  contactLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  supportHeadsetCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Colors.brandBlueLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  contactSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  callUsButton: {
    backgroundColor: Colors.brandBlue,
    paddingVertical: 12,
    paddingHorizontal: 18,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  callUsButtonText: {
    color: Colors.white,
    fontSize: 14,
    fontWeight: '800',
  },
  footerContainer: {
    marginTop: 28,
    alignItems: 'center',
  },
  versionText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  versionSubText: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
});
