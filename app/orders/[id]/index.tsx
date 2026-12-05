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
import { Colors, Shadows } from '../../../src/theme/colors';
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
 * Vendor Order Details Screen
 * Synced with admin-app's Order Details layout (Hero Summary, Customer Card,
 * Visual Route Timeline, Loading/Unloading Contacts, Inventory PDF & Items,
 * Schedule & Fare Breakdown) while preserving Accept & Reject actions as-is.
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
    'Out of Service Area',
    'Schedule Conflict',
    'Distance Too Far',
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

  const headerTitleMap: Record<string, string> = {
    Available: 'Available Order',
    Unassigned: 'Requested Order',
    Upcoming: 'Upcoming Order',
    Completed: 'Completed Order',
    Cancelled: 'Cancelled Order',
  };
  const headerTitle = headerTitleMap[order.status] || 'Order Details';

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
      // Ignore clipboard errors on unsupported environments
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getStatusStyle = () => {
    switch (order.status) {
      case 'Completed':
        return {
          bg: 'rgba(16, 185, 129, 0.22)',
          border: Colors.emerald,
          text: '#34D399',
        };
      case 'Upcoming':
        return {
          bg: 'rgba(217, 255, 38, 0.2)',
          border: Colors.electricLime,
          text: Colors.electricLime,
        };
      case 'Unassigned':
        return {
          bg: 'rgba(96, 165, 250, 0.22)',
          border: '#60A5FA',
          text: '#93C5FD',
        };
      case 'Cancelled':
        return {
          bg: 'rgba(244, 63, 94, 0.22)',
          border: Colors.rose,
          text: '#FDA4AF',
        };
      case 'Available':
      default:
        return {
          bg: Colors.electricLime,
          border: Colors.electricLime,
          text: Colors.electricLimeText,
        };
    }
  };

  const statusStyle = getStatusStyle();

  return (
    <View style={styles.screen}>
      <AppHeader
        title={headerTitle}
        subtitle={`${serviceName} • ${order.booking_id}`}
        showBack
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* ============================================================ */}
        {/* EXECUTIVE ROYAL BLUE HERO SUMMARY CARD                       */}
        {/* ============================================================ */}
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <View style={styles.heroLeft}>
              <Image
                source={
                  isTransport
                    ? AppImages.serviceTransport
                    : AppImages.servicePackers
                }
                style={styles.heroServiceThumb}
                resizeMode="cover"
              />
              <View style={{ flex: 1 }}>
                <TouchableOpacity
                  style={styles.copyIdRow}
                  onPress={handleCopyBookingId}
                  activeOpacity={0.75}
                >
                  <Text style={styles.heroBookingId}>{order.booking_id}</Text>
                  <View style={styles.copyPill}>
                    <Ionicons
                      name={copied ? 'checkmark' : 'copy-outline'}
                      size={11}
                      color={copied ? Colors.electricLime : '#CBD5E1'}
                    />
                    <Text
                      style={[
                        styles.copyPillText,
                        copied && { color: Colors.electricLime },
                      ]}
                    >
                      {copied ? 'Copied' : 'Copy'}
                    </Text>
                  </View>
                </TouchableOpacity>
                <Text style={styles.heroServiceName}>{serviceName}</Text>
              </View>
            </View>

            <View
              style={[
                styles.heroStatusPill,
                {
                  backgroundColor: statusStyle.bg,
                  borderColor: statusStyle.border,
                },
              ]}
            >
              <Text
                style={[styles.heroStatusText, { color: statusStyle.text }]}
              >
                {order.status}
              </Text>
            </View>
          </View>

          {/* 3-Column KPI Metrics inside Hero */}
          <View style={styles.heroMetricsRow}>
            <View style={styles.heroMetricItem}>
              <Text style={styles.heroMetricLabel}>PARTNER PAYOUT</Text>
              <Text
                style={[
                  styles.heroMetricValue,
                  { color: Colors.electricLime },
                ]}
              >
                ₹{finalPayoutAmount.toLocaleString('en-IN')}
              </Text>
            </View>
            <View style={styles.heroMetricDivider} />
            <View style={styles.heroMetricItem}>
              <Text style={styles.heroMetricLabel}>VOLUME</Text>
              <Text style={styles.heroMetricValue}>
                {order.total_volume_cft || 0} CFT
              </Text>
            </View>
            <View style={styles.heroMetricDivider} />
            <View style={styles.heroMetricItem}>
              <Text style={styles.heroMetricLabel}>DISTANCE</Text>
              <Text style={styles.heroMetricValue}>{distanceKm} km</Text>
            </View>
          </View>
        </View>

        {/* Update Notification Callout Banner (Links to Modification Screen) */}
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
                color={Colors.royalBlue}
              />
            </View>
          </TouchableOpacity>
        )}

        {/* ============================================================ */}
        {/* 1. CUSTOMER INFORMATION CARD                                 */}
        {/* ============================================================ */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardIconCircle}>
              <Ionicons name="person" size={14} color={Colors.royalBlue} />
            </View>
            <Text style={styles.cardHeaderTitle}>Customer Information</Text>
          </View>

          <View style={styles.customerProfileRow}>
            <View style={styles.customerAvatar}>
              <Text style={styles.customerAvatarText}>
                {getInitials(order.customer_name)}
              </Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.customerNameText}>
                {order.customer_name || 'Customer'}
              </Text>
              <TouchableOpacity
                style={styles.customerSubRow}
                disabled={!(order.customer_mobile || order.customer_phone)}
                onPress={() => {
                  const phone = order.customer_mobile || order.customer_phone;
                  if (phone) Linking.openURL(`tel:${phone}`);
                }}
              >
                <Ionicons
                  name="call-outline"
                  size={13}
                  color={Colors.royalBlue}
                />
                <Text style={styles.customerPhoneText}>
                  {order.customer_mobile ||
                    order.customer_phone ||
                    'Not provided'}
                </Text>
              </TouchableOpacity>
            </View>
            {!!order.customer_id && (
              <View style={styles.idBadge}>
                <Text style={styles.idBadgeText}>{order.customer_id}</Text>
              </View>
            )}
          </View>

          <View style={styles.supervisorBar}>
            <Text style={styles.supervisorLabel}>Supervisor</Text>
            <Text style={styles.supervisorVal}>
              {order.supervisor_name || 'Unassigned'}
            </Text>
          </View>
        </View>

        {/* ============================================================ */}
        {/* 2. VISUAL ROUTE TIMELINE (PICKUP -> DROP)                    */}
        {/* ============================================================ */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardIconCircle}>
              <Ionicons name="navigate" size={14} color={Colors.royalBlue} />
            </View>
            <Text style={styles.cardHeaderTitle}>Pickup & Drop Route</Text>
          </View>

          <View style={styles.timelineWrap}>
            {/* Pickup Node */}
            <View style={styles.timelineRow}>
              <View style={styles.timelineRail}>
                <View style={styles.pickupNodeOuter}>
                  <View style={styles.pickupNodeInner} />
                </View>
                <View style={styles.timelineLine} />
              </View>

              <View style={styles.timelineContent}>
                <Text style={styles.locationTag}>PICKUP LOCATION</Text>
                <Text style={styles.locationAddress}>
                  {order.pickup_address || 'Not provided'}
                </Text>
                <View style={styles.metaPillRow}>
                  <View style={styles.metaPill}>
                    <MaterialCommunityIcons
                      name="elevator-passenger-outline"
                      size={12}
                      color={Colors.textSecondary}
                    />
                    <Text style={styles.metaPillText}>
                      Lift: {pickupMeta.lift}
                    </Text>
                  </View>
                  <View style={styles.metaPill}>
                    <MaterialCommunityIcons
                      name="stairs"
                      size={12}
                      color={Colors.textSecondary}
                    />
                    <Text style={styles.metaPillText}>
                      Floor: {pickupMeta.floor}
                    </Text>
                  </View>
                  <View style={styles.metaPill}>
                    <Ionicons
                      name="car-outline"
                      size={12}
                      color={Colors.textSecondary}
                    />
                    <Text style={styles.metaPillText}>
                      {pickupMeta.parking}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Drop Node */}
            <View style={styles.timelineRow}>
              <View style={styles.timelineRail}>
                <View style={styles.dropNodeOuter}>
                  <View style={styles.dropNodeInner} />
                </View>
              </View>

              <View style={[styles.timelineContent, { paddingBottom: 0 }]}>
                <Text style={styles.locationTag}>DROP LOCATION</Text>
                <Text style={styles.locationAddress}>
                  {order.drop_address || 'Not provided'}
                </Text>
                <View style={styles.metaPillRow}>
                  <View style={styles.metaPill}>
                    <MaterialCommunityIcons
                      name="elevator-passenger-outline"
                      size={12}
                      color={Colors.textSecondary}
                    />
                    <Text style={styles.metaPillText}>
                      Lift: {dropMeta.lift}
                    </Text>
                  </View>
                  <View style={styles.metaPill}>
                    <MaterialCommunityIcons
                      name="stairs"
                      size={12}
                      color={Colors.textSecondary}
                    />
                    <Text style={styles.metaPillText}>
                      Floor: {dropMeta.floor}
                    </Text>
                  </View>
                  <View style={styles.metaPill}>
                    <Ionicons
                      name="car-outline"
                      size={12}
                      color={Colors.textSecondary}
                    />
                    <Text style={styles.metaPillText}>{dropMeta.parking}</Text>
                  </View>
                </View>
              </View>
            </View>
          </View>
        </View>

        {/* ============================================================ */}
        {/* 3A. LOADING & UNLOADING CONTACTS (TRANSPORTATION)            */}
        {/* ============================================================ */}
        {isTransport && hasLoadingContacts && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.cardIconCircle}>
                <Ionicons name="people" size={14} color={Colors.royalBlue} />
              </View>
              <Text style={styles.cardHeaderTitle}>
                Loading & Unloading Contacts
              </Text>
            </View>

            {(order.loading_contact?.name || order.loading_contact?.mobile) && (
              <View
                style={[
                  styles.infoRow,
                  !(
                    order.unloading_contact?.name ||
                    order.unloading_contact?.mobile
                  ) && { borderBottomWidth: 0 },
                ]}
              >
                <Text style={styles.infoLabel}>Loading Contact</Text>
                <Text style={styles.infoValue}>
                  {[order.loading_contact?.name, order.loading_contact?.mobile]
                    .filter(Boolean)
                    .join(' · ')}
                </Text>
              </View>
            )}

            {(order.unloading_contact?.name ||
              order.unloading_contact?.mobile) && (
              <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                <Text style={styles.infoLabel}>Unloading Contact</Text>
                <Text style={styles.infoValue}>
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

        {/* ============================================================ */}
        {/* 3B. INVENTORY PDF & ITEMS (SYNCED WITH ADMIN-APP)            */}
        {/* ============================================================ */}
        {(!isTransport ||
          inventoryList.length > 0 ||
          Boolean(order.inventory_pdf_url) ||
          Boolean(order.survey_file_name)) && (
          <View style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.cardHeader}>
                <View style={styles.cardIconCircle}>
                  <MaterialCommunityIcons
                    name="file-pdf-box"
                    size={15}
                    color={Colors.royalBlue}
                  />
                </View>
                <Text style={styles.cardHeaderTitle}>Inventory List</Text>
              </View>
              {(order.total_volume_cft || 0) > 0 && (
                <View style={styles.cftPill}>
                  <Text style={styles.cftPillText}>
                    {order.total_volume_cft} CFT
                  </Text>
                </View>
              )}
            </View>

            {(Boolean(order.inventory_pdf_url) ||
              Boolean(order.survey_file_name)) && (
              <View style={styles.inventoryPdfCard}>
                <View style={styles.inventoryPdfIconBox}>
                  <MaterialCommunityIcons
                    name="file-pdf-box"
                    size={24}
                    color="#DC2626"
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inventoryPdfName} numberOfLines={2}>
                    {order.survey_file_name || 'Inventory_List.pdf'}
                  </Text>
                  <Text style={styles.inventoryPdfMeta}>
                    {order.inventory_pdf_size
                      ? `${formatFileSize(order.inventory_pdf_size)} · `
                      : ''}
                    {order.inventory_pdf_url
                      ? 'Stored in Google Drive'
                      : 'Drive link unavailable'}
                  </Text>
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
                    <Ionicons
                      name="eye-outline"
                      size={14}
                      color={Colors.white}
                    />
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
              inventoryList.map((item, idx) => (
                <View
                  key={`${item.item_id || item.material}-${idx}`}
                  style={[
                    styles.infoRow,
                    idx === inventoryList.length - 1 && {
                      borderBottomWidth: 0,
                    },
                  ]}
                >
                  <Text style={styles.infoValueLeft}>{item.material}</Text>
                  <View style={styles.qtyChip}>
                    <Text style={styles.qtyBadgeText}>{item.quantity}</Text>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {/* ============================================================ */}
        {/* 4. SCHEDULE, VEHICLE/PACKING & FARE BREAKDOWN                */}
        {/* ============================================================ */}
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.cardIconCircle}>
              <Ionicons name="calendar" size={14} color={Colors.royalBlue} />
            </View>
            <Text style={styles.cardHeaderTitle}>
              {isTransport
                ? 'Schedule, Vehicle & Fare'
                : 'Schedule, Packing & Charges'}
            </Text>
          </View>

          {!isTransport && !!order.package_name && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Package</Text>
              <Text style={styles.infoValue}>{order.package_name}</Text>
            </View>
          )}

          {!isTransport &&
            !!order.service_category &&
            order.service_category !== 'Default' && (
              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Service Category</Text>
                <Text style={styles.infoValue}>{order.service_category}</Text>
              </View>
            )}

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>
              {isTransport
                ? 'Transportation Date & Time'
                : 'Shifting Date & Time'}
            </Text>
            <Text style={styles.infoValue}>
              {order.trip_datetime || order.shifting_date || 'TBD'}
            </Text>
          </View>

          {!!order.delivery_date && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Delivery Date</Text>
              <Text style={styles.infoValue}>{order.delivery_date}</Text>
            </View>
          )}

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>
              {isTransport ? 'Vehicle Selected' : 'Packing Type'}
            </Text>
            <View style={styles.packingBadge}>
              <Text style={styles.packingBadgeText}>
                {isTransport
                  ? order.vehicle_type || '14 Ft Truck'
                  : packingTypeLabel}
              </Text>
            </View>
          </View>

          {isTransport && !!order.vehicle_number && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Vehicle Number</Text>
              <Text style={styles.infoValue}>{order.vehicle_number}</Text>
            </View>
          )}

          {!isTransport && !!order.vehicle_type && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Vehicle Type</Text>
              <Text style={styles.infoValue}>{order.vehicle_type}</Text>
            </View>
          )}

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Distance</Text>
            <Text style={styles.infoValue}>{distanceKm} km</Text>
          </View>

          {isTransport && ratePerKm > 0 && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Rate per Km</Text>
              <Text style={styles.infoValue}>₹{ratePerKm}/km</Text>
            </View>
          )}

          {addonServices.length > 0 && (
            <View style={{ paddingVertical: 10 }}>
              <Text style={styles.subFieldLabel}>ADDONS</Text>
              <View style={styles.chipWrap}>
                {addonServices.map((addon, idx) => (
                  <View key={`${addon}-${idx}`} style={styles.packingBadge}>
                    <Text style={styles.packingBadgeText}>{addon}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {!isTransport && packingCharges > 0 && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Packing Charges</Text>
              <Text style={styles.infoValue}>
                ₹{packingCharges.toLocaleString('en-IN')}
              </Text>
            </View>
          )}

          {!isTransport && materialCharges > 0 && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Material Charges</Text>
              <Text style={styles.infoValue}>
                ₹{materialCharges.toLocaleString('en-IN')}
              </Text>
            </View>
          )}

          {addonCharges > 0 && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Add-on Charges</Text>
              <Text style={styles.infoValue}>
                ₹{addonCharges.toLocaleString('en-IN')}
              </Text>
            </View>
          )}

          {!isTransport && transportCharges > 0 && (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Transportation Charges</Text>
              <Text style={styles.infoValue}>
                ₹{transportCharges.toLocaleString('en-IN')}
              </Text>
            </View>
          )}

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Amount To Be Collected</Text>
            <Text style={styles.infoValue}>
              ₹{Number(order.amount_to_collect || 0).toLocaleString('en-IN')}
            </Text>
          </View>

          <View style={styles.totalChargeBox}>
            <View>
              <Text style={styles.totalChargeLabel}>
                {isTransport ? 'Total Partner Payout' : 'Final Partner Payout'}
              </Text>
              {isTransport && distanceKm > 0 && ratePerKm > 0 && (
                <Text style={styles.totalChargeFormula}>
                  {distanceKm} km × ₹{ratePerKm}/km
                </Text>
              )}
            </View>
            <Text style={styles.totalChargeAmount}>
              ₹{heroPrimaryAmount.toLocaleString('en-IN')}
            </Text>
          </View>
        </View>

        {/* Additional Instructions */}
        {!!order.additional_instructions && (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.cardIconCircle}>
                <Ionicons
                  name="document-text"
                  size={14}
                  color={Colors.royalBlue}
                />
              </View>
              <Text style={styles.cardHeaderTitle}>Additional Instructions</Text>
            </View>
            <Text style={styles.instructionsText}>
              {order.additional_instructions}
            </Text>
          </View>
        )}

        {/* Cancellation / Rejection Reason */}
        {!!(order.cancellation_reason || order.rejection_reason) && (
          <View style={[styles.card, styles.reasonCard]}>
            <View style={styles.cardHeader}>
              <View
                style={[
                  styles.cardIconCircle,
                  { backgroundColor: Colors.roseLight },
                ]}
              >
                <Ionicons
                  name="alert-circle"
                  size={14}
                  color={Colors.roseDark}
                />
              </View>
              <Text style={[styles.cardHeaderTitle, { color: Colors.roseDark }]}>
                {order.cancellation_reason
                  ? 'Cancellation Reason'
                  : 'Rejection Reason'}
              </Text>
            </View>
            <Text style={styles.instructionsText}>
              {order.cancellation_reason || order.rejection_reason}
            </Text>
          </View>
        )}

        {/* ============================================================ */}
        {/* ACCEPT / REJECT WORKFLOW (PRESERVED AS-IS)                   */}
        {/* ============================================================ */}
        {canAcceptOrReject && (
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
                color={Colors.electricLimeText}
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
    padding: 16,
    paddingBottom: 40,
    gap: 14,
  },
  notFoundBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  notFoundImage: {
    width: 140,
    height: 110,
    borderRadius: 18,
    marginBottom: 14,
  },
  notFoundTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  notFoundSub: {
    fontSize: 13,
    color: Colors.textSecondary,
    marginTop: 6,
    textAlign: 'center',
  },
  heroCard: {
    backgroundColor: Colors.royalBlue,
    borderRadius: 24,
    padding: 18,
    ...Shadows.elevated,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  heroLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroServiceThumb: {
    width: 52,
    height: 52,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  copyIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  heroBookingId: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.white,
    letterSpacing: -0.2,
  },
  copyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  copyPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#E2E8F0',
  },
  heroServiceName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#CBD5E1',
    marginTop: 3,
  },
  heroStatusPill: {
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  heroStatusText: {
    fontSize: 11,
    fontWeight: '900',
  },
  heroMetricsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(4, 30, 102, 0.65)',
    borderRadius: 16,
    paddingVertical: 12,
    paddingHorizontal: 10,
    marginTop: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
  },
  heroMetricItem: {
    flex: 1,
    alignItems: 'center',
  },
  heroMetricDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  heroMetricLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#93C5FD',
    letterSpacing: 0.7,
  },
  heroMetricValue: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.white,
    marginTop: 3,
  },
  amberUpdateBanner: {
    backgroundColor: Colors.amberLight,
    borderRadius: 16,
    padding: 13,
    borderWidth: 1,
    borderColor: Colors.amberBorder,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  amberLeftRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  amberInfoCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  amberBannerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.amberDark,
  },
  amberBannerSub: {
    fontSize: 11,
    color: '#92400E',
    marginTop: 1,
  },
  viewDetailsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.white,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  viewDetailsText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.royalBlue,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.border,
    ...Shadows.card,
  },
  reasonCard: {
    borderColor: '#FECDD3',
    backgroundColor: '#FFF5F6',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  cardIconCircle: {
    width: 28,
    height: 28,
    borderRadius: 10,
    backgroundColor: Colors.brandBlueLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderTitle: {
    fontSize: 15,
    fontWeight: '900',
    color: Colors.textPrimary,
  },
  customerProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  customerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: Colors.royalBlue,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customerAvatarText: {
    fontSize: 16,
    fontWeight: '900',
    color: Colors.electricLime,
  },
  customerNameText: {
    fontSize: 15,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  customerSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 3,
  },
  customerPhoneText: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.royalBlue,
  },
  idBadge: {
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 8,
  },
  idBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textSecondary,
  },
  supervisorBar: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Colors.borderSubtle,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  supervisorLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textMuted,
  },
  supervisorVal: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  timelineWrap: {
    paddingLeft: 2,
  },
  timelineRow: {
    flexDirection: 'row',
    gap: 12,
  },
  timelineRail: {
    alignItems: 'center',
    width: 18,
  },
  pickupNodeOuter: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.brandBlueLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.royalBlue,
  },
  pickupNodeInner: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.royalBlue,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: Colors.border,
    marginVertical: 4,
  },
  dropNodeOuter: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Colors.emeraldLight,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: Colors.emeraldDark,
  },
  dropNodeInner: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.emeraldDark,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 16,
  },
  locationTag: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.7,
    marginBottom: 3,
  },
  locationAddress: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
    lineHeight: 19,
  },
  metaPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  metaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.surfaceMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  metaPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: Colors.textSecondary,
  },
  cftPill: {
    backgroundColor: Colors.brandBlueLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  cftPillText: {
    fontSize: 11,
    fontWeight: '900',
    color: Colors.royalBlue,
  },
  inventoryPdfCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Colors.surfaceMuted,
    padding: 12,
    borderRadius: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  inventoryPdfIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inventoryPdfName: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
  },
  inventoryPdfMeta: {
    fontSize: 11,
    color: Colors.textMuted,
    marginTop: 2,
  },
  viewPdfBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.royalBlue,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 10,
  },
  viewPdfBtnText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.white,
  },
  emptyNote: {
    fontSize: 12,
    color: Colors.textMuted,
    fontStyle: 'italic',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderSubtle,
    gap: 12,
  },
  infoLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.textPrimary,
    textAlign: 'right',
    flexShrink: 1,
  },
  infoValueLeft: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
    flex: 1,
  },
  qtyChip: {
    backgroundColor: Colors.brandBlueLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  qtyBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.royalBlue,
  },
  packingBadge: {
    backgroundColor: Colors.brandBlueLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  packingBadgeText: {
    fontSize: 12,
    fontWeight: '800',
    color: Colors.royalBlue,
  },
  subFieldLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: Colors.textMuted,
    letterSpacing: 0.7,
    marginBottom: 8,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  totalChargeBox: {
    marginTop: 12,
    backgroundColor: Colors.royalBlue,
    borderRadius: 16,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalChargeLabel: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.white,
  },
  totalChargeFormula: {
    fontSize: 11,
    color: '#CBD5E1',
    marginTop: 2,
  },
  totalChargeAmount: {
    fontSize: 20,
    fontWeight: '900',
    color: Colors.electricLime,
  },
  instructionsText: {
    fontSize: 13,
    color: Colors.textSecondary,
    lineHeight: 19,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 4,
  },
  rejectOrderBtn: {
    flex: 1,
    backgroundColor: Colors.roseLight,
    borderWidth: 1.5,
    borderColor: '#FECDD3',
    borderRadius: 999,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  rejectOrderBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: Colors.roseDark,
  },
  acceptOrderBtn: {
    flex: 1.6,
    backgroundColor: Colors.electricLime,
    borderRadius: 999,
    paddingVertical: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    ...Shadows.card,
  },
  acceptOrderBtnText: {
    fontSize: 14,
    fontWeight: '900',
    color: Colors.electricLimeText,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(4, 30, 102, 0.55)',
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
    fontWeight: '900',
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
    borderRadius: 999,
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
    borderRadius: 999,
    backgroundColor: Colors.roseDark,
    alignItems: 'center',
  },
  modalConfirmRejectText: {
    fontSize: 13,
    fontWeight: '800',
    color: Colors.white,
  },
});
