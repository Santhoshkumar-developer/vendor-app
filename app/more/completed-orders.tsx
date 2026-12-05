import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { AppHeader } from '../../src/components/AppHeader';
import { useAppStore } from '../../src/store/authStore';
import { Colors, Shadows } from '../../src/theme/colors';
import { AppImages } from '../../src/constants/images';

/**
 * Screen 3.2 - Completed Orders Screen (Sub-screen of More)
 * Preserves:
 * - Header: Back arrow + "Completed Orders"
 * - Scrollable list of all completed shifting jobs:
 *   Left: Date & Time (e.g. "Wed, 10 Jun 2026 10:00 am"), Package ("2 BHK Small", "2 BHK Medium", "3 BHK Small", "Micro Shifting", "1 BHK Small"),
 *         Distance & Badges ("Default • 16 km", "Default • 145 km • Long Distance" in orange)
 *   Right: Vendor Payout (₹10940, ₹15050, ₹9851, ₹15531, ₹5450, etc.), "Completed" in green, blue chevron (>) -> Screen 3.2.1
 */
export default function CompletedOrdersScreen() {
  const router = useRouter();
  const orders = useAppStore(state => state.orders);

  const completedOrders = orders.filter(o => o.status === 'Completed');
  const totalPayout = completedOrders.reduce(
    (sum, item) => sum + item.vendor_payout,
    0
  );

  return (
    <View style={styles.screen}>
      <AppHeader
        title="Completed Orders"
        subtitle={`${completedOrders.length} Fulfilled Shifts • Google Sheet Synced`}
        showBack
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Top Summary KPI Banner */}
        <View style={styles.summaryBanner}>
          <View>
            <Text style={styles.summaryLabel}>TOTAL COMPLETED JOBS</Text>
            <Text style={styles.summaryCount}>
              {completedOrders.length} Shifts
            </Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={{ alignItems: 'flex-end' }}>
            <Text style={styles.summaryLabel}>CUMULATIVE PAYOUT</Text>
            <Text style={styles.summaryPayout}>
              ₹{totalPayout.toLocaleString('en-IN')}
            </Text>
          </View>
        </View>

        {/* Completed Orders Feed */}
        {completedOrders.map(order => {
          const isTransport = order.order_type === 'Transport';
          return (
          <TouchableOpacity
            key={order.booking_id}
            style={styles.orderCard}
            onPress={() => router.push(`/orders/${order.booking_id}`)}
            activeOpacity={0.82}
          >
            <Image
              source={
                isTransport
                  ? AppImages.serviceTransport
                  : AppImages.servicePackers
              }
              style={styles.cardThumb}
              resizeMode="cover"
            />
            {/* Left Logistics Column */}
            <View style={styles.leftColumn}>
              <View style={styles.dateRow}>
                <Ionicons
                  name="calendar-outline"
                  size={14}
                  color={Colors.brandBlue}
                />
                <Text style={styles.dateTimeText}>{order.trip_datetime}</Text>
              </View>

              <View style={styles.packageRow}>
                <View style={styles.packageBadge}>
                  <MaterialCommunityIcons
                    name="home-city-outline"
                    size={15}
                    color={Colors.navyDeep}
                  />
                  <Text style={styles.packageNameText}>
                    {order.package_name}
                  </Text>
                </View>

                {order.has_modification && (
                  <View style={styles.modifiedDotPill}>
                    <Text style={styles.modifiedDotText}>Modified</Text>
                  </View>
                )}
              </View>

              <View style={styles.distanceMetaRow}>
                <Text style={styles.categoryDistanceText}>
                  {order.service_category} • {order.distance_km} km
                </Text>
                {order.is_long_distance && (
                  <View style={styles.longDistancePill}>
                    <Text style={styles.longDistanceText}>• Long Distance</Text>
                  </View>
                )}
              </View>

              <Text style={styles.bookingIdSubText} numberOfLines={1}>
                ID: {order.booking_id} • Drop:{' '}
                {order.drop_address.split(',')[0]}
              </Text>
            </View>

            {/* Right Financials & Action Column */}
            <View style={styles.rightColumn}>
              <Text style={styles.payoutText}>₹{order.vendor_payout}</Text>

              <View style={styles.completedBadge}>
                <View style={styles.completedDot} />
                <Text style={styles.completedStatusText}>Completed</Text>
              </View>

              <View style={styles.chevronCircle}>
                <Ionicons
                  name="chevron-forward"
                  size={17}
                  color={Colors.brandBlue}
                />
              </View>
            </View>
          </TouchableOpacity>
          );
        })}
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
  summaryBanner: {
    backgroundColor: Colors.navyDeep,
    borderRadius: 20,
    paddingVertical: 16,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
    ...Shadows.card,
  },
  summaryLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: '#94A3B8',
    letterSpacing: 0.7,
  },
  summaryCount: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.white,
    marginTop: 4,
  },
  summaryDivider: {
    width: 1,
    height: 36,
    backgroundColor: 'rgba(148, 163, 184, 0.25)',
  },
  summaryPayout: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.electricLime,
    marginTop: 4,
  },
  cardThumb: {
    width: 52,
    height: 60,
    borderRadius: 12,
    marginRight: 12,
    backgroundColor: Colors.surfaceMuted,
  },
  orderCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    ...Shadows.card,
  },
  leftColumn: {
    flex: 1,
    paddingRight: 12,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  dateTimeText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  packageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  packageBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  packageNameText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  modifiedDotPill: {
    backgroundColor: Colors.amberLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.amberBorder,
  },
  modifiedDotText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.amberDark,
  },
  distanceMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  categoryDistanceText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  longDistancePill: {
    backgroundColor: Colors.orangeTagBg,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  longDistanceText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.orangeTag,
  },
  bookingIdSubText: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 6,
  },
  rightColumn: {
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 6,
  },
  payoutText: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.emeraldLight,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  completedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.emerald,
  },
  completedStatusText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.emeraldDark,
  },
  chevronCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.brandBlueLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
});
