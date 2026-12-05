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
  Modal,
  TextInput,
  Alert,
  Image,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppStore } from '../../src/store/authStore';
import { Colors, Shadows } from '../../src/theme/colors';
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
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const timePart = parsed.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
  return `${datePart} • ${timePart}`;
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
    return assignmentStatus === 'OFFERED' || (!assignmentStatus && order.status === 'Available');
  }
  if (tab === 'Requested') {
    return assignmentStatus === 'ACCEPTED' || (!assignmentStatus && order.status === 'Unassigned');
  }
  // Upcoming
  return (
    assignmentStatus === 'APPROVED_BY_ADMIN' ||
    (!assignmentStatus && (order.status === 'Upcoming' || order.status === 'Completed'))
  );
}

function isOrderToday(tripDatetime: string): boolean {
  if (!tripDatetime) return false;
  const now = new Date();
  const todayDay = now.getDate();
  const todayMonth = now.getMonth();
  const todayYear = now.getFullYear();

  const parsed = new Date(tripDatetime);
  if (!Number.isNaN(parsed.getTime())) {
    return (
      parsed.getDate() === todayDay &&
      parsed.getMonth() === todayMonth &&
      parsed.getFullYear() === todayYear
    );
  }

  // Fallback for formatted strings like "Tue, 17 Nov 2026 10:00 am"
  const monthNames = [
    'jan', 'feb', 'mar', 'apr', 'may', 'jun',
    'jul', 'aug', 'sep', 'oct', 'nov', 'dec',
  ];
  const lower = tripDatetime.toLowerCase();
  const monthToken = monthNames[todayMonth];
  return (
    lower.includes(`${todayDay} ${monthToken} ${todayYear}`) ||
    lower.includes(`${String(todayDay).padStart(2, '0')} ${monthToken} ${todayYear}`)
  );
}

/**
 * Screen 1 - All Orders Screen (Redesigned Modern Logistics Dashboard)
 * Preserves:
 * - Header title "All Orders" + "Bronze Vendor" tier badge
 * - 3 Filter tabs: "Available", "Unassigned", "Upcoming" (defaulting to "Upcoming")
 * - Clean empty state + quick link to Completed Orders history
 */
