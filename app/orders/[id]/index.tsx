import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  TextInput,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { AppHeader } from '../../../src/components/AppHeader';
import { RouteTimelineCard } from '../../../src/components/RouteTimelineCard';
import { useAppStore } from '../../../src/store/authStore';
import { Colors, Shadows } from '../../../src/theme/colors';

/**
 * Screen 3.2.1 - Completed Order Details Screen
 * Preserves all elements from `3.2.1 Completed Order Details Screen.jpg` in a modern layout:
 * - Header: Back arrow + "Completed Orders"
 * - Top Meta: "Booking ID : PNM089254990..." with tap-to-copy clipboard icon,
 *   "Supervisor Name : null", and green outlined "Completed" status badge
 * - Amber Update Notification Banner: "Order details have been updated" + "View details" link -> Screen 3.2.1.1
 * - All 10 Structured Details:
 *   1. Quoted Amount: ₹10549 (green)
 *   2. Amount To Be Collected: ₹10449
 *   3. Package: 2 BHK Small
 *   4. Service Category: Default
 *   5. Trip Date & Time: Wed, 10 Jun 2026 10:00 am
 *   6. Pick-up Location (with pin)
 *   7. Pick-up (Floor | Lift Status | Parking Distance): 1 | Lift Absent | 50 Meters
 *   8. Drop Location: Sangam, Ramanathapuram, Coimbatore, Tamil Nadu 641045, India (with pin)
 *   9. Drop (Floor | Lift Status | Parking Distance): 4 | Lift Absent | 50 Meters
 *   10. Fare Total / Rate Card breakdown
 */
