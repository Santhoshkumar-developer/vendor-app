import React, { useState, useEffect } from 'react';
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
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../../src/store/authStore';
import { Colors } from '../../src/theme/colors';
import { AppImages } from '../../src/constants/images';
import { Order } from '../../src/types/models';

type OrderFilterTab = 'Available' | 'Requested' | 'Upcoming';
type UpcomingFilter =
  | 'All'
  | 'Today'
  | 'Tomorrow'
  | 'This Week'
  | 'In Progress'
  | 'Completed';

const UPCOMING_FILTERS: UpcomingFilter[] = [
  'All',
  'Today',
  'Tomorrow',
  'This Week',
  'In Progress',
  'Completed',
];

function extractAreaOnly(fullAddress: string, explicitArea?: string): string {
  if (explicitArea && explicitArea.trim()) return explicitArea.trim();
  if (!fullAddress) return 'Area TBD';
  const parts = fullAddress
    .split(',')
    .map(p => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    return parts.slice(-2).join(', ');
  }
  return parts[0] || 'Area TBD';
}

function formatTripDateTime(tripDatetime: string): string {
  if (!tripDatetime) return 'Date TBD';
  const parsed = new Date(tripDatetime);
  if (Number.isNaN(parsed.getTime())) {
    return tripDatetime;
  }
  const datePart = parsed.toLocaleDateString('en-US', {
    day: '2-digit',
    month: 'short',
  });
  const timePart = parsed.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart}, ${timePart}`;
}

function isOrderToday(tripDatetime: string): boolean {
  if (!tripDatetime) return false;
  const now = new Date();
  const parsed = new Date(tripDatetime);
  if (!Number.isNaN(parsed.getTime())) {
    return (
      parsed.getDate() === now.getDate() &&
      parsed.getMonth() === now.getMonth() &&
      parsed.getFullYear() === now.getFullYear()
    );
  }
  return false;
}

function isOrderTomorrow(tripDatetime: string): boolean {
  if (!tripDatetime) return false;
  const parsed = new Date(tripDatetime);
  if (Number.isNaN(parsed.getTime())) return false;
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return (
    parsed.getDate() === tomorrow.getDate() &&
    parsed.getMonth() === tomorrow.getMonth() &&
    parsed.getFullYear() === tomorrow.getFullYear()
  );
}

function isOrderThisWeek(tripDatetime: string): boolean {
  if (!tripDatetime) return false;
  const parsed = new Date(tripDatetime);
  if (Number.isNaN(parsed.getTime())) return false;
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfWeek = new Date(startOfDay);
  endOfWeek.setDate(startOfDay.getDate() + 7);
  return parsed >= startOfDay && parsed <= endOfWeek;
}

function isOfferExpired(order: Order): boolean {
  if (!order.expires_at) return false;
  const exp = new Date(order.expires_at).getTime();
  return !Number.isNaN(exp) && exp <= Date.now();
}

function isOrderVisibleInTab(order: Order, tab: OrderFilterTab): boolean {
  const assignmentStatus = order.assignment_status;
  if (tab === 'Available') {
    if (isOfferExpired(order)) return false;
    if (
      assignmentStatus === 'REJECTED_BY_PARTNER' ||
      assignmentStatus === 'REJECTED_BY_ADMIN'
    ) {
      return Boolean(order.reoffered);
    }
    return (
      assignmentStatus === 'OFFERED' ||
      (!assignmentStatus && order.status === 'Available')
    );
  }
  if (tab === 'Requested') {
    return (
      assignmentStatus === 'ACCEPTED' ||
      (!assignmentStatus && order.status === 'Unassigned')
    );
  }
  return (
    assignmentStatus === 'APPROVED_BY_ADMIN' ||
    (!assignmentStatus &&
      (order.status === 'Upcoming' || order.status === 'Completed'))
  );
}

/**
 * Orders Management Screen
 * Blinkit Partner App style matching Stitch `orders_management/code.html`
 */
export default function OrdersScreen() {
  const router = useRouter();
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? RNStatusBar.currentHeight || 32 : 44
  );

  const orders = useAppStore(state => state.orders);
  const isSyncing = useAppStore(state => state.isSyncing);
  const syncWithGoogleSheet = useAppStore(state => state.syncWithGoogleSheet);
  const dataSource = useAppStore(state => state.dataSource);
  const syncError = useAppStore(state => state.syncError);
  const adminNotification = useAppStore(state => state.adminNotification);
  const dismissAdminNotification = useAppStore(
    state => state.dismissAdminNotification
  );

  const [activeTab, setActiveTab] = useState<OrderFilterTab>('Available');
  const [upcomingFilter, setUpcomingFilter] = useState<UpcomingFilter>('All');

  useEffect(() => {
    if (tab === 'Available' || tab === 'Requested' || tab === 'Upcoming') {
      setActiveTab(tab);
    }
  }, [tab]);

  const tabs: OrderFilterTab[] = ['Available', 'Requested', 'Upcoming'];
  const tabOrders = orders.filter(o => isOrderVisibleInTab(o, activeTab));
  const filteredOrders =
    activeTab === 'Upcoming'
      ? tabOrders.filter(o => {
          const isCompleted =
            o.order_status === 'COMPLETED' || o.status === 'Completed';
          const isInProgress = o.order_status === 'IN_PROGRESS';
          if (upcomingFilter === 'Completed') return isCompleted;
          if (upcomingFilter === 'In Progress') return isInProgress;
          if (upcomingFilter === 'Today')
            return !isCompleted && isOrderToday(o.trip_datetime);
          if (upcomingFilter === 'Tomorrow')
            return !isCompleted && isOrderTomorrow(o.trip_datetime);
          if (upcomingFilter === 'This Week')
            return !isCompleted && isOrderThisWeek(o.trip_datetime);
          return !isCompleted;
        })
      : tabOrders;

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      {/* Top Charcoal Header + Segmented Tabs */}
      <View style={[styles.darkHeader, { paddingTop: topInset + 14 }]}>
        <View style={styles.headerTopRow}>
          <Text style={styles.headerTitle}>All Orders</Text>
          <View style={styles.liveSyncPill}>
            <View style={styles.liveDot} />
            <Text style={styles.liveSyncText}>
              {dataSource === 'google_sheets_live' ? 'Live Sync' : 'Synced'}
            </Text>
          </View>
        </View>

        {/* Segmented 3-Tab Switcher */}
        <View style={styles.segmentedBar}>
          {tabs.map(t => {
            const isActive = activeTab === t;
            const count = orders.filter(o => {
              if (!isOrderVisibleInTab(o, t)) return false;
              if (t === 'Upcoming') {
                return (
                  o.order_status !== 'COMPLETED' && o.status !== 'Completed'
                );
              }
              return true;
            }).length;

            return (
              <TouchableOpacity
                key={t}
                style={[
                  styles.segmentButton,
                  isActive && styles.segmentButtonActive,
                ]}
                onPress={() => setActiveTab(t)}
                activeOpacity={0.85}
              >
                <Text
                  style={[
                    styles.segmentLabel,
                    isActive && styles.segmentLabelActive,
                  ]}
                  numberOfLines={1}
                >
                  {t} ({count})
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Main Queue Panels */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isSyncing}
            onRefresh={syncWithGoogleSheet}
            tintColor={Colors.darkSurface}
          />
        }
      >
        {/* Upcoming Filter Chips */}
        {activeTab === 'Upcoming' && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterChipsRow}
            style={styles.filterChipsScroll}
          >
            {UPCOMING_FILTERS.map(filter => {
              const isSelected = upcomingFilter === filter;
              return (
                <TouchableOpacity
                  key={filter}
                  style={[
                    styles.filterChip,
                    isSelected && styles.filterChipActive,
                  ]}
                  onPress={() => setUpcomingFilter(filter)}
                  activeOpacity={0.8}
                >
                  <Text
                    style={[
                      styles.filterChipText,
                      isSelected && styles.filterChipTextActive,
                    ]}
                  >
                    {filter}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Admin Notification Banner */}
        {adminNotification && (
          <View
            style={[
              styles.bannerCard,
              adminNotification.type === 'approved'
                ? styles.bannerSuccess
                : styles.bannerWarning,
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
            <Text style={styles.bannerText}>{adminNotification.message}</Text>
            <TouchableOpacity onPress={dismissAdminNotification}>
              <Ionicons name="close" size={16} color={Colors.onSurfaceMuted} />
            </TouchableOpacity>
          </View>
        )}

        {/* Sync Error Banner */}
        {syncError && (
          <View style={[styles.bannerCard, styles.bannerWarning]}>
            <Ionicons name="warning" size={18} color={Colors.danger} />
            <Text style={styles.bannerText}>{syncError}</Text>
          </View>
        )}

        {/* Empty State or Order Cards */}
        {filteredOrders.length === 0 ? (
          <View style={styles.emptyStateCard}>
            <Image
              source={AppImages.emptyDispatch}
              style={styles.emptyImage}
              resizeMode="cover"
            />
            <Text style={styles.emptyTitle}>No orders in this queue</Text>
            <Text style={styles.emptySubtitle}>
              New {activeTab.toLowerCase()} dispatches matching this queue will
              appear here automatically.
            </Text>
            <TouchableOpacity
              style={styles.refreshBtn}
              onPress={syncWithGoogleSheet}
              activeOpacity={0.85}
            >
              <Ionicons name="refresh" size={16} color={Colors.onPrimary} />
              <Text style={styles.refreshBtnText}>
                {isSyncing ? 'Syncing...' : 'Sync from Sheet'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          [...filteredOrders]
            .sort((a, b) => {
              if (activeTab !== 'Upcoming') return 0;
              const aToday = isOrderToday(a.trip_datetime) ? 1 : 0;
              const bToday = isOrderToday(b.trip_datetime) ? 1 : 0;
              return bToday - aToday;
            })
            .map(order => {
              const isUpcoming = activeTab === 'Upcoming';
              const isRequested = activeTab === 'Requested';
              const isAvailable = activeTab === 'Available';
              const isToday = isOrderToday(order.trip_datetime);
              const isTransport = order.order_type === 'Transport';

              const pickupArea = extractAreaOnly(
                order.pickup_address,
                order.pickup_area
              );
              const dropArea = extractAreaOnly(
                order.drop_address,
                order.drop_area
              );
              const payout =
                order.total_vendor_charges || order.vendor_payout || 0;

              return (
                <TouchableOpacity
                  key={order.booking_id}
                  style={styles.orderCard}
                  onPress={() => router.push(`/orders/${order.booking_id}`)}
                  activeOpacity={0.85}
                >
                  <View style={styles.cardTopRow}>
                    <View style={styles.cardTopLeft}>
                      {isToday && (
                        <View style={styles.todayPill}>
                          <Text style={styles.todayPillText}>TODAY</Text>
                        </View>
                      )}
                      <Text style={styles.dateText}>
                        {formatTripDateTime(order.trip_datetime)}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.statusBadge,
                        isAvailable
                          ? styles.statusBadgeYellow
                          : isRequested
                          ? styles.statusBadgeAmber
                          : styles.statusBadgeGreen,
                      ]}
                    >
                      <Text
                        style={[
                          styles.statusBadgeText,
                          isAvailable
                            ? styles.statusBadgeTextYellow
                            : isRequested
                            ? styles.statusBadgeTextAmber
                            : styles.statusBadgeTextGreen,
                        ]}
                      >
                        {isAvailable
                          ? 'Offer Open'
                          : isRequested
                          ? 'Awaiting Admin'
                          : (
                              order.order_status ||
                              order.status ||
                              'Approved'
                            ).replace(/_/g, ' ')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.cardMainRow}>
                    <Image
                      source={
                        isTransport
                          ? AppImages.serviceTransport
                          : AppImages.servicePackers
                      }
                      style={styles.cardThumb}
                      resizeMode="cover"
                    />
                    <View style={styles.cardMidCol}>
                      <Text style={styles.routeHeadline} numberOfLines={1}>
                        {pickupArea} → {dropArea}
                      </Text>
                      <Text style={styles.metaSubText} numberOfLines={1}>
                        {isTransport ? 'Transport' : 'Packers & Movers'} ·{' '}
                        {order.vehicle_type || order.package_name} ·{' '}
                        {order.distance_km} km
                      </Text>
                    </View>
                    <View style={styles.cardRightCol}>
                      <Text style={styles.payoutText}>
                        ₹{Number(payout).toLocaleString('en-IN')}
                      </Text>
                      <Ionicons
                        name="chevron-forward"
                        size={17}
                        color={Colors.onSurfaceMuted}
                      />
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.canvas,
  },
  darkHeader: {
    backgroundColor: Colors.darkSurface,
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    gap: 14,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.onDarkSurface,
    letterSpacing: -0.4,
  },
  liveSyncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.successContainer,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.success,
  },
  liveSyncText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.onSuccessContainer,
  },
  segmentedBar: {
    flexDirection: 'row',
    backgroundColor: Colors.darkSurfaceElevated,
    borderRadius: 999,
    padding: 4,
    gap: 4,
  },
  segmentButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: 999,
  },
  segmentButtonActive: {
    backgroundColor: Colors.primary,
  },
  segmentLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.onDarkSurfaceMuted,
  },
  segmentLabelActive: {
    color: Colors.onPrimary,
    fontWeight: '700',
  },
  scrollContent: {
    flexGrow: 1,
    padding: 16,
    paddingBottom: 28,
    gap: 12,
  },
  filterChipsScroll: {
    flexGrow: 0,
    marginBottom: 2,
  },
  filterChipsRow: {
    gap: 8,
    paddingRight: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.outline,
  },
  filterChipActive: {
    backgroundColor: Colors.darkSurface,
    borderColor: Colors.darkSurface,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.onSurface,
  },
  filterChipTextActive: {
    color: Colors.onDarkSurface,
  },
  bannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  bannerSuccess: {
    backgroundColor: Colors.successContainer,
    borderColor: Colors.success,
  },
  bannerWarning: {
    backgroundColor: Colors.dangerContainer,
    borderColor: Colors.coralRed,
  },
  bannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.onSurface,
  },
  emptyStateCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.outline,
    gap: 10,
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
  emptySubtitle: {
    fontSize: 12,
    color: Colors.onSurfaceMuted,
    textAlign: 'center',
    lineHeight: 18,
  },
  refreshBtn: {
    marginTop: 4,
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  refreshBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.onPrimary,
  },
  orderCard: {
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
  cardTopLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  todayPill: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  todayPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: Colors.onPrimary,
  },
  dateText: {
    fontSize: 12,
    color: Colors.onSurfaceMuted,
    fontVariant: ['tabular-nums'],
  },
  statusBadge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusBadgeYellow: {
    backgroundColor: Colors.primarySoft,
  },
  statusBadgeAmber: {
    backgroundColor: Colors.warningContainer,
  },
  statusBadgeGreen: {
    backgroundColor: Colors.successContainer,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  statusBadgeTextYellow: {
    color: Colors.onPrimarySoft,
  },
  statusBadgeTextAmber: {
    color: Colors.onWarningContainer,
  },
  statusBadgeTextGreen: {
    color: Colors.onSuccessContainer,
  },
  cardMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  cardThumb: {
    width: 48,
    height: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.outline,
    backgroundColor: Colors.surfaceSubtle,
  },
  cardMidCol: {
    flex: 1,
    gap: 3,
  },
  routeHeadline: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.onSurface,
  },
  metaSubText: {
    fontSize: 12,
    color: Colors.onSurfaceMuted,
  },
  cardRightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  payoutText: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
});
