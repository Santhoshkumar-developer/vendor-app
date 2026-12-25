import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  RefreshControl,
  Platform,
  StatusBar as RNStatusBar,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppStore } from '../../src/store/authStore';
import { Colors } from '../../src/theme/colors';
import { AppImages } from '../../src/constants/images';
import { Order } from '../../src/types/models';

function isOfferExpired(order: Order): boolean {
  if (!order.expires_at) return false;
  const exp = new Date(order.expires_at).getTime();
  return !Number.isNaN(exp) && exp <= Date.now();
}

function isAvailableOrder(order: Order): boolean {
  if (isOfferExpired(order)) return false;
  const st = order.assignment_status;
  if (st === 'REJECTED_BY_PARTNER' || st === 'REJECTED_BY_ADMIN') {
    return Boolean(order.reoffered);
  }
  return st === 'OFFERED' || (!st && order.status === 'Available');
}

function isRequestedOrder(order: Order): boolean {
  const st = order.assignment_status;
  return st === 'ACCEPTED' || (!st && order.status === 'Unassigned');
}

function isUpcomingOrder(order: Order): boolean {
  const st = order.assignment_status;
  const isCompleted =
    order.order_status === 'COMPLETED' || order.status === 'Completed';
  if (isCompleted) return false;
  return st === 'APPROVED_BY_ADMIN' || (!st && order.status === 'Upcoming');
}

function isCompletedOrder(order: Order): boolean {
  return order.order_status === 'COMPLETED' || order.status === 'Completed';
}

function extractArea(fullAddress: string, explicitArea?: string): string {
  if (explicitArea && explicitArea.trim()) return explicitArea.trim();
  if (!fullAddress) return 'Area TBD';
  const parts = fullAddress
    .split(',')
    .map(p => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) return parts.slice(-2).join(', ');
  return parts[0] || 'Area TBD';
}

/**
 * Home Dashboard Screen
 * Blinkit Partner App style matching Stitch `home_dashboard/code.html`
 */