export default function OrdersScreen() {
  const router = useRouter();
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const insets = useSafeAreaInsets();
  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? RNStatusBar.currentHeight || 32 : 44
  );

  const vendor = useAppStore(state => state.vendor);
  const orders = useAppStore(state => state.orders);
  const isSyncing = useAppStore(state => state.isSyncing);
  const syncWithGoogleSheet = useAppStore(state => state.syncWithGoogleSheet);
  const acceptOrder = useAppStore(state => state.acceptOrder);
  const rejectOrder = useAppStore(state => state.rejectOrder);
  const dataSource = useAppStore(state => state.dataSource);
  const syncError = useAppStore(state => state.syncError);
  const adminNotification = useAppStore(state => state.adminNotification);
  const dismissAdminNotification = useAppStore(
    state => state.dismissAdminNotification
  );

  const [activeTab, setActiveTab] = useState<OrderFilterTab>('Upcoming');

  useEffect(() => {
    if (tab === 'Available' || tab === 'Requested' || tab === 'Upcoming') {
      setActiveTab(tab);
    }
  }, [tab]);
  const [upcomingFilter, setUpcomingFilter] = useState<UpcomingFilter>('All');
  const [acceptingId, setAcceptingId] = useState<string | null>(null);
  const [rejectModalOrderId, setRejectModalOrderId] = useState<string | null>(null);
  const [selectedReason, setSelectedReason] = useState<string>(
    'Vehicle not available'
  );
  const [customReason, setCustomReason] = useState<string>('');
  const [rejecting, setRejecting] = useState(false);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const REJECT_REASONS = [
    'Vehicle not available',
    'Staff not available',
    'Location not serviceable',
    'Schedule conflict',
    'Pricing not acceptable',
    'Other',
  ];

  const handleAcceptOrder = (bookingId: string) => {
    Alert.alert(
      'Accept Order Offer',
      `Accept order ${bookingId}? It will be sent to Admin for final approval.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Accept',
          onPress: async () => {
            setAcceptingId(bookingId);
            await acceptOrder(bookingId);
            setAcceptingId(null);
            setFeedbackBanner(
              `Order ${bookingId} accepted. Waiting for Admin approval.`
            );
            setActiveTab('Requested');
          },
        },
      ]
    );
  };

  const handleConfirmReject = async () => {
    if (!rejectModalOrderId) return;
    const finalReason =
      selectedReason === 'Other'
        ? customReason.trim() || 'Other'
        : customReason.trim()
        ? `${selectedReason}: ${customReason.trim()}`
        : selectedReason;

    const rejectedId = rejectModalOrderId;
    setRejecting(true);
    await rejectOrder(rejectedId, finalReason);
    setRejecting(false);
    setRejectModalOrderId(null);
    setCustomReason('');
    setFeedbackBanner(
      `Order ${rejectedId} rejected (${finalReason}). Admin has been notified.`
    );
  };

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
          // 'All' shows future-scheduled approved jobs and ongoing jobs
          return !isCompleted;
        })
      : tabOrders;
  const completedCount = orders.filter(
    o => o.order_status === 'COMPLETED' || o.status === 'Completed'
  ).length;

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      {/* Modern Deep Navy Header */}
      <View style={[styles.heroHeader, { paddingTop: topInset + 16 }]}>
        <View style={styles.topHeaderRow}>
          <View>
            <Text style={styles.greetingSub}>{vendor.trade_name}</Text>
            <Text style={styles.headerTitle}>All Orders</Text>
          </View>

          {/* Bronze Vendor Tier Pill */}
          <View style={styles.tierBadge}>
            <View style={styles.medalCircle}>
              <MaterialCommunityIcons
                name="medal"
                size={16}
                color={Colors.bronzeIcon}
              />
            </View>
            <Text style={styles.tierBadgeText}>{vendor.tier}</Text>
          </View>
        </View>

        {/* Quick KPI Summary Strip */}
        <View style={styles.kpiRow}>
          <View style={styles.kpiItem}>
            <Text style={styles.kpiValue}>{filteredOrders.length}</Text>
            <Text style={styles.kpiLabel}>{activeTab} Queue</Text>
          </View>
          <View style={styles.kpiDivider} />
          <TouchableOpacity
            style={styles.kpiItem}
            onPress={() => router.push('/more/completed-orders')}
            activeOpacity={0.8}
          >
            <Text style={[styles.kpiValue, { color: '#34D399' }]}>
              {completedCount}
            </Text>
            <Text style={styles.kpiLabel}>Completed Jobs →</Text>
          </TouchableOpacity>
          <View style={styles.kpiDivider} />
          <View style={styles.kpiItem}>
            <View style={styles.syncStatusRow}>
              <View style={styles.liveDot} />
              <Text style={styles.syncStatusText}>
                {dataSource === 'google_sheets_live'
                  ? 'Live Sheet'
                  : 'Sheet Sync'}
              </Text>
            </View>
            <Text style={styles.kpiLabel}>Google Backend</Text>
          </View>
        </View>
      </View>

      {/* Modern Segmented Control Bar: Available | Requested | Upcoming */}
      <View style={styles.segmentedWrapper}>
        <View style={styles.segmentedBar}>
          {tabs.map(tab => {
            const isActive = activeTab === tab;
            const count = orders.filter(o => {
              if (!isOrderVisibleInTab(o, tab)) return false;
              if (tab === 'Upcoming') {
                return (
                  o.order_status !== 'COMPLETED' && o.status !== 'Completed'
                );
              }
              return true;
            }).length;
            return (
              <TouchableOpacity
                key={tab}
                style={[
                  styles.segmentButton,
                  isActive && styles.segmentButtonActive,
                ]}
                onPress={() => setActiveTab(tab)}
                activeOpacity={0.85}
              >
                <Text
                  style={[
                    styles.segmentLabel,
                    isActive && styles.segmentLabelActive,
                  ]}
                >
                  {tab}
                </Text>
                <View
                  style={[
                    styles.segmentCountPill,
                    isActive && styles.segmentCountPillActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.segmentCountText,
                      isActive && styles.segmentCountTextActive,
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Upcoming Filters */}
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

      {/* Main Content Area */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isSyncing}
            onRefresh={syncWithGoogleSheet}
            tintColor={Colors.brandBlue}
          />
        }
      >
        {/* Admin Approval / Rejection Notification Banner */}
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
                  ? Colors.emeraldDark
                  : Colors.roseDark
              }
            />
            <Text style={styles.bannerText}>{adminNotification.message}</Text>
            <TouchableOpacity onPress={dismissAdminNotification}>
              <Ionicons name="close" size={16} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>
        )}

        {/* Action Feedback Banner */}
        {feedbackBanner && (
          <View style={[styles.bannerCard, styles.bannerInfo]}>
            <Ionicons
              name="information-circle"
              size={18}
              color={Colors.brandBlue}
            />
            <Text style={styles.bannerText}>{feedbackBanner}</Text>
            <TouchableOpacity onPress={() => setFeedbackBanner(null)}>
              <Ionicons name="close" size={16} color={Colors.textMuted} />
            </TouchableOpacity>
          </View>
        )}

        {/* Sync Error Banner */}
        {syncError && (
          <View style={[styles.bannerCard, styles.bannerWarning]}>
            <Ionicons name="warning" size={18} color={Colors.roseDark} />
            <Text style={styles.bannerText}>{syncError}</Text>
          </View>
        )}
        {filteredOrders.length === 0 ? (
          <View style={styles.emptyStateCard}>
            <Image
              source={AppImages.emptyDispatch}
              style={styles.emptyIllustrationImage}
              resizeMode="cover"
            />

            <Text style={styles.emptyTitle}>
              No {activeTab} Orders Right Now
            </Text>
            <Text style={styles.emptySubtitle}>
              Your {activeTab.toLowerCase()} dispatch queue is currently clear.
              New shifting assignments from the PackerSolutions Google
              Spreadsheet will appear here automatically.
            </Text>

            <View style={styles.emptyActionsRow}>
              <TouchableOpacity
                style={styles.refreshBtn}
                onPress={syncWithGoogleSheet}
                activeOpacity={0.85}
              >
                <Ionicons name="refresh" size={16} color={Colors.white} />
                <Text style={styles.refreshBtnText}>
                  {isSyncing ? 'Syncing Sheet...' : 'Sync from Google Sheet'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.completedShortcutBtn}
                onPress={() => router.push('/more/completed-orders')}
                activeOpacity={0.85}
              >
                <Text style={styles.completedShortcutText}>
                  View {completedCount} Completed Orders
                </Text>
                <Ionicons
                  name="arrow-forward"
                  size={15}
                  color={Colors.brandBlue}
                />
              </TouchableOpacity>
            </View>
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
              const isToday = isUpcoming && isOrderToday(order.trip_datetime);
              const pickupArea = extractAreaOnly(
                order.pickup_address,
                order.pickup_area
              );
              const dropArea = extractAreaOnly(
                order.drop_address,
                order.drop_area
              );
              const isTransport = order.order_type === 'Transport';

              return (
                <TouchableOpacity
                  key={order.booking_id}
                  style={[styles.orderCard, isToday && styles.todayOrderCard]}
                  onPress={() => router.push(`/orders/${order.booking_id}`)}
                  activeOpacity={0.85}
                >
                  <View style={styles.compactCardRow}>
                    <Image
                      source={
                        isTransport
                          ? AppImages.serviceTransport
                          : AppImages.servicePackers
                      }
                      style={styles.orderCardThumb}
                      resizeMode="cover"
                    />
                    {/* Left Column: Date/Time, Package, Service & Distance */}
                    <View style={styles.compactLeftCol}>
                      <View style={styles.compactDateRow}>
                        <MaterialCommunityIcons
                          name="calendar-clock-outline"
                          size={16}
                          color={Colors.textPrimary}
                        />
                        <Text style={styles.compactDateText} numberOfLines={1}>
                          {formatTripDateTime(order.trip_datetime)}
                        </Text>
                        {isToday && (
                          <View style={styles.todayBadge}>
                            <Text style={styles.todayBadgeText}>TODAY</Text>
                          </View>
                        )}
                      </View>

                      <Text style={styles.compactPackageText} numberOfLines={1}>
                        {order.vehicle_type || order.package_name}
                      </Text>

                      <View style={styles.compactMetaRow}>
                        <MaterialCommunityIcons
                          name="map-marker-path"
                          size={14}
                          color={Colors.textMuted}
                        />
                        <Text style={styles.compactMetaText} numberOfLines={1}>
                          {order.service_category || 'Default'} •{' '}
                          {order.distance_km} km
                        </Text>
                      </View>
                    </View>

                    {/* Right Column: Payout, Status Pill, Chevron */}
                    <View style={styles.compactRightCol}>
                      <View style={styles.compactRightInfo}>
                        <Text style={styles.compactPayoutText}>
                          ₹{Number(order.vendor_payout || 0).toLocaleString('en-IN')}
                        </Text>
                        <View
                          style={[
                            styles.compactStatusPill,
                            isRequested && styles.compactStatusPillBlue,
                            isAvailable && styles.compactStatusPillAmber,
                          ]}
                        >
                          <Text
                            style={[
                              styles.compactStatusText,
                              isRequested && styles.compactStatusTextBlue,
                              isAvailable && styles.compactStatusTextAmber,
                            ]}
                          >
                            {isRequested
                              ? 'Requested'
                              : isAvailable
                              ? 'Available'
                              : (
                                  order.order_status ||
                                  order.status ||
                                  'Upcoming'
                                ).replace(/_/g, ' ')}
                          </Text>
                          <Ionicons
                            name={
                              isRequested
                                ? 'time-outline'
                                : isAvailable
                                ? 'flash-outline'
                                : 'checkmark-circle'
                            }
                            size={12}
                            color={
                              isRequested
                                ? Colors.brandBlue
                                : isAvailable
                                ? Colors.amberDark
                                : Colors.emeraldDark
                            }
                          />
                        </View>
                      </View>
                      <Ionicons
                        name="chevron-forward"
                        size={18}
                        color={Colors.brandBlue}
                      />
                    </View>
                  </View>

                  {isRequested && (
                    <View style={styles.upcomingFooterRow}>
                      <View style={styles.waitingBadge}>
                        <Ionicons
                          name="time-outline"
                          size={14}
                          color={Colors.brandBlue}
                        />
                        <Text style={styles.waitingBadgeText}>
                          Waiting for Admin Approval
                        </Text>
                      </View>
                      {order.accepted_at && (
                        <Text style={styles.timestampText}>
                          Accepted{' '}
                          {new Date(order.accepted_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </Text>
                      )}
                    </View>
                  )}

                  {isUpcoming && (
                    <View style={styles.upcomingFooterRow}>
                      <View style={styles.acceptedBadge}>
                        <Ionicons
                          name="checkmark-circle"
                          size={14}
                          color={Colors.emeraldDark}
                        />
                        <Text style={styles.acceptedBadgeText}>
                          Approved • Assigned
                        </Text>
                      </View>
                      <Text style={styles.viewDetailsLink}>View Details →</Text>
                    </View>
                  )}

                </TouchableOpacity>
              );
            })
        )}
      </ScrollView>

      {/* Reject Order with Reason Modal */}
      <Modal
        visible={!!rejectModalOrderId}
        transparent
        animationType="fade"
        onRequestClose={() => setRejectModalOrderId(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Reject Order</Text>
            <Text style={styles.modalSubtitle}>
              Select a reason for rejecting{' '}
              <Text style={{ fontWeight: '800', color: Colors.textPrimary }}>
                {rejectModalOrderId}
              </Text>
            </Text>

            <View style={styles.reasonChipsWrap}>
              {REJECT_REASONS.map(reason => {
                const active = selectedReason === reason;
                return (
                  <TouchableOpacity
                    key={reason}
                    style={[
                      styles.reasonChip,
                      active && styles.reasonChipActive,
                    ]}
                    onPress={() => setSelectedReason(reason)}
                  >
                    <Text
                      style={[
                        styles.reasonChipText,
                        active && styles.reasonChipTextActive,
                      ]}
                    >
                      {reason}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <TextInput
              style={styles.reasonInput}
              value={customReason}
              onChangeText={setCustomReason}
              placeholder="Additional notes (optional)..."
              placeholderTextColor={Colors.textMuted}
              multiline
            />

            <View style={styles.modalActionsRow}>
              <TouchableOpacity
                style={styles.modalCancelBtn}
                onPress={() => setRejectModalOrderId(null)}
                disabled={rejecting}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalConfirmRejectBtn}
                onPress={handleConfirmReject}
                disabled={rejecting}
              >
                <Text style={styles.modalConfirmRejectText}>
                  {rejecting ? 'Rejecting...' : 'Confirm Reject'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  heroHeader: {
    backgroundColor: Colors.navyDeep,
    paddingTop: Platform.OS === 'ios' ? 56 : 36,
    paddingBottom: 28,
    paddingHorizontal: 20,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  topHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  greetingSub: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: Colors.white,
    marginTop: 2,
    letterSpacing: -0.4,
  },
  tierBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bronzeBadgeBg,
    borderWidth: 1,
    borderColor: Colors.amberBorder,
    borderRadius: 999,
    paddingVertical: 6,
    paddingHorizontal: 12,
    gap: 6,
  },
  medalCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Colors.amberLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tierBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.bronzeBadgeText,
  },
  kpiRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.navyElevated,
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    marginTop: 18,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.16)',
  },
  kpiItem: {
    flex: 1,
    alignItems: 'center',
  },
  kpiDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(148, 163, 184, 0.2)',
  },
  kpiValue: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.white,
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
    marginTop: 2,
  },
  syncStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.emerald,
  },
  syncStatusText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.white,
  },
  segmentedWrapper: {
    paddingHorizontal: 18,
    marginTop: -18,
  },
  segmentedBar: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 5,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  segmentButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 11,
    borderRadius: 12,
    gap: 6,
  },
  segmentButtonActive: {
    backgroundColor: Colors.brandBlue,
  },
  segmentLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  segmentLabelActive: {
    color: Colors.white,
  },
  segmentCountPill: {
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  segmentCountPillActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  segmentCountText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  segmentCountTextActive: {
    color: Colors.white,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 18,
  },
  emptyStateCard: {
    backgroundColor: Colors.surface,
    borderRadius: 22,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    marginTop: 8,
    ...Shadows.card,
  },
  emptyIllustrationImage: {
    width: 140,
    height: 110,
    borderRadius: 18,
    marginBottom: 16,
  },
  orderCardThumb: {
    width: 56,
    height: 64,
    borderRadius: 12,
    backgroundColor: Colors.surfaceMuted,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginTop: 8,
    marginBottom: 22,
  },
  emptyActionsRow: {
    width: '100%',
    gap: 10,
  },
  refreshBtn: {
    backgroundColor: Colors.electricLime,
    paddingVertical: 14,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  refreshBtnText: {
    color: Colors.electricLimeText,
    fontSize: 14,
    fontWeight: '900',
  },
  completedShortcutBtn: {
    backgroundColor: Colors.brandBlueLight,
    paddingVertical: 13,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  completedShortcutText: {
    color: Colors.brandBlue,
    fontSize: 13,
    fontWeight: '700',
  },
  orderCard: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  todayOrderCard: {
    borderColor: Colors.amberGold,
    borderWidth: 1.5,
    backgroundColor: '#FFFDF7',
  },
  orderIdCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  todayBadge: {
    backgroundColor: Colors.electricLime,
    borderWidth: 1,
    borderColor: Colors.electricLimeHover,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  todayBadgeText: {
    fontSize: 10,
    fontWeight: '900',
    color: Colors.electricLimeText,
    letterSpacing: 0.5,
  },
  orderTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  orderIdText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  orderPayoutText: {
    fontSize: 16,
    fontWeight: '800',
    color: Colors.emerald,
  },
  orderPackageText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  orderDateText: {
    fontSize: 12,
    color: Colors.textMuted,
    marginTop: 4,
  },
  upcomingFooterRow: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  acceptedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.emeraldLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  acceptedBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.emeraldDark,
  },
  viewDetailsLink: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.brandBlue,
  },
  acceptOrderBtn: {
    marginTop: 12,
    backgroundColor: Colors.emerald,
    borderRadius: 12,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  acceptOrderBtnText: {
    color: Colors.white,
    fontSize: 13,
    fontWeight: '800',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  rejectOrderBtn: {
    backgroundColor: Colors.roseLight,
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: 12,
    paddingVertical: 11,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  rejectOrderBtnText: {
    color: Colors.roseDark,
    fontSize: 13,
    fontWeight: '800',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: Colors.surface,
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.elevated,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  modalSubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 4,
    marginBottom: 14,
  },
  reasonChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  reasonChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  reasonChipActive: {
    backgroundColor: Colors.roseLight,
    borderColor: Colors.rose,
  },
  reasonChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  reasonChipTextActive: {
    color: Colors.roseDark,
  },
  reasonInput: {
    backgroundColor: Colors.surfaceMuted,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: Colors.textPrimary,
    minHeight: 72,
    textAlignVertical: 'top',
  },
  modalActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.surfaceMuted,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  modalConfirmRejectBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    backgroundColor: Colors.roseDark,
    alignItems: 'center',
  },
  modalConfirmRejectText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.white,
  },
  filterChipsScroll: {
    flexGrow: 0,
    marginTop: 10,
  },
  filterChipsRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  filterChipActive: {
    backgroundColor: Colors.brandBlue,
    borderColor: Colors.brandBlue,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  filterChipTextActive: {
    color: Colors.white,
  },
  bannerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  bannerSuccess: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  bannerWarning: {
    backgroundColor: '#FFF1F2',
    borderColor: '#FECDD3',
  },
  bannerInfo: {
    backgroundColor: Colors.brandBlueSoft,
    borderColor: '#BFDBFE',
  },
  bannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textPrimary,
  },
  statusPill: {
    backgroundColor: Colors.brandBlueSoft,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.brandBlue,
  },
  routeSummaryBox: {
    marginTop: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: Colors.background,
    gap: 4,
  },
  routeLineText: {
    fontSize: 12,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  customerInfoText: {
    marginTop: 8,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  instructionsText: {
    marginTop: 4,
    fontSize: 12,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  waitingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.brandBlueSoft,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  waitingBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.brandBlue,
  },
  timestampText: {
    fontSize: 11,
    color: Colors.textMuted,
    fontWeight: '600',
  },
  compactCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  compactLeftCol: {
    flex: 1,
    gap: 5,
  },
  compactDateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  compactDateText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.textPrimary,
    flexShrink: 1,
  },
  compactPackageText: {
    fontSize: 15,
    fontWeight: '500',
    color: Colors.textPrimary,
  },
  compactMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  compactMetaText: {
    fontSize: 12,
    color: Colors.textMuted,
    fontWeight: '500',
  },
  compactRightCol: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  compactRightInfo: {
    alignItems: 'flex-end',
    gap: 5,
  },
  compactPayoutText: {
    fontSize: 17,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  compactStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  compactStatusPillBlue: {
    backgroundColor: Colors.brandBlueSoft,
  },
  compactStatusPillAmber: {
    backgroundColor: '#FFFBEB',
  },
  compactStatusText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.emeraldDark,
  },
  compactStatusTextBlue: {
    color: Colors.brandBlue,
  },
  compactStatusTextAmber: {
    color: Colors.amberDark,
  },
});
