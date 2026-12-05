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
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../../src/store/authStore';
import { Colors, Shadows } from '../../src/theme/colors';
import { AppImages } from '../../src/constants/images';
import { CompanyLogo } from '../../src/components/CompanyLogo';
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
 * Inspired by Parcel Club Royal Blue + Electric Lime aesthetic with original photography.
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
            tintColor={Colors.electricLime}
          />
        }
      >
        {/* Royal Blue Hero Card (Parcel Club Inspired, No CTA Button) */}
        <View style={[styles.heroSection, { paddingTop: topInset + 14 }]}>
          {/* Top Brand Bar */}
          <View style={styles.topBar}>
            <View style={styles.brandCluster}>
              <CompanyLogo size={40} />
              <View>
                <Text style={styles.brandWordmark}>PACKER</Text>
                <Text style={styles.brandWordmark}>SOLUTIONS</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.bellButton}
              onPress={() =>
                router.push({
                  pathname: '/(tabs)/orders',
                  params: { tab: availableOrders.length > 0 ? 'Available' : 'Upcoming' },
                })
              }
              activeOpacity={0.8}
              accessibilityLabel="Notifications and available offers"
            >
              <Ionicons
                name="notifications-outline"
                size={22}
                color={Colors.white}
              />
              {hasAlertDot && <View style={styles.bellLimeDot} />}
            </TouchableOpacity>
          </View>

          {/* Bold Editorial Headline */}
          <View style={styles.headlineBlock}>
            <View style={styles.partnerPill}>
              <View style={styles.liveDot} />
              <Text style={styles.partnerPillText} numberOfLines={1}>
                {vendor.trade_name || vendor.name || 'Partner Portal'} •{' '}
                {vendor.tier || 'Verified'}
              </Text>
            </View>
            <Text style={styles.heroHeadline}>
              Good moves{'\n'}are on{'\n'}their way.
            </Text>
          </View>

          {/* Original Photographic Hero Visual */}
          <View style={styles.heroImageFrame}>
            <Image
              source={AppImages.heroParcelCourier}
              style={styles.heroImage}
              resizeMode="cover"
            />
            <View style={styles.heroImageOverlayTag}>
              <View style={styles.limeAccentBar} />
              <Text style={styles.heroImageCaption}>
                {availableOrders.length > 0
                  ? `${availableOrders.length} new dispatch offer${availableOrders.length > 1 ? 's' : ''} ready`
                  : `${upcomingOrders.length} active scheduled move${upcomingOrders.length === 1 ? '' : 's'}`}
              </Text>
            </View>
          </View>
        </View>

        {/* Body Content */}
        <View style={styles.bodyContent}>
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
                    ? Colors.emeraldDark
                    : Colors.roseDark
                }
              />
              <Text style={styles.alertText}>{adminNotification.message}</Text>
              <TouchableOpacity onPress={dismissAdminNotification}>
                <Ionicons name="close" size={16} color={Colors.textMuted} />
              </TouchableOpacity>
            </View>
          )}

          {/* Section Header */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Dispatch Overview</Text>
            <TouchableOpacity
              onPress={syncWithGoogleSheet}
              style={styles.syncChip}
              activeOpacity={0.8}
            >
              <Ionicons name="refresh" size={13} color={Colors.royalBlue} />
              <Text style={styles.syncChipText}>
                {isSyncing ? 'Syncing...' : 'Sync Sheet'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* 2x2 KPI Bento Grid */}
          <View style={styles.kpiGrid}>
            <TouchableOpacity
              style={[styles.kpiCard, styles.kpiCardHighlight]}
              onPress={() =>
                router.push({
                  pathname: '/(tabs)/orders',
                  params: { tab: 'Available' },
                })
              }
              activeOpacity={0.85}
            >
              <View style={styles.kpiTopRow}>
                <Text style={styles.kpiLabelDark}>AVAILABLE</Text>
                <View style={styles.kpiDotLime} />
              </View>
              <Text style={styles.kpiNumberDark}>{availableOrders.length}</Text>
              <Text style={styles.kpiSubDark}>Open offers to accept</Text>
            </TouchableOpacity>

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
                <Text style={styles.kpiLabel}>REQUESTED</Text>
                <Ionicons
                  name="time-outline"
                  size={15}
                  color={Colors.royalBlue}
                />
              </View>
              <Text style={styles.kpiNumber}>{requestedOrders.length}</Text>
              <Text style={styles.kpiSub}>Awaiting admin approval</Text>
            </TouchableOpacity>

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
                <Text style={styles.kpiLabel}>UPCOMING</Text>
                <Ionicons
                  name="calendar-outline"
                  size={15}
                  color={Colors.emeraldDark}
                />
              </View>
              <Text style={styles.kpiNumber}>{upcomingOrders.length}</Text>
              <Text style={styles.kpiSub}>Approved & scheduled</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.kpiCard}
              onPress={() => router.push('/more/completed-orders')}
              activeOpacity={0.85}
            >
              <View style={styles.kpiTopRow}>
                <Text style={styles.kpiLabel}>COMPLETED</Text>
                <Ionicons
                  name="checkmark-done-circle-outline"
                  size={15}
                  color={Colors.emeraldDark}
                />
              </View>
              <Text style={styles.kpiNumber}>{completedOrders.length}</Text>
              <Text style={styles.kpiSub}>Fulfilled shifts</Text>
            </TouchableOpacity>
          </View>

          {/* Priority Dispatch Feed */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Priority Queue</Text>
            <TouchableOpacity
              onPress={() => router.push('/(tabs)/orders')}
              activeOpacity={0.8}
            >
              <Text style={styles.seeAllLink}>Manage Orders →</Text>
            </TouchableOpacity>
          </View>

          {priorityOrders.length === 0 ? (
            <View style={styles.emptyCard}>
              <Image
                source={AppImages.emptyDispatch}
                style={styles.emptyImage}
                resizeMode="cover"
              />
              <Text style={styles.emptyTitle}>All Caught Up</Text>
              <Text style={styles.emptySub}>
                No pending offers or active upcoming shifts right now. Pull down
                to sync new assignments from Google Sheets.
              </Text>
            </View>
          ) : (
            priorityOrders.map(order => {
              const isTransport = order.order_type === 'Transport';
              const isAvail = isAvailableOrder(order);
              const pickupArea = extractArea(
                order.pickup_address,
                order.pickup_area
              );
              const dropArea = extractArea(order.drop_address, order.drop_area);
              const payout =
                order.total_vendor_charges || order.vendor_payout || 0;

              return (
                <TouchableOpacity
                  key={order.booking_id}
                  style={styles.priorityCard}
                  onPress={() => router.push(`/orders/${order.booking_id}`)}
                  activeOpacity={0.85}
                >
                  <Image
                    source={
                      isTransport
                        ? AppImages.serviceTransport
                        : AppImages.servicePackers
                    }
                    style={styles.orderThumb}
                    resizeMode="cover"
                  />
                  <View style={styles.orderInfoCol}>
                    <View style={styles.orderTopMeta}>
                      <Text style={styles.orderIdText}>{order.booking_id}</Text>
                      <View
                        style={[
                          styles.statusTag,
                          isAvail
                            ? styles.statusTagLime
                            : styles.statusTagBlue,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusTagText,
                            isAvail
                              ? styles.statusTagTextDark
                              : styles.statusTagTextBlue,
                          ]}
                        >
                          {isAvail ? 'New Offer' : 'Upcoming'}
                        </Text>
                      </View>
                    </View>

                    <Text style={styles.orderTitle} numberOfLines={1}>
                      {order.vehicle_type || order.package_name || 'Shifting'}
                    </Text>

                    <Text style={styles.orderRoute} numberOfLines={1}>
                      {pickupArea} → {dropArea}
                    </Text>

                    <View style={styles.orderBottomRow}>
                      <Text style={styles.orderDate} numberOfLines={1}>
                        {order.trip_datetime || order.shifting_date || 'TBD'}
                      </Text>
                      <Text style={styles.orderPayout}>
                        ₹{Number(payout).toLocaleString('en-IN')}
                      </Text>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })
          )}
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
    paddingBottom: 32,
  },
  heroSection: {
    backgroundColor: Colors.royalBlue,
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
    ...Shadows.elevated,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandWordmark: {
    fontSize: 13,
    fontWeight: '900',
    color: Colors.white,
    letterSpacing: 0.8,
    lineHeight: 14,
  },
  bellButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellLimeDot: {
    position: 'absolute',
    top: 9,
    right: 10,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: Colors.electricLime,
    borderWidth: 1.5,
    borderColor: Colors.royalBlue,
  },
  headlineBlock: {
    marginTop: 18,
  },
  partnerPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    marginBottom: 12,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.electricLime,
  },
  partnerPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.white,
  },
  heroHeadline: {
    fontSize: 36,
    fontWeight: '900',
    color: Colors.white,
    lineHeight: 40,
    letterSpacing: -1,
  },
  heroImageFrame: {
    marginTop: 16,
    borderRadius: 22,
    overflow: 'hidden',
    height: 176,
    backgroundColor: Colors.royalBlueDeep,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  heroImageOverlayTag: {
    position: 'absolute',
    bottom: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(4, 30, 102, 0.85)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
  },
  limeAccentBar: {
    width: 14,
    height: 4,
    borderRadius: 2,
    backgroundColor: Colors.electricLime,
  },
  heroImageCaption: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.white,
  },
  bodyContent: {
    paddingHorizontal: 18,
    paddingTop: 20,
    gap: 14,
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderWidth: 1,
  },
  alertSuccess: {
    backgroundColor: Colors.emeraldLight,
    borderColor: Colors.emerald,
  },
  alertWarning: {
    backgroundColor: Colors.roseLight,
    borderColor: Colors.rose,
  },
  alertText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  syncChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.brandBlueLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  syncChipText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.royalBlue,
  },
  seeAllLink: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.royalBlue,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    width: '48.4%',
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 15,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  kpiCardHighlight: {
    backgroundColor: Colors.electricLime,
    borderColor: Colors.electricLimeHover,
  },
  kpiTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.7,
  },
  kpiLabelDark: {
    fontSize: 10,
    fontWeight: '900',
    color: Colors.electricLimeText,
    letterSpacing: 0.7,
  },
  kpiDotLime: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.royalBlue,
  },
  kpiNumber: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.textPrimary,
    marginTop: 6,
  },
  kpiNumberDark: {
    fontSize: 28,
    fontWeight: '900',
    color: Colors.electricLimeText,
    marginTop: 6,
  },
  kpiSub: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  kpiSubDark: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.royalBlueDeep,
    marginTop: 2,
  },
  emptyCard: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  emptyImage: {
    width: 140,
    height: 110,
    borderRadius: 16,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  emptySub: {
    fontSize: 12,
    color: Colors.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  priorityCard: {
    flexDirection: 'row',
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 12,
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  orderThumb: {
    width: 74,
    height: 82,
    borderRadius: 14,
    backgroundColor: Colors.surfaceMuted,
  },
  orderInfoCol: {
    flex: 1,
    justifyContent: 'space-between',
  },
  orderTopMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  orderIdText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
  },
  statusTag: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusTagLime: {
    backgroundColor: Colors.electricLime,
  },
  statusTagBlue: {
    backgroundColor: Colors.brandBlueLight,
  },
  statusTagText: {
    fontSize: 10,
    fontWeight: '900',
  },
  statusTagTextDark: {
    color: Colors.electricLimeText,
  },
  statusTagTextBlue: {
    color: Colors.royalBlue,
  },
  orderTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  orderRoute: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  orderBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  orderDate: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textMuted,
    flex: 1,
    marginRight: 8,
  },
  orderPayout: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.royalBlue,
  },
});