export default function HomeDashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? RNStatusBar.currentHeight || 32 : 44
  );

  const vendor = useAppStore(state => state.vendor);
  const orders = useAppStore(state => state.orders);
  const isSyncing = useAppStore(state => state.isSyncing);
  const syncWithGoogleSheet = useAppStore(state => state.syncWithGoogleSheet);
  const adminNotification = useAppStore(state => state.adminNotification);
  const dismissAdminNotification = useAppStore(
    state => state.dismissAdminNotification
  );

  const availableOrders = orders.filter(isAvailableOrder);
  const requestedOrders = orders.filter(isRequestedOrder);
  const upcomingOrders = orders.filter(isUpcomingOrder);
  const completedOrders = orders.filter(isCompletedOrder);

  const priorityOrders = [...availableOrders, ...upcomingOrders].slice(0, 5);
  const hasAlertDot = Boolean(adminNotification) || availableOrders.length > 0;

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isSyncing}
            onRefresh={syncWithGoogleSheet}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Top Dark Charcoal Header */}
        <View style={[styles.darkHeader, { paddingTop: topInset + 16 }]}>
          <View style={styles.headerRow}>
            <View style={styles.headerLeft}>
              <View style={styles.badgeRow}>
                <View style={styles.tierPill}>
                  <Text style={styles.tierPillText}>
                    {vendor.tier || 'Bronze Vendor'}
                  </Text>
                </View>
                <View style={styles.activePill}>
                  <View style={styles.activeDot} />
                  <Text style={styles.activePillText}>
                    {vendor.active ? 'Active' : 'Inactive'}
                  </Text>
                </View>
              </View>

              <Text style={styles.tradeName} numberOfLines={1}>
                {vendor.trade_name || vendor.name || 'PackerSolutions Partner'}
              </Text>
              <Text style={styles.fleetMeta} numberOfLines={1}>
                Partner Portal · Fleet ID #{vendor.vendor_id || 'PS-VND'}
              </Text>
            </View>

            <TouchableOpacity
              style={styles.bellButton}
              onPress={() =>
                router.push({
                  pathname: '/(tabs)/orders',
                  params: {
                    tab: availableOrders.length > 0 ? 'Available' : 'Upcoming',
                  },
                })
              }
              activeOpacity={0.85}
              accessibilityLabel="Notifications"
            >
              <Ionicons
                name="notifications-outline"
                size={21}
                color={Colors.onDarkSurface}
              />
              {hasAlertDot && <View style={styles.bellDot} />}
            </TouchableOpacity>
          </View>
        </View>

        {/* Main Content */}
        <View style={styles.mainContent}>
          {/* Admin Notification Banner */}
          {adminNotification && (
            <View
              style={[
                styles.alertBanner,
                adminNotification.type === 'approved'
                  ? styles.alertSuccess
                  : styles.alertWarning,
              ]}
            >
              <Ionicons
                name={
                  adminNotification.type === 'approved'
                    ? 'checkmark-circle'
                    : 'alert-circle'
                }
                size={18}
                color={
                  adminNotification.type === 'approved'
                    ? Colors.success
                    : Colors.danger
                }
              />
              <Text style={styles.alertText}>{adminNotification.message}</Text>
              <TouchableOpacity onPress={dismissAdminNotification}>
                <Ionicons
                  name="close"
                  size={16}
                  color={Colors.onSurfaceMuted}
                />
              </TouchableOpacity>
            </View>
          )}

          {/* 2x2 Dispatch KPI Bento Grid */}
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Dispatch Overview</Text>
            <TouchableOpacity
              onPress={syncWithGoogleSheet}
              activeOpacity={0.75}
            >
              <Text style={styles.updatedLabel}>
                {isSyncing ? 'Syncing...' : 'Sync Sheet ↻'}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.kpiGrid}>
            {/* Available Offers (Highlighted in Blinkit Yellow) */}
            <TouchableOpacity
              style={[styles.kpiCard, styles.kpiCardPrimary]}
              onPress={() =>
                router.push({
                  pathname: '/(tabs)/orders',
                  params: { tab: 'Available' },
                })
              }
              activeOpacity={0.85}
            >
              <View style={styles.kpiTopRow}>
                <Ionicons name="flash" size={20} color={Colors.onPrimary} />
                <Ionicons
                  name="arrow-forward"
                  size={17}
                  color={Colors.onPrimary}
                />
              </View>
              <View>
                <Text style={styles.kpiNumberPrimary}>
                  {String(availableOrders.length).padStart(2, '0')}
                </Text>
                <Text style={styles.kpiLabelPrimary}>Available Offers</Text>
              </View>
            </TouchableOpacity>

            {/* Requested */}
            <TouchableOpacity
              style={styles.kpiCard}
              onPress={() =>
                router.push({
                  pathname: '/(tabs)/orders',
                  params: { tab: 'Requested' },
                })
              }
              activeOpacity={0.85}
            >
              <View style={styles.kpiTopRow}>
                <MaterialCommunityIcons
                  name="timer-sand"
                  size={20}
                  color={Colors.warning}
                />
                <View style={styles.pendingPill}>
                  <Text style={styles.pendingPillText}>Pending</Text>
                </View>
              </View>
              <View>
                <Text style={styles.kpiNumber}>
                  {String(requestedOrders.length).padStart(2, '0')}
                </Text>
                <Text style={styles.kpiLabel}>Requested</Text>
              </View>
            </TouchableOpacity>

            {/* Upcoming Jobs */}
            <TouchableOpacity
              style={styles.kpiCard}
              onPress={() =>
                router.push({
                  pathname: '/(tabs)/orders',
                  params: { tab: 'Upcoming' },
                })
              }
              activeOpacity={0.85}
            >
              <View style={styles.kpiTopRow}>
                <Ionicons
                  name="calendar-outline"
                  size={20}
                  color={Colors.success}
                />
                <View style={styles.approvedPill}>
                  <Text style={styles.approvedPillText}>Approved</Text>
                </View>
              </View>
              <View>
                <Text style={styles.kpiNumber}>
                  {String(upcomingOrders.length).padStart(2, '0')}
                </Text>
                <Text style={styles.kpiLabel}>Upcoming Jobs</Text>
              </View>
            </TouchableOpacity>

            {/* Completed Jobs */}
            <TouchableOpacity
              style={styles.kpiCard}
              onPress={() => router.push('/more/completed-orders')}
              activeOpacity={0.85}
            >
              <View style={styles.kpiTopRow}>
                <Ionicons
                  name="checkmark-circle-outline"
                  size={20}
                  color={Colors.onSurfaceMuted}
                />
                <Text style={styles.allTimeLabel}>All Time</Text>
              </View>
              <View>
                <Text style={styles.kpiNumber}>
                  {String(completedOrders.length).padStart(2, '0')}
                </Text>
                <Text style={styles.kpiLabel}>Completed Jobs</Text>
              </View>
            </TouchableOpacity>
          </View>

          {/* Priority Queue Feed */}
          <View style={[styles.sectionHeader, { marginTop: 4 }]}>
            <Text style={styles.sectionTitle}>Priority Queue</Text>
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/orders')}
              activeOpacity={0.75}
            >
              <Text style={styles.viewAllLink}>View All</Text>
            </TouchableOpacity>
          </View>

          {priorityOrders.length === 0 ? (
            <View style={styles.emptyCard}>
              <Image
                source={AppImages.emptyDispatch}
                style={styles.emptyImage}
                resizeMode="cover"
              />
              <Text style={styles.emptyTitle}>No priority orders right now</Text>
              <Text style={styles.emptySub}>
                New shifting and cargo dispatches will appear here automatically.
              </Text>
            </View>
          ) : (
            <View style={styles.queueList}>
              {priorityOrders.map(order => {
                const isTransport = order.order_type === 'Transport';
                const isAvail = isAvailableOrder(order);
                const pickupArea = extractArea(
                  order.pickup_address,
                  order.pickup_area
                );
                const dropArea = extractArea(
                  order.drop_address,
                  order.drop_area
                );
                const payout =
                  order.total_vendor_charges || order.vendor_payout || 0;

                return (
                  <TouchableOpacity
                    key={order.booking_id}
                    style={styles.priorityCard}
                    onPress={() => router.push(`/orders/${order.booking_id}`)}
                    activeOpacity={0.85}
                  >
                    <View style={styles.cardTopRow}>
                      <View style={styles.cardTagCluster}>
                        <View
                          style={[
                            styles.dayPill,
                            isAvail ? styles.dayPillYellow : styles.dayPillSubtle,
                          ]}
                        >
                          <Text
                            style={[
                              styles.dayPillText,
                              isAvail
                                ? styles.dayPillTextDark
                                : styles.dayPillTextSubtle,
                            ]}
                          >
                            {isAvail ? 'OFFER' : 'SCHEDULED'}
                          </Text>
                        </View>
                        <Text style={styles.monoBookingId}>
                          #{order.booking_id}
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.statusChip,
                          isAvail
                            ? styles.statusChipYellow
                            : styles.statusChipGreen,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusChipText,
                            isAvail
                              ? styles.statusChipTextYellow
                              : styles.statusChipTextGreen,
                          ]}
                        >
                          {isAvail ? 'New Offer' : 'Approved'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.cardBodyRow}>
                      <Image
                        source={
                          isTransport
                            ? AppImages.serviceTransport
                            : AppImages.servicePackers
                        }
                        style={styles.thumbImage}
                        resizeMode="cover"
                      />
                      <View style={styles.cardInfoCol}>
                        <Text style={styles.routeTitle} numberOfLines={1}>
                          {pickupArea} → {dropArea}
                        </Text>
                        <Text style={styles.serviceMeta} numberOfLines={1}>
                          {isTransport ? 'Transportation' : 'Packers & Movers'} ·{' '}
                          {order.vehicle_type || order.package_name} ·{' '}
                          {order.distance_km} km
                        </Text>
                        <View style={styles.cardFooterRow}>
                          <Text style={styles.dateMeta} numberOfLines={1}>
                            {order.trip_datetime || order.shifting_date || 'TBD'}
                          </Text>
                          <Text style={styles.payoutValue}>
                            ₹{Number(payout).toLocaleString('en-IN')}
                          </Text>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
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
    paddingBottom: 28,
  },
  darkHeader: {
    backgroundColor: Colors.darkSurface,
    paddingHorizontal: 16,
    paddingBottom: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerLeft: {
    flex: 1,
    gap: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  tierPill: {
    backgroundColor: Colors.darkSurfaceElevated,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  tierPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.primary,
  },
  activePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.successContainer,
    paddingHorizontal: 9,
    paddingVertical: 4,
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
  tradeName: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.onDarkSurface,
    letterSpacing: -0.25,
  },
  fleetMeta: {
    fontSize: 12,
    color: Colors.onDarkSurfaceMuted,
  },
  bellButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.darkSurfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: Colors.primary,
    borderWidth: 2,
    borderColor: Colors.darkSurface,
  },
  mainContent: {
    paddingHorizontal: 16,
    paddingTop: 18,
    gap: 14,
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
  },
  alertSuccess: {
    backgroundColor: Colors.successContainer,
    borderColor: Colors.success,
  },
  alertWarning: {
    backgroundColor: Colors.dangerContainer,
    borderColor: Colors.coralRed,
  },
  alertText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.onSurface,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.onSurface,
    letterSpacing: -0.15,
  },
  updatedLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.onSurfaceMuted,
  },
  viewAllLink: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.onSurface,
    textDecorationLine: 'underline',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  kpiCard: {
    width: '48.2%',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.outline,
    minHeight: 116,
    justifyContent: 'space-between',
  },
  kpiCardPrimary: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  kpiTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kpiNumberPrimary: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.onPrimary,
    fontVariant: ['tabular-nums'],
  },
  kpiLabelPrimary: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.onPrimary,
    marginTop: 2,
  },
  kpiNumber: {
    fontSize: 28,
    fontWeight: '800',
    color: Colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.onSurfaceMuted,
    marginTop: 2,
  },
  pendingPill: {
    backgroundColor: Colors.warningContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  pendingPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.onWarningContainer,
  },
  approvedPill: {
    backgroundColor: Colors.successContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  approvedPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.onSuccessContainer,
  },
  allTimeLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.onSurfaceMuted,
  },
  queueList: {
    gap: 12,
  },
  priorityCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.outline,
    gap: 12,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  cardTagCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dayPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  dayPillYellow: {
    backgroundColor: Colors.primary,
  },
  dayPillSubtle: {
    backgroundColor: Colors.surfaceSubtle,
  },
  dayPillText: {
    fontSize: 11,
    fontWeight: '600',
  },
  dayPillTextDark: {
    color: Colors.onPrimary,
  },
  dayPillTextSubtle: {
    color: Colors.onSurface,
  },
  monoBookingId: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.onSurfaceMuted,
    fontVariant: ['tabular-nums'],
  },
  statusChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusChipYellow: {
    backgroundColor: Colors.primarySoft,
  },
  statusChipGreen: {
    backgroundColor: Colors.successContainer,
  },
  statusChipText: {
    fontSize: 11,
    fontWeight: '600',
  },
  statusChipTextYellow: {
    color: Colors.onPrimarySoft,
  },
  statusChipTextGreen: {
    color: Colors.onSuccessContainer,
  },
  cardBodyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  thumbImage: {
    width: 64,
    height: 64,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.outline,
    backgroundColor: Colors.surfaceSubtle,
  },
  cardInfoCol: {
    flex: 1,
    gap: 3,
  },
  routeTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.onSurface,
  },
  serviceMeta: {
    fontSize: 12,
    color: Colors.onSurfaceMuted,
  },
  cardFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  dateMeta: {
    fontSize: 12,
    color: Colors.onSurfaceMuted,
    flex: 1,
    marginRight: 8,
  },
  payoutValue: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.outline,
    gap: 8,
  },
  emptyImage: {
    width: 120,
    height: 96,
    borderRadius: 12,
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.onSurface,
  },
  emptySub: {
    fontSize: 12,
    color: Colors.onSurfaceMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
});
