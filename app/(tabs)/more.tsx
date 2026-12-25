import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Linking,
  Image,
  Platform,
  StatusBar as RNStatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppStore } from '../../src/store/authStore';
import { Colors } from '../../src/theme/colors';
import { AppImages } from '../../src/constants/images';

/**
 * More / Partner Hub Screen
 * Blinkit Partner App style matching Stitch `more_partner_hub/code.html`
 */
export default function MoreScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? RNStatusBar.currentHeight || 32 : 44
  );

  const vendor = useAppStore(state => state.vendor);
  const orders = useAppStore(state => state.orders);
  const logout = useAppStore(state => state.logout);

  const [showPerformanceCard, setShowPerformanceCard] = useState(true);

  const completedOrdersCount = orders.filter(
    o => o.order_status === 'COMPLETED' || o.status === 'Completed'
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
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Partner Profile Hero Card */}
        <View style={[styles.darkHero, { paddingTop: topInset + 16 }]}>
          <View style={styles.heroRow}>
            <Image
              source={AppImages.partnerFleet}
              style={styles.avatarPhoto}
              resizeMode="cover"
            />
            <View style={{ flex: 1, gap: 3 }}>
              <View style={styles.nameBadgeRow}>
                <Text style={styles.partnerName} numberOfLines={1}>
                  {vendor.name || 'Partner'}
                </Text>
                {vendor.active && (
                  <View style={styles.activePill}>
                    <View style={styles.activeDot} />
                    <Text style={styles.activePillText}>Active</Text>
                  </View>
                )}
              </View>
              <Text style={styles.partnerTradeName} numberOfLines={1}>
                {vendor.trade_name}
              </Text>
              <Text style={styles.partnerMobile}>+91 {vendor.mobile}</Text>
            </View>
          </View>
        </View>

        <View style={styles.mainContent}>
          {/* Grouped Menu Card */}
          <View style={styles.menuCard}>
            {/* 1. My Details */}
            <TouchableOpacity
              style={[styles.menuRow, styles.menuRowBorder]}
              onPress={() => router.push('/more/my-details')}
              activeOpacity={0.8}
            >
              <View style={styles.menuLeft}>
                <View style={styles.iconBoxSubtle}>
                  <Ionicons
                    name="id-card-outline"
                    size={20}
                    color={Colors.onSurface}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.menuTitle}>My Details</Text>
                  <Text style={styles.menuSub}>
                    Read-only KYC & business profile
                  </Text>
                </View>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={Colors.onSurfaceMuted}
              />
            </TouchableOpacity>

            {/* 2. Completed Orders */}
            <TouchableOpacity
              style={[styles.menuRow, styles.menuRowBorder]}
              onPress={() => router.push('/more/completed-orders')}
              activeOpacity={0.8}
            >
              <View style={styles.menuLeft}>
                <View style={styles.iconBoxSubtle}>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={20}
                    color={Colors.onSurface}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.menuTitle}>Completed Orders</Text>
                  <Text style={styles.menuSub}>
                    {completedOrdersCount} fulfilled dispatches & payouts
                  </Text>
                </View>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={Colors.onSurfaceMuted}
              />
            </TouchableOpacity>

            {/* 3. Performance */}
            <TouchableOpacity
              style={[styles.menuRow, styles.menuRowBorder]}
              onPress={() => setShowPerformanceCard(prev => !prev)}
              activeOpacity={0.8}
            >
              <View style={styles.menuLeft}>
                <View style={styles.iconBoxYellow}>
                  <MaterialCommunityIcons
                    name="chart-line"
                    size={20}
                    color={Colors.onPrimarySoft}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.menuTitle}>Performance</Text>
                  <Text style={styles.menuSub}>
                    On-time arrival, rating & vendor tier
                  </Text>
                </View>
              </View>
              <Ionicons
                name={showPerformanceCard ? 'chevron-up' : 'chevron-down'}
                size={18}
                color={Colors.onSurfaceMuted}
              />
            </TouchableOpacity>

            {showPerformanceCard && (
              <View style={styles.perfDrawer}>
                <View style={styles.perfBox}>
                  <Text style={[styles.perfVal, { color: Colors.success }]}>
                    96.4%
                  </Text>
                  <Text style={styles.perfLbl}>On-Time</Text>
                </View>
                <View style={styles.perfBox}>
                  <Text style={styles.perfVal}>4.8 ★</Text>
                  <Text style={styles.perfLbl}>Rating</Text>
                </View>
                <View style={styles.perfBox}>
                  <Text style={styles.perfVal} numberOfLines={1}>
                    {(vendor.tier || 'Bronze').replace(' Vendor', '')}
                  </Text>
                  <Text style={styles.perfLbl}>Tier</Text>
                </View>
              </View>
            )}

            {/* 4. Logout */}
            <TouchableOpacity
              style={styles.menuRow}
              onPress={handleLogout}
              activeOpacity={0.8}
            >
              <View style={styles.menuLeft}>
                <View style={styles.iconBoxDanger}>
                  <Ionicons
                    name="log-out-outline"
                    size={20}
                    color={Colors.onDangerContainer}
                  />
                </View>
                <Text style={[styles.menuTitle, { color: Colors.danger }]}>
                  Logout
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={Colors.danger}
              />
            </TouchableOpacity>
          </View>

          {/* Contact Us Support Card */}
          <View style={styles.contactCard}>
            <View style={styles.contactHeaderRow}>
              <Text style={styles.contactTitle}>Contact Us</Text>
              <View style={styles.deskPill}>
                <Text style={styles.deskPillText}>24x7 Partner Desk</Text>
              </View>
            </View>
            <Text style={styles.contactSub}>
              Need urgent help with an active loading bay, customer escalation,
              or payout settlement?
            </Text>
            <TouchableOpacity
              style={styles.callUsBtn}
              onPress={handleCallSupport}
              activeOpacity={0.85}
            >
              <Ionicons name="call" size={16} color={Colors.onPrimary} />
              <Text style={styles.callUsBtnText}>Call Us</Text>
            </TouchableOpacity>
          </View>

          {/* Footer Version */}
          <Text style={styles.footerVersion}>
            PackerSolutions Partner · App Version 2.43.0
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  scrollContent: {
    paddingBottom: 32,
  },
  darkHero: {
    backgroundColor: Colors.darkSurface,
    paddingHorizontal: 16,
    paddingBottom: 22,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  avatarPhoto: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 2,
    borderColor: Colors.primary,
    backgroundColor: Colors.darkSurfaceElevated,
  },
  nameBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  partnerName: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.onDarkSurface,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.successContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  activeDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.success,
  },
  activePillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.onSuccessContainer,
  },
  partnerTradeName: {
    fontSize: 14,
    fontWeight: '500',
    color: Colors.primary,
  },
  partnerMobile: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.onDarkSurfaceMuted,
    fontVariant: ['tabular-nums'],
  },
  mainContent: {
    padding: 16,
    gap: 16,
  },
  menuCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.outline,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    gap: 12,
  },
  menuRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: Colors.outline,
  },
  menuLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconBoxSubtle: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxYellow: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxDanger: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: Colors.dangerContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.onSurface,
  },
  menuSub: {
    fontSize: 12,
    color: Colors.onSurfaceMuted,
    marginTop: 2,
  },
  perfDrawer: {
    flexDirection: 'row',
    gap: 8,
    padding: 14,
    backgroundColor: Colors.canvas,
    borderBottomWidth: 1,
    borderBottomColor: Colors.outline,
  },
  perfBox: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.outline,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
  },
  perfVal: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  perfLbl: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.onSurfaceMuted,
    marginTop: 2,
  },
  contactCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.outline,
    padding: 16,
    gap: 12,
  },
  contactHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  contactTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.onSurface,
  },
  deskPill: {
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  deskPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.onSurfaceMuted,
  },
  contactSub: {
    fontSize: 12,
    color: Colors.onSurfaceMuted,
    lineHeight: 18,
  },
  callUsBtn: {
    backgroundColor: Colors.primary,
    borderRadius: 999,
    paddingVertical: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  callUsBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.onPrimary,
  },
  footerVersion: {
    textAlign: 'center',
    fontSize: 12,
    color: Colors.onSurfaceMuted,
    marginTop: 4,
  },
});
