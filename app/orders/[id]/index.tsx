import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
  TextInput,
  Alert,
  Linking,
  Image,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { AppHeader } from '../../../src/components/AppHeader';
import { useAppStore } from '../../../src/store/authStore';
import { Colors } from '../../../src/theme/colors';
import { AppImages } from '../../../src/constants/images';

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function parseLocationMeta(meta?: string) {
  if (!meta) return { floor: '0', lift: 'Yes', parking: '0 Meters' };
  const parts = meta.split('|').map(p => p.trim());
  const floor = parts[0]?.replace(/^Floor\s*/i, '') || '0';
  const liftStr = (parts[1] || '').toLowerCase();
  const lift =
    liftStr.includes('absent') || liftStr.includes('no') ? 'No' : 'Yes';
  const parking = parts[2] || '0 Meters';
  return { floor, lift, parking };
}

function getInitials(name?: string): string {
  if (!name) return 'C';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

/**
 * Order Details Screen
 * Blinkit Partner App style matching Stitch `order_details/code.html`
 * Synced with admin-app fields + sticky bottom Accept/Reject & Reject Reason Modal.
 */
export default function OrderDetailsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const getOrderById = useAppStore(state => state.getOrderById);
  const acceptOrder = useAppStore(state => state.acceptOrder);
  const rejectOrder = useAppStore(state => state.rejectOrder);

  const bookingId = Array.isArray(id) ? id[0] : id || '';
  const order = getOrderById(bookingId);

  const [copied, setCopied] = useState(false);
  const [accepting, setAccepting] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [selectedReason, setSelectedReason] = useState('Vehicle Unavailable');
  const [customReason, setCustomReason] = useState('');
  const [rejecting, setRejecting] = useState(false);

  const REJECT_REASONS = [
    'Vehicle Unavailable',
    'Rate Too Low',
    'Route Too Far',
    'Schedule Conflict',
    'Other',
  ];

  if (!order) {
    return (
      <View style={styles.screen}>
        <AppHeader title="Order Not Found" showBack />
        <View style={styles.notFoundBox}>
          <Image
            source={AppImages.emptyDispatch}
            style={styles.notFoundImage}
            resizeMode="cover"
          />
          <Text style={styles.notFoundTitle}>Order Not Found</Text>
          <Text style={styles.notFoundSub}>
            Booking ID "{bookingId}" could not be found.
          </Text>
        </View>
      </View>
    );
  }

  const isTransport = order.order_type === 'Transport';
  const serviceName = isTransport ? 'Transportation' : 'Packers and Movers';
  const pickupMeta = parseLocationMeta(order.pickup_meta);
  const dropMeta = parseLocationMeta(order.drop_meta);

  const distanceKm = order.distance_km || 0;
  const ratePerKm = order.rate_per_km || 0;
  const transportCharges =
    order.transport_charges ||
    (distanceKm > 0 && ratePerKm > 0
      ? Math.round(distanceKm * ratePerKm)
      : isTransport
        ? order.vendor_payout || order.quoted_amount || 0
        : 0);

  const packingCharges = order.packing_charges || 0;
  const materialCharges = order.material_charges || 0;
  const addonCharges = order.addon_charges || 0;
  const itemizedPackersTotal =
    packingCharges +
    materialCharges +
    addonCharges +
    (order.transport_charges || 0);
  const packersTotalCharges =
    order.total_vendor_charges ||
    (itemizedPackersTotal > 0 ? itemizedPackersTotal : 0) ||
    order.vendor_payout ||
    order.quoted_amount ||
    0;
  const heroPrimaryAmount = isTransport ? transportCharges : packersTotalCharges;
  const finalPayoutAmount =
    order.total_vendor_charges || order.vendor_payout || transportCharges || 0;

  const packingTypeLabel = order.packing_type || 'Standard';
  const inventoryList = order.materials_to_take || [];
  const addonServices = order.addon_services || [];
  const hasLoadingContacts = Boolean(
    order.loading_contact?.name ||
      order.loading_contact?.mobile ||
      order.unloading_contact?.name ||
      order.unloading_contact?.mobile
  );

  const canAcceptOrReject =
    (order.status === 'Available' || order.assignment_status === 'OFFERED') &&
    order.assignment_status !== 'ACCEPTED' &&
    order.assignment_status !== 'APPROVED_BY_ADMIN';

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
    } catch {
      // Ignore clipboard errors
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getStatusStyle = () => {
    switch (order.status) {
      case 'Completed':
        return { bg: Colors.successContainer, text: Colors.onSuccessContainer };
      case 'Upcoming':
        return { bg: Colors.successContainer, text: Colors.onSuccessContainer };
      case 'Unassigned':
        return { bg: Colors.warningContainer, text: Colors.onWarningContainer };
      case 'Cancelled':
        return { bg: Colors.dangerContainer, text: Colors.onDangerContainer };
      case 'Available':
      default:
        return { bg: Colors.primary, text: Colors.onPrimary };
    }
  };

  const statusStyle = getStatusStyle();

  return (
    <View style={styles.screen}>
      <AppHeader title="Order Details" showBack />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          canAcceptOrReject && { paddingBottom: 104 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Dark Charcoal Hero Summary Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <TouchableOpacity
              style={styles.copyBookingBtn}
              onPress={handleCopyBookingId}
              activeOpacity={0.75}
            >
              <Text style={styles.monoBookingId}>#{order.booking_id}</Text>
              <Ionicons
                name={copied ? 'checkmark' : 'copy-outline'}
                size={14}
                color={Colors.primary}
              />
              {copied && <Text style={styles.copiedText}>Copied</Text>}
            </TouchableOpacity>

            <View style={styles.heroBadgeCluster}>
              <View style={styles.serviceTypePill}>
                <Text style={styles.serviceTypeText}>{serviceName}</Text>
              </View>
              <View
                style={[styles.heroStatusPill, { backgroundColor: statusStyle.bg }]}
              >
                <Text style={[styles.heroStatusText, { color: statusStyle.text }]}>
                  {order.status === 'Available' ? 'Offer Open' : order.status}
                </Text>
              </View>
            </View>
          </View>

          {/* 3-Column KPI Strip */}
          <View style={styles.kpiStrip}>
            <View style={styles.kpiCell}>
              <Text style={styles.kpiLabel}>Partner Payout</Text>
              <Text style={[styles.kpiValue, { color: Colors.primary }]}>
                ₹{finalPayoutAmount.toLocaleString('en-IN')}
              </Text>
            </View>
            <View style={styles.kpiDivider} />
            <View style={styles.kpiCell}>
              <Text style={styles.kpiLabel}>Volume</Text>
              <Text style={styles.kpiValue}>
                {order.total_volume_cft || 0} CFT
              </Text>
            </View>
            <View style={styles.kpiDivider} />
            <View style={styles.kpiCell}>
              <Text style={styles.kpiLabel}>Distance</Text>
              <Text style={styles.kpiValue}>{distanceKm} km</Text>
            </View>
          </View>
        </View>

        <View style={styles.cardsBody}>
          {/* Modification Callout Banner */}
          {order.has_modification && (
            <TouchableOpacity
              style={styles.modBanner}
              onPress={() =>
                router.push(`/orders/${order.booking_id}/modification`)
              }
              activeOpacity={0.85}
            >
              <Ionicons
                name="information-circle"
                size={20}
                color={Colors.warning}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.modBannerTitle}>
                  Order details have been updated
                </Text>
                <Text style={styles.modBannerSub}>
                  Tap to view inventory, location or schedule changes
                </Text>
              </View>
              <Ionicons
                name="arrow-forward"
                size={16}
                color={Colors.onWarningContainer}
              />
            </TouchableOpacity>
          )}

          {/* Customer Information Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Customer Information</Text>
            <View style={styles.customerRow}>
              <View style={styles.customerLeft}>
                <View style={styles.customerAvatar}>
                  <Text style={styles.customerAvatarText}>
                    {getInitials(order.customer_name)}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.customerName} numberOfLines={1}>
                    {order.customer_name || 'Customer'}
                  </Text>
                  <Text style={styles.supervisorSub} numberOfLines={1}>
                    Supervisor: {order.supervisor_name || 'Unassigned'}
                  </Text>
                </View>
              </View>

              {Boolean(order.customer_mobile || order.customer_phone) && (
                <TouchableOpacity
                  style={styles.callPillBtn}
                  onPress={() => {
                    const phone = order.customer_mobile || order.customer_phone;
                    if (phone) Linking.openURL(`tel:${phone}`);
                  }}
                  activeOpacity={0.85}
                >
                  <Ionicons
                    name="call"
                    size={15}
                    color={Colors.onSuccessContainer}
                  />
                  <Text style={styles.callPillText}>Call</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Visual Pickup & Drop Route Timeline */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Pickup & Drop Route</Text>

            <View style={styles.timelineWrap}>
              {/* Pickup Node */}
              <View style={styles.timelineRow}>
                <View style={styles.timelineRail}>
                  <View style={styles.pickupDot} />
                  <View style={styles.timelineConnector} />
                </View>
                <View style={styles.timelineContent}>
                  <Text style={[styles.nodeTag, { color: Colors.success }]}>
                    PICKUP LOCATION
                  </Text>
                  <Text style={styles.nodeAddress}>
                    {order.pickup_address || 'Not provided'}
                  </Text>
                  <View style={styles.accessChipsRow}>
                    <View style={styles.accessChip}>
                      <Text style={styles.accessChipText}>
                        Floor: {pickupMeta.floor}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.accessChip,
                        pickupMeta.lift === 'Yes'
                          ? styles.accessChipGreen
                          : styles.accessChipRed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.accessChipText,
                          pickupMeta.lift === 'Yes'
                            ? { color: Colors.onSuccessContainer }
                            : { color: Colors.onDangerContainer },
                        ]}
                      >
                        Lift: {pickupMeta.lift}
                      </Text>
                    </View>
                    <View style={styles.accessChip}>
                      <Text style={styles.accessChipText}>
                        Parking: {pickupMeta.parking}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              {/* Drop Node */}
              <View style={styles.timelineRow}>
                <View style={styles.timelineRail}>
                  <View style={styles.dropDot} />
                </View>
                <View style={[styles.timelineContent, { paddingBottom: 0 }]}>
                  <Text style={[styles.nodeTag, { color: Colors.danger }]}>
                    DROP LOCATION
                  </Text>
                  <Text style={styles.nodeAddress}>
                    {order.drop_address || 'Not provided'}
                  </Text>
                  <View style={styles.accessChipsRow}>
                    <View style={styles.accessChip}>
                      <Text style={styles.accessChipText}>
                        Floor: {dropMeta.floor}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.accessChip,
                        dropMeta.lift === 'Yes'
                          ? styles.accessChipGreen
                          : styles.accessChipRed,
                      ]}
                    >
                      <Text
                        style={[
                          styles.accessChipText,
                          dropMeta.lift === 'Yes'
                            ? { color: Colors.onSuccessContainer }
                            : { color: Colors.onDangerContainer },
                        ]}
                      >
                        Lift: {dropMeta.lift}
                      </Text>
                    </View>
                    <View style={styles.accessChip}>
                      <Text style={styles.accessChipText}>
                        Parking: {dropMeta.parking}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            </View>
          </View>

          {/* Loading & Unloading Contacts (Transportation) */}
          {isTransport && hasLoadingContacts && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Loading & Unloading Contacts</Text>
              {(order.loading_contact?.name ||
                order.loading_contact?.mobile) && (
                <View style={styles.contactBox}>
                  <View>
                    <Text style={styles.contactRole}>Loading Point Contact</Text>
                    <Text style={styles.contactName}>
                      {order.loading_contact?.name || 'Contact'}
                    </Text>
                  </View>
                  {Boolean(order.loading_contact?.mobile) && (
                    <TouchableOpacity
                      onPress={() =>
                        Linking.openURL(`tel:${order.loading_contact!.mobile}`)
                      }
                    >
                      <Text style={styles.contactPhone}>
                        {order.loading_contact?.mobile}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

              {(order.unloading_contact?.name ||
                order.unloading_contact?.mobile) && (
                <View style={styles.contactBox}>
                  <View>
                    <Text style={styles.contactRole}>
                      Unloading Point Contact
                    </Text>
                    <Text style={styles.contactName}>
                      {order.unloading_contact?.name || 'Contact'}
                    </Text>
                  </View>
                  {Boolean(order.unloading_contact?.mobile) && (
                    <TouchableOpacity
                      onPress={() =>
                        Linking.openURL(`tel:${order.unloading_contact!.mobile}`)
                      }
                    >
                      <Text style={styles.contactPhone}>
                        {order.unloading_contact?.mobile}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          )}

          {/* Inventory & Survey PDF Card */}
          {(!isTransport ||
            inventoryList.length > 0 ||
            Boolean(order.inventory_pdf_url) ||
            Boolean(order.survey_file_name)) && (
            <View style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.cardTitle}>Inventory & Survey PDF</Text>
                {(order.total_volume_cft || 0) > 0 && (
                  <View style={styles.cftPill}>
                    <Text style={styles.cftPillText}>
                      {order.total_volume_cft} CFT Total
                    </Text>
                  </View>
                )}
              </View>

              {(Boolean(order.inventory_pdf_url) ||
                Boolean(order.survey_file_name)) && (
                <View style={styles.pdfBox}>
                  <View style={styles.pdfLeft}>
                    <MaterialCommunityIcons
                      name="file-pdf-box"
                      size={26}
                      color={Colors.coralRed}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pdfName} numberOfLines={1}>
                        {order.survey_file_name || 'Inventory_List.pdf'}
                      </Text>
                      <Text style={styles.pdfMeta}>
                        {order.inventory_pdf_size
                          ? `${formatFileSize(order.inventory_pdf_size)} · `
                          : ''}
                        {order.inventory_pdf_url
                          ? 'Verified Survey'
                          : 'Drive link unavailable'}
                      </Text>
                    </View>
                  </View>
                  {Boolean(order.inventory_pdf_url) && (
                    <TouchableOpacity
                      style={styles.viewPdfBtn}
                      onPress={async () => {
                        try {
                          await Linking.openURL(order.inventory_pdf_url!);
                        } catch {
                          Alert.alert(
                            'Cannot Open PDF',
                            'Unable to open the Google Drive PDF link.'
                          );
                        }
                      }}
                      activeOpacity={0.85}
                    >
                      <Text style={styles.viewPdfBtnText}>View PDF</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

              {inventoryList.length === 0 &&
              !order.inventory_pdf_url &&
              !order.survey_file_name ? (
                <Text style={styles.emptyNote}>
                  No inventory PDF or items listed.
                </Text>
              ) : (
                <View style={styles.inventoryGrid}>
                  {inventoryList.map((item, idx) => (
                    <View
                      key={`${item.item_id || item.material}-${idx}`}
                      style={styles.inventoryChipBox}
                    >
                      <Text style={styles.inventoryItemName} numberOfLines={1}>
                        {item.material}
                      </Text>
                      <Text style={styles.inventoryItemQty}>
                        {item.quantity}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          {/* Schedule, Vehicle & Fare Card */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>
              {isTransport
                ? 'Schedule, Vehicle & Fare'
                : 'Schedule, Packing & Charges'}
            </Text>

            <View style={styles.specTwoCol}>
              <View style={styles.specCol}>
                <Text style={styles.specLabel}>
                  {isTransport ? 'Trip Date & Time' : 'Shifting Date & Time'}
                </Text>
                <Text style={styles.specValue}>
                  {order.trip_datetime || order.shifting_date || 'TBD'}
                </Text>
              </View>
              <View style={styles.specCol}>
                <Text style={styles.specLabel}>
                  {isTransport ? 'Vehicle Spec' : 'Packing Type'}
                </Text>
                <Text style={styles.specValue}>
                  {isTransport
                    ? order.vehicle_type || '14 Ft Truck'
                    : packingTypeLabel}
                </Text>
              </View>
            </View>

            {addonServices.length > 0 && (
              <View style={styles.addonsWrap}>
                {addonServices.map((addon, idx) => (
                  <View key={`${addon}-${idx}`} style={styles.addonChip}>
                    <Text style={styles.addonChipText}>{addon}</Text>
                  </View>
                ))}
              </View>
            )}

            <View style={styles.fareRows}>
              {!isTransport && !!order.package_name && (
                <View style={styles.fareRow}>
                  <Text style={styles.fareLabel}>Package</Text>
                  <Text style={styles.fareVal}>{order.package_name}</Text>
                </View>
              )}
              {isTransport && !!order.vehicle_number && (
                <View style={styles.fareRow}>
                  <Text style={styles.fareLabel}>Vehicle Number</Text>
                  <Text style={styles.fareVal}>{order.vehicle_number}</Text>
                </View>
              )}
              {isTransport && ratePerKm > 0 && (
                <View style={styles.fareRow}>
                  <Text style={styles.fareLabel}>
                    Base Freight ({distanceKm} km × ₹{ratePerKm})
                  </Text>
                  <Text style={styles.fareVal}>
                    ₹{transportCharges.toLocaleString('en-IN')}
                  </Text>
                </View>
              )}
              {!isTransport && packingCharges > 0 && (
                <View style={styles.fareRow}>
                  <Text style={styles.fareLabel}>Packing Charges</Text>
                  <Text style={styles.fareVal}>
                    ₹{packingCharges.toLocaleString('en-IN')}
                  </Text>
                </View>
              )}
              {!isTransport && materialCharges > 0 && (
                <View style={styles.fareRow}>
                  <Text style={styles.fareLabel}>Material Charges</Text>
                  <Text style={styles.fareVal}>
                    ₹{materialCharges.toLocaleString('en-IN')}
                  </Text>
                </View>
              )}
              {addonCharges > 0 && (
                <View style={styles.fareRow}>
                  <Text style={styles.fareLabel}>Add-on Charges</Text>
                  <Text style={styles.fareVal}>
                    ₹{addonCharges.toLocaleString('en-IN')}
                  </Text>
                </View>
              )}
              <View style={styles.fareRow}>
                <Text style={styles.fareLabel}>Customer Collectible</Text>
                <Text style={styles.fareVal}>
                  ₹{Number(order.amount_to_collect || 0).toLocaleString('en-IN')}
                </Text>
              </View>
            </View>

            <View style={styles.finalPayoutBox}>
              <Text style={styles.finalPayoutLabel}>Final Partner Payout</Text>
              <Text style={styles.finalPayoutVal}>
                ₹{heroPrimaryAmount.toLocaleString('en-IN')}
              </Text>
            </View>
          </View>

          {/* Additional Instructions */}
          {!!order.additional_instructions && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Additional Instructions</Text>
              <Text style={styles.instructionsText}>
                {order.additional_instructions}
              </Text>
            </View>
          )}

          {/* Cancellation / Rejection Reason */}
          {!!(order.cancellation_reason || order.rejection_reason) && (
            <View style={[styles.card, styles.reasonAlertCard]}>
              <Text style={[styles.cardTitle, { color: Colors.danger }]}>
                {order.cancellation_reason
                  ? 'Cancellation Reason'
                  : 'Rejection Reason'}
              </Text>
              <Text style={styles.instructionsText}>
                {order.cancellation_reason || order.rejection_reason}
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      {/* Sticky Bottom Action Bar (Accept / Reject) */}
      {canAcceptOrReject && (
        <View style={styles.stickyFooter}>
          <TouchableOpacity
            style={styles.rejectBtn}
            onPress={() => {
              setSelectedReason('Vehicle Unavailable');
              setCustomReason('');
              setShowRejectModal(true);
            }}
            activeOpacity={0.85}
          >
            <Text style={styles.rejectBtnText}>Reject</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.acceptBtn}
            onPress={handleAccept}
            disabled={accepting}
            activeOpacity={0.85}
          >
            <Ionicons
              name="checkmark-circle"
              size={18}
              color={Colors.onSuccess}
            />
            <Text style={styles.acceptBtnText}>
              {accepting ? 'Accepting...' : 'Accept Order'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Reject Reason Bottom-Sheet Modal */}
      <Modal
        visible={showRejectModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowRejectModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Reject Order?</Text>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setShowRejectModal(false)}
              >
                <Ionicons name="close" size={18} color={Colors.onSurface} />
              </TouchableOpacity>
            </View>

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
              placeholder="Optional notes for Admin dispatch..."
              placeholderTextColor={Colors.onSurfaceMuted}
              multiline
            />

            <TouchableOpacity
              style={styles.confirmRejectBtn}
              onPress={handleConfirmReject}
              disabled={rejecting}
              activeOpacity={0.85}
            >
              <Text style={styles.confirmRejectText}>
                {rejecting ? 'Rejecting...' : 'Confirm Rejection'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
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
  notFoundBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  notFoundImage: {
    width: 120,
    height: 96,
    borderRadius: 12,
    marginBottom: 12,
  },
  notFoundTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.onSurface,
  },
  notFoundSub: {
    fontSize: 13,
    color: Colors.onSurfaceMuted,
    marginTop: 6,
    textAlign: 'center',
  },
  heroCard: {
    backgroundColor: Colors.darkSurface,
    paddingHorizontal: 16,
    paddingBottom: 20,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    gap: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  copyBookingBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.darkSurfaceElevated,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  monoBookingId: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.onDarkSurface,
    fontVariant: ['tabular-nums'],
  },
  copiedText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.primary,
  },
  heroBadgeCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  serviceTypePill: {
    backgroundColor: Colors.darkSurfaceElevated,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  serviceTypeText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.onDarkSurfaceMuted,
  },
  heroStatusPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroStatusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  kpiStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.darkSurfaceElevated,
    borderRadius: 16,
    padding: 12,
  },
  kpiCell: {
    flex: 1,
    gap: 3,
    paddingHorizontal: 6,
  },
  kpiDivider: {
    width: 1,
    height: 30,
    backgroundColor: Colors.darkSurface,
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.onDarkSurfaceMuted,
  },
  kpiValue: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.onDarkSurface,
    fontVariant: ['tabular-nums'],
  },
  cardsBody: {
    padding: 16,
    gap: 14,
  },
  modBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.warningContainer,
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.warningAccent,
  },
  modBannerTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.onWarningContainer,
  },
  modBannerSub: {
    fontSize: 11,
    color: Colors.warning,
    marginTop: 2,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.outline,
    gap: 12,
  },
  reasonAlertCard: {
    backgroundColor: Colors.dangerContainer,
    borderColor: Colors.coralRed,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.onSurface,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  customerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  customerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.darkSurface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customerAvatarText: {
    fontSize: 14,
    fontWeight: '700',
    color: Colors.primary,
  },
  customerName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.onSurface,
  },
  supervisorSub: {
    fontSize: 12,
    color: Colors.onSurfaceMuted,
    marginTop: 2,
  },
  callPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.successContainer,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  callPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.onSuccessContainer,
  },
  timelineWrap: {
    gap: 4,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timelineRail: {
    alignItems: 'center',
    paddingTop: 4,
    width: 16,
  },
  pickupDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.success,
  },
  timelineConnector: {
    width: 2,
    flex: 1,
    backgroundColor: Colors.outlineStrong,
    marginVertical: 4,
  },
  dropDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: Colors.coralRed,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 16,
    gap: 6,
  },
  nodeTag: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
  nodeAddress: {
    fontSize: 14,
    color: Colors.onSurface,
    lineHeight: 20,
  },
  accessChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  accessChip: {
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  accessChipGreen: {
    backgroundColor: Colors.successContainer,
  },
  accessChipRed: {
    backgroundColor: Colors.dangerContainer,
  },
  accessChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.onSurface,
  },
  contactBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: Colors.canvas,
    padding: 12,
    borderRadius: 12,
  },
  contactRole: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.onSurfaceMuted,
  },
  contactName: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.onSurface,
    marginTop: 2,
  },
  contactPhone: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.onSurface,
    textDecorationLine: 'underline',
    fontVariant: ['tabular-nums'],
  },
  cftPill: {
    backgroundColor: Colors.darkSurface,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  cftPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.primary,
    fontVariant: ['tabular-nums'],
  },
  pdfBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    backgroundColor: Colors.canvas,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.outline,
  },
  pdfLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  pdfName: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.onSurface,
  },
  pdfMeta: {
    fontSize: 11,
    color: Colors.onSurfaceMuted,
    marginTop: 2,
  },
  viewPdfBtn: {
    backgroundColor: Colors.darkSurface,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  viewPdfBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.onDarkSurface,
  },
  emptyNote: {
    fontSize: 12,
    color: Colors.onSurfaceMuted,
  },
  inventoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  inventoryChipBox: {
    width: '48.6%',
    backgroundColor: Colors.canvas,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  inventoryItemName: {
    fontSize: 12,
    color: Colors.onSurfaceMuted,
    flex: 1,
  },
  inventoryItemQty: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  specTwoCol: {
    flexDirection: 'row',
    gap: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.outline,
  },
  specCol: {
    flex: 1,
    gap: 3,
  },
  specLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.onSurfaceMuted,
  },
  specValue: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.onSurface,
  },
  addonsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  addonChip: {
    backgroundColor: Colors.surfaceSubtle,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  addonChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: Colors.onSurface,
  },
  fareRows: {
    gap: 8,
  },
  fareRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  fareLabel: {
    fontSize: 14,
    color: Colors.onSurfaceMuted,
  },
  fareVal: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.onSurface,
    fontVariant: ['tabular-nums'],
  },
  finalPayoutBox: {
    backgroundColor: Colors.primarySoft,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  finalPayoutLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.onPrimarySoft,
  },
  finalPayoutVal: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.onPrimarySoft,
    fontVariant: ['tabular-nums'],
  },
  instructionsText: {
    fontSize: 13,
    color: Colors.onSurfaceMuted,
    lineHeight: 20,
  },
  stickyFooter: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.outline,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    gap: 12,
  },
  rejectBtn: {
    flex: 1,
    backgroundColor: Colors.dangerContainer,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rejectBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.onDangerContainer,
  },
  acceptBtn: {
    flex: 2,
    backgroundColor: Colors.success,
    borderRadius: 999,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  acceptBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.onSuccess,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(24, 24, 27, 0.7)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    gap: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.onSurface,
  },
  modalCloseBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.surfaceSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reasonChipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  reasonChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: Colors.surfaceSubtle,
  },
  reasonChipActive: {
    backgroundColor: Colors.darkSurface,
  },
  reasonChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.onSurface,
  },
  reasonChipTextActive: {
    color: Colors.onDarkSurface,
  },
  reasonInput: {
    backgroundColor: Colors.canvas,
    borderWidth: 1,
    borderColor: Colors.outlineStrong,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: Colors.onSurface,
    minHeight: 68,
    textAlignVertical: 'top',
  },
  confirmRejectBtn: {
    backgroundColor: Colors.danger,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
  },
  confirmRejectText: {
    fontSize: 14,
    fontWeight: '600',
    color: Colors.onDanger,
  },
});