export default function OrderDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const getOrderById = useAppStore(state => state.getOrderById);
  const acceptOrder = useAppStore(state => state.acceptOrder);
  const rejectOrder = useAppStore(state => state.rejectOrder);

  const bookingId = Array.isArray(id) ? id[0] : id || 'PNM089254990';
  const order = getOrderById(bookingId) || getOrderById('PNM089254990')!;

  const [copied, setCopied] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedReason, setSelectedReason] = useState('Vehicle Unavailable');
  const [customReason, setCustomReason] = useState('');
  const [rejecting, setRejecting] = useState(false);

  const REJECT_REASONS = [
    'Vehicle Unavailable',
    'Out of Service Area',
    'Schedule Conflict',
    'Distance Too Far',
    'Other',
  ];

  const headerTitleMap: Record<string, string> = {
    Available: 'Available Order',
    Unassigned: 'Unassigned Order',
    Upcoming: 'Upcoming Order',
    Completed: 'Completed Orders',
    Cancelled: 'Cancelled Order',
  };
  const headerTitle = headerTitleMap[order.status] || 'Order Details';

  const isTransport = order.order_type === 'Transport';
  const serviceName = isTransport ? 'Transportation' : 'Packers and Movers';
  const distanceKm = order.distance_km || 0;
  const ratePerKm = order.rate_per_km || 0;
  const transportCharges =
    order.transport_charges ||
    (distanceKm > 0 && ratePerKm > 0 ? Math.round(distanceKm * ratePerKm) : 0);
  const packingCharges = order.packing_charges || 0;
  const materialCharges = order.material_charges || 0;
  const addonCharges = order.addon_charges || 0;
  const inventoryList = order.materials_to_take || [];
  const addonServices = order.addon_services || [];
  const hasLoadingContacts = Boolean(
    order.loading_contact?.name ||
      order.loading_contact?.mobile ||
      order.unloading_contact?.name ||
      order.unloading_contact?.mobile
  );
  const finalPayoutAmount =
    order.total_vendor_charges || order.vendor_payout || transportCharges || 0;

  const handleAccept = async () => {
    setAccepting(true);
    await acceptOrder(order.booking_id);
    setAccepting(false);
    router.back();
  };

  const handleConfirmReject = async () => {
    const finalReason =
      selectedReason === 'Other'
        ? customReason.trim() || 'Other'
        : customReason.trim()
        ? `${selectedReason}: ${customReason.trim()}`
        : selectedReason;

    setRejecting(true);
    await rejectOrder(order.booking_id, finalReason);
    setRejecting(false);
    setShowRejectModal(false);
    setCustomReason('');
    router.back();
  };

  const handleCopyBookingId = async () => {
    try {
      await Clipboard.setStringAsync(order.booking_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <View style={styles.screen}>
      <AppHeader
        title={headerTitle}
        subtitle={`${serviceName} • ${order.booking_id}`}
        showBack
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Top Order Meta Header Card */}
        <View style={styles.metaCard}>
          <View style={styles.metaTopRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.bookingIdCaption}>
                {serviceName.toUpperCase()} • BOOKING REFERENCE
              </Text>
              <View style={styles.bookingIdCopyRow}>
                <Text style={styles.bookingIdText}>
                  Booking ID : {order.booking_id}
                </Text>
                <TouchableOpacity
                  onPress={handleCopyBookingId}
                  style={styles.copyIconButton}
                  activeOpacity={0.75}
                >
                  <Ionicons
                    name={copied ? 'checkmark' : 'copy-outline'}
                    size={15}
                    color={copied ? Colors.emeraldDark : Colors.brandBlue}
                  />
                  <Text style={styles.copyBtnLabel}>
                    {copied ? 'Copied' : 'Copy'}
                  </Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.supervisorText}>
                Supervisor Name : {String(order.supervisor_name ?? 'null')}
              </Text>
              {!!order.customer_name && (
                <Text style={styles.supervisorText}>
                  Customer : {order.customer_name}
                  {order.customer_mobile || order.customer_phone
                    ? ` · ${order.customer_mobile || order.customer_phone}`
                    : ''}
                </Text>
              )}
            </View>

            <View style={styles.completedOutlineBadge}>
              <Text style={styles.completedOutlineText}>{order.status}</Text>
            </View>
          </View>
        </View>

        {/* Update Notification Callout Banner (Links to Screen 3.2.1.1) */}
        {order.has_modification && (
          <TouchableOpacity
            style={styles.amberUpdateBanner}
            onPress={() =>
              router.push(`/orders/${order.booking_id}/modification`)
            }
            activeOpacity={0.85}
          >
            <View style={styles.amberLeftRow}>
              <View style={styles.amberInfoCircle}>
                <Ionicons
                  name="information"
                  size={16}
                  color={Colors.amberDark}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.amberBannerTitle}>
                  Order details have been updated
                </Text>
                <Text style={styles.amberBannerSub}>
                  Inventory, floor access or slot changed prior to dispatch
                </Text>
              </View>
            </View>

            <View style={styles.viewDetailsPill}>
              <Text style={styles.viewDetailsText}>View details</Text>
              <Ionicons
                name="arrow-forward"
                size={14}
                color={Colors.brandBlue}
              />
            </View>
          </TouchableOpacity>
        )}

        {/* Financial Comparison Card: Partner Payout vs Amount To Be Collected */}
        <View style={styles.financialGrid}>
          <View style={[styles.financialBox, styles.quotedBox]}>
            <Text style={styles.financialLabel}>Partner Payout</Text>
            <Text style={styles.quotedValue}>
              ₹{finalPayoutAmount.toLocaleString('en-IN')}
            </Text>
            <Text style={styles.financialHint}>
              {isTransport ? 'Approved Vehicle Payout' : 'Total Partner Settlement'}
            </Text>
          </View>

          <View style={styles.financialBox}>
            <Text style={styles.financialLabel}>Amount To Be Collected</Text>
            <Text style={styles.collectValue}>
              ₹{order.amount_to_collect.toLocaleString('en-IN')}
            </Text>
            <Text style={styles.financialHint}>Balance Collectible on Delivery</Text>
          </View>
        </View>

        {/* Specs Bento Card: Respective fields for Transportation vs Packers & Movers */}
        <View style={styles.specsCard}>
          <View style={styles.specsRow}>
            <View style={styles.specCell}>
              <Text style={styles.specLabel}>
                {isTransport ? 'Vehicle Selected' : 'Package'}
              </Text>
              <View style={styles.specPillValue}>
                <MaterialCommunityIcons
                  name={isTransport ? 'truck-fast-outline' : 'package-variant-closed'}
                  size={16}
                  color={Colors.brandBlue}
                />
                <Text style={styles.specValueText}>
                  {isTransport
                    ? order.vehicle_type || '14 Ft Truck'
                    : order.package_name || 'Standard'}
                </Text>
              </View>
            </View>

            <View style={styles.specCell}>
              <Text style={styles.specLabel}>
                {isTransport
                  ? order.vehicle_number
                    ? 'Vehicle Number'
                    : 'Total Volume'
                  : 'Packing Type'}
              </Text>
              <View style={styles.specPillValue}>
                <MaterialCommunityIcons
                  name={isTransport ? 'card-account-details-outline' : 'layers-outline'}
                  size={16}
                  color={Colors.indigoAccent}
                />
                <Text style={styles.specValueText}>
                  {isTransport
                    ? order.vehicle_number || `${order.total_volume_cft || 0} CFT`
                    : order.packing_type || order.service_category || 'Standard'}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.tripTimeBlock}>
            <Text style={styles.specLabel}>
              {isTransport ? 'Transportation Date & Time' : 'Shifting Date & Time'}
            </Text>
            <View style={styles.tripTimeValueBox}>
              <Ionicons
                name="time-outline"
                size={18}
                color={Colors.brandBlue}
              />
              <Text style={styles.tripTimeValueText}>
                {order.trip_datetime || order.shifting_date || 'TBD'}
                {order.delivery_date ? `  •  Delivery: ${order.delivery_date}` : ''}
              </Text>
            </View>
          </View>
        </View>

        {/* Visual Route Timeline Card (Pick-up Location, Pick-up Meta, Drop Location, Drop Meta) */}
        <RouteTimelineCard
          pickupAddress={order.pickup_address}
          pickupMeta={order.pickup_meta}
          dropAddress={order.drop_address}
          dropMeta={order.drop_meta}
          distanceKm={order.distance_km}
          isLongDistance={order.is_long_distance}
        />

        {/* Transportation: Loading & Unloading Contacts */}
        {isTransport && hasLoadingContacts && (
          <View style={styles.fareBreakdownCard}>
            <View style={styles.fareHeaderRow}>
              <Ionicons name="people-outline" size={20} color={Colors.brandBlue} />
              <Text style={styles.fareCardTitle}>
                Loading & Unloading Contacts
              </Text>
            </View>

            {(order.loading_contact?.name || order.loading_contact?.mobile) && (
              <View style={styles.fareRow}>
                <Text style={styles.fareRowLabel}>Loading Contact</Text>
                <Text style={styles.fareRowVal}>
                  {[order.loading_contact?.name, order.loading_contact?.mobile]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
            )}

            {(order.unloading_contact?.name || order.unloading_contact?.mobile) && (
              <View style={styles.fareRow}>
                <Text style={styles.fareRowLabel}>Unloading Contact</Text>
                <Text style={styles.fareRowVal}>
                  {[
                    order.unloading_contact?.name,
                    order.unloading_contact?.mobile,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* Packers & Movers (or if present): Inventory Items */}
        {(!isTransport || inventoryList.length > 0) && (
          <View style={styles.fareBreakdownCard}>
            <View style={styles.fareHeaderRow}>
              <MaterialCommunityIcons
                name="cube-outline"
                size={20}
                color={Colors.brandBlue}
              />
              <Text style={styles.fareCardTitle}>
                Inventory Items
                {order.total_volume_cft ? ` (${order.total_volume_cft} CFT)` : ''}
              </Text>
            </View>

            {!!order.survey_file_name && (
              <View style={styles.fareRow}>
                <Text style={styles.fareRowLabel}>Survey Sheet</Text>
                <Text style={styles.fareRowVal}>{order.survey_file_name}</Text>
              </View>
            )}

            {inventoryList.length === 0 ? (
              <Text style={styles.fareRowLabel}>No inventory items listed.</Text>
            ) : (
              inventoryList.map((item, idx) => (
                <View
                  key={`${item.item_id || item.material}-${idx}`}
                  style={styles.fareRow}
                >
                  <Text style={styles.fareRowLabel}>• {item.material}</Text>
                  <Text style={styles.fareRowVal}>Qty: {item.quantity}</Text>
                </View>
              ))
            )}
          </View>
        )}

        {/* Packers & Movers: Add-on Services */}
        {!isTransport && addonServices.length > 0 && (
          <View style={styles.fareBreakdownCard}>
            <View style={styles.fareHeaderRow}>
              <Ionicons
                name="sparkles-outline"
                size={20}
                color={Colors.brandBlue}
              />
              <Text style={styles.fareCardTitle}>Add-on Services</Text>
            </View>
            <View style={{ marginTop: 4, gap: 6 }}>
              {addonServices.map((addon, idx) => (
                <Text key={`${addon}-${idx}`} style={styles.fareRowLabel}>
                  • {addon}
                </Text>
              ))}
            </View>
          </View>
        )}

        {/* Lower Section: Fare Total & Partner Payout Breakdown */}
        <View style={styles.fareBreakdownCard}>
          <View style={styles.fareHeaderRow}>
            <MaterialCommunityIcons
              name="receipt-text-check-outline"
              size={20}
              color={Colors.brandBlue}
            />
            <Text style={styles.fareCardTitle}>
              {isTransport
                ? 'Fare Breakdown & Settlement'
                : 'Charges Breakdown & Settlement'}
            </Text>
          </View>

          {isTransport && ratePerKm > 0 && (
            <View style={styles.fareRow}>
              <Text style={styles.fareRowLabel}>
                Rate ({distanceKm} km × ₹{ratePerKm}/km)
              </Text>
              <Text style={styles.fareRowVal}>
                ₹{transportCharges.toLocaleString('en-IN')}
              </Text>
            </View>
          )}

          {!isTransport && packingCharges > 0 && (
            <View style={styles.fareRow}>
              <Text style={styles.fareRowLabel}>Packing Charges</Text>
              <Text style={styles.fareRowVal}>
                ₹{packingCharges.toLocaleString('en-IN')}
              </Text>
            </View>
          )}

          {!isTransport && materialCharges > 0 && (
            <View style={styles.fareRow}>
              <Text style={styles.fareRowLabel}>Material Charges</Text>
              <Text style={styles.fareRowVal}>
                ₹{materialCharges.toLocaleString('en-IN')}
              </Text>
            </View>
          )}

          {!isTransport && addonCharges > 0 && (
            <View style={styles.fareRow}>
              <Text style={styles.fareRowLabel}>Add-on Charges</Text>
              <Text style={styles.fareRowVal}>
                ₹{addonCharges.toLocaleString('en-IN')}
              </Text>
            </View>
          )}

          {!isTransport && transportCharges > 0 && (
            <View style={styles.fareRow}>
              <Text style={styles.fareRowLabel}>Transportation Charges</Text>
              <Text style={styles.fareRowVal}>
                ₹{transportCharges.toLocaleString('en-IN')}
              </Text>
            </View>
          )}

          <View style={styles.fareRow}>
            <Text style={styles.fareRowLabel}>Customer Collectible</Text>
            <Text style={styles.fareRowVal}>
              ₹{order.amount_to_collect.toLocaleString('en-IN')}
            </Text>
          </View>
          <View style={[styles.fareRow, styles.fareTotalRow]}>
            <Text style={styles.fareTotalLabel}>Final Partner Payout</Text>
            <Text style={styles.fareTotalVal}>
              ₹{finalPayoutAmount.toLocaleString('en-IN')}
            </Text>
          </View>
        </View>

        {/* Additional Instructions (if present in Order table) */}
        {!!order.additional_instructions && (
          <View style={styles.fareBreakdownCard}>
            <View style={styles.fareHeaderRow}>
              <Ionicons
                name="document-text-outline"
                size={20}
                color={Colors.brandBlue}
              />
              <Text style={styles.fareCardTitle}>Additional Instructions</Text>
            </View>
            <Text style={styles.fareRowLabel}>
              {order.additional_instructions}
            </Text>
          </View>
        )}

        {/* Cancellation / Rejection Reason (if present in Order table) */}
        {!!(order.cancellation_reason || order.rejection_reason) && (
          <View style={styles.fareBreakdownCard}>
            <View style={styles.fareHeaderRow}>
              <Ionicons
                name="alert-circle-outline"
                size={20}
                color={Colors.roseDark}
              />
              <Text style={[styles.fareCardTitle, { color: Colors.roseDark }]}>
                {order.cancellation_reason
                  ? 'Cancellation Reason'
                  : 'Rejection Reason'}
              </Text>
            </View>
            <Text style={styles.fareRowLabel}>
              {order.cancellation_reason || order.rejection_reason}
            </Text>
          </View>
        )}

        {order.status === 'Available' &&
          order.assignment_status !== 'ACCEPTED' && (
          <View style={styles.actionButtonsRow}>
            <TouchableOpacity
              style={styles.rejectOrderBtn}
              onPress={() => {
                setSelectedReason('Vehicle Unavailable');
                setCustomReason('');
                setShowRejectModal(true);
              }}
              activeOpacity={0.85}
            >
              <Ionicons
                name="close-circle-outline"
                size={18}
                color={Colors.roseDark}
              />
              <Text style={styles.rejectOrderBtnText}>Reject</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.acceptOrderBtn}
              onPress={handleAccept}
              disabled={accepting}
              activeOpacity={0.85}
            >
              <Ionicons
                name="checkmark-done-circle"
                size={18}
                color={Colors.white}
              />
              <Text style={styles.acceptOrderBtnText}>
                {accepting ? 'Accepting...' : 'Accept Order'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Reject Order with Reason Modal */}
      <Modal
        visible={showRejectModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRejectModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Reject Order</Text>
            <Text style={styles.modalSubtitle}>
              Select a reason for rejecting{' '}
              <Text style={{ fontWeight: '800', color: Colors.textPrimary }}>
                {order.booking_id}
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
                onPress={() => setShowRejectModal(false)}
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
  scrollContent: {
    padding: 18,
    paddingBottom: 38,
    gap: 14,
  },
  metaCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  metaTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  bookingIdCaption: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.7,
  },
  bookingIdCopyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 4,
  },
  bookingIdText: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  copyIconButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.brandBlueLight,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  copyBtnLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.brandBlue,
  },
  supervisorText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
    marginTop: 6,
  },
  completedOutlineBadge: {
    borderWidth: 1.5,
    borderColor: Colors.emerald,
    backgroundColor: Colors.emeraldLight,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
  },
  completedOutlineText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.emeraldDark,
  },
  amberUpdateBanner: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1.5,
    borderColor: Colors.amberBorder,
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    ...Shadows.card,
  },
  amberLeftRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  amberInfoCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.amberLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amberBannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  amberBannerSub: {
    fontSize: 11,
    color: Colors.amberDark,
    marginTop: 2,
  },
  viewDetailsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surface,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: Colors.amberBorder,
  },
  viewDetailsText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.brandBlue,
  },
  financialGrid: {
    flexDirection: 'row',
    gap: 12,
  },
  financialBox: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  quotedBox: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },
  financialLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  quotedValue: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.emeraldDark,
    marginTop: 6,
  },
  collectValue: {
    fontSize: 22,
    fontWeight: '900',
    color: Colors.textPrimary,
    marginTop: 6,
  },
  financialHint: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 4,
  },
  specsCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 14,
    ...Shadows.card,
  },
  specsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  specCell: {
    flex: 1,
  },
  specLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  specPillValue: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.brandBlueLight,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.brandBlueSoft,
  },
  specValueText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  tripTimeBlock: {
    paddingTop: 4,
  },
  tripTimeValueBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.brandBlueLight,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.brandBlueSoft,
  },
  tripTimeValueText: {
    fontSize: 14,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  fareBreakdownCard: {
    backgroundColor: Colors.surface,
    borderRadius: 18,
    padding: 18,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  fareHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
  },
  fareCardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  fareRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
  },
  fareRowLabel: {
    fontSize: 13,
    color: Colors.textSecondary,
    fontWeight: '600',
  },
  fareRowVal: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  fareTotalRow: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  fareTotalLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  fareTotalVal: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.emeraldDark,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 4,
  },
  rejectOrderBtn: {
    backgroundColor: Colors.roseLight,
    borderWidth: 1,
    borderColor: '#FECDD3',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  rejectOrderBtnText: {
    color: Colors.roseDark,
    fontSize: 14,
    fontWeight: '800',
  },
  acceptOrderBtn: {
    flex: 1,
    backgroundColor: Colors.emerald,
    borderRadius: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  acceptOrderBtnText: {
    color: Colors.white,
    fontSize: 14,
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
});
