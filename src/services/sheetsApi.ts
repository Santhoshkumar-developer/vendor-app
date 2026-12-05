import {
  VendorProfile,
  WalletTransaction,
  Order,
  OrderModification,
  AuthSession,
  OrderWorkflowStatus,
  PartnerAssignmentStatus,
} from '../types/models';

export const SESSION_DURATION_MS = 24 * 60 * 60 * 1000; // 24 Hours

export interface SyncedBackendPayload {
  vendor: VendorProfile;
  orders: Order[];
  transactions: WalletTransaction[];
  modifications: Record<string, OrderModification>;
  source: 'google_sheets_live';
  syncedAt: string;
}

const DEFAULT_API_URL =
  process.env.EXPO_PUBLIC_GOOGLE_SHEETS_API_URL || '';

function requireApiUrl(customApiUrl?: string): string {
  const targetUrl = (customApiUrl || DEFAULT_API_URL).trim();
  if (!targetUrl) {
    throw new Error(
      'Google Sheets API URL is not configured. Set EXPO_PUBLIC_GOOGLE_SHEETS_API_URL in .env.'
    );
  }
  return targetUrl;
}

function normalizeVendorProfile(raw: any, fallbackMobile = ''): VendorProfile {
  return {
    vendor_id: String(raw?.vendor_id || ''),
    mobile: String(raw?.mobile || fallbackMobile).replace(/\D/g, ''),
    name: String(raw?.name || ''),
    legal_name: String(raw?.legal_name || raw?.name || ''),
    trade_name: String(raw?.trade_name || raw?.name || ''),
    active: normalizeAppSheetBoolean(raw?.active, false),
    tier: String(raw?.tier || 'Bronze Vendor'),
    wallet_balance: Number(raw?.wallet_balance ?? 0),
    security_deposit_required: Number(raw?.security_deposit_required ?? 0),
    security_deposit_paid: Number(raw?.security_deposit_paid ?? 0),
    support_phone: String(raw?.support_phone || '+918000123456'),
  };
}

function normalizeAppSheetBoolean(val: unknown, fallback = false): boolean {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'string') {
    const clean = val.trim().toLowerCase();
    if (clean === 'true' || clean === 'yes' || clean === 'y' || clean === '1') {
      return true;
    }
    if (clean === 'false' || clean === 'no' || clean === 'n' || clean === '0') {
      return false;
    }
  }
  return fallback;
}

function normalizeOrderStatus(val: unknown): Order['status'] {
  const str = String(val || '').trim();
  if (
    str === 'Available' ||
    str === 'Unassigned' ||
    str === 'Upcoming' ||
    str === 'Completed' ||
    str === 'Cancelled'
  ) {
    return str;
  }
  return 'Upcoming';
}

function parseJsonField<T>(val: unknown): T | undefined {
  if (val === null || val === undefined || val === '') return undefined;
  if (typeof val === 'object') return val as T;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return undefined;
    try {
      return JSON.parse(trimmed) as T;
    } catch {
      return undefined;
    }
  }
  return undefined;
}

function normalizeOrderType(raw: any): Order['order_type'] {
  const val = String(raw?.order_type || '').trim();
  if (val === 'Transport' || val === 'PackersAndMovers') return val;
  if (val.toLowerCase().includes('transport')) return 'Transport';
  if (val.toLowerCase().includes('packer')) return 'PackersAndMovers';
  const cat = String(raw?.service_category || '').trim().toLowerCase();
  if (cat.includes('transport')) return 'Transport';
  return 'PackersAndMovers';
}

function normalizeWorkflowStatus(
  val: unknown,
  legacyStatus: Order['status']
): OrderWorkflowStatus {
  const str = String(val || '').trim().toUpperCase();
  if (
    str === 'CREATED' ||
    str === 'OPEN_FOR_ASSIGNMENT' ||
    str === 'ASSIGNED' ||
    str === 'IN_PROGRESS' ||
    str === 'COMPLETED' ||
    str === 'CANCELLED'
  ) {
    return str;
  }
  if (legacyStatus === 'Completed') return 'COMPLETED';
  if (legacyStatus === 'Upcoming') return 'ASSIGNED';
  return 'OPEN_FOR_ASSIGNMENT';
}

function normalizeAssignmentStatus(
  val: unknown,
  legacyStatus: Order['status']
): PartnerAssignmentStatus {
  const str = String(val || '').trim().toUpperCase();
  if (
    str === 'OFFERED' ||
    str === 'ACCEPTED' ||
    str === 'REJECTED_BY_PARTNER' ||
    str === 'APPROVED_BY_ADMIN' ||
    str === 'REJECTED_BY_ADMIN' ||
    str === 'EXPIRED' ||
    str === 'WITHDRAWN'
  ) {
    return str;
  }
  if (legacyStatus === 'Available') return 'OFFERED';
  if (legacyStatus === 'Unassigned') return 'ACCEPTED';
  return 'APPROVED_BY_ADMIN';
}

function normalizeSheetOrder(raw: any): Order {
  const distanceKm = Number(raw?.distance_km ?? 0);
  const rawSupervisor = raw?.supervisor_name;
  const supervisorName =
    rawSupervisor === null ||
    rawSupervisor === undefined ||
    String(rawSupervisor).trim() === '' ||
    String(rawSupervisor).trim().toLowerCase() === 'null'
      ? null
      : String(rawSupervisor).trim();

  const legacyStatus = normalizeOrderStatus(raw?.status);
  const loadingContact = parseJsonField<Order['loading_contact']>(
    raw?.loading_contact ?? raw?.loading_contact_json
  );
  const unloadingContact = parseJsonField<Order['unloading_contact']>(
    raw?.unloading_contact ?? raw?.unloading_contact_json
  );
  const materialsToTake = parseJsonField<Order['materials_to_take']>(
    raw?.materials_to_take ?? raw?.materials_to_take_json
  );
  const addonServices = parseJsonField<string[]>(
    raw?.addon_services ?? raw?.addon_services_json
  );
  const customerMobile = raw?.customer_mobile
    ? String(raw.customer_mobile)
    : raw?.customer_phone
    ? String(raw.customer_phone)
    : undefined;

  return {
    booking_id: String(raw?.booking_id || ''),
    vendor_id: String(raw?.vendor_id || ''),
    status: legacyStatus,
    trip_datetime: String(raw?.trip_datetime || ''),
    package_name: String(raw?.package_name || ''),
    service_category: String(raw?.service_category || 'Default'),
    distance_km: distanceKm,
    is_long_distance: normalizeAppSheetBoolean(
      raw?.is_long_distance,
      distanceKm >= 50
    ),
    vendor_payout: Number(raw?.vendor_payout ?? 0),
    quoted_amount: Number(raw?.quoted_amount ?? 0),
    amount_to_collect: Number(raw?.amount_to_collect ?? 0),
    supervisor_name: supervisorName,
    pickup_address: String(raw?.pickup_address || ''),
    pickup_city: raw?.pickup_city ? String(raw.pickup_city) : undefined,
    pickup_state: raw?.pickup_state ? String(raw.pickup_state) : undefined,
    pickup_pincode: raw?.pickup_pincode ? String(raw.pickup_pincode) : undefined,
    pickup_meta: String(raw?.pickup_meta || ''),
    drop_address: String(raw?.drop_address || ''),
    drop_city: raw?.drop_city ? String(raw.drop_city) : undefined,
    drop_state: raw?.drop_state ? String(raw.drop_state) : undefined,
    drop_pincode: raw?.drop_pincode ? String(raw.drop_pincode) : undefined,
    drop_meta: String(raw?.drop_meta || ''),
    has_modification: normalizeAppSheetBoolean(raw?.has_modification, false),
    order_status: normalizeWorkflowStatus(raw?.order_status, legacyStatus),
    assignment_status: normalizeAssignmentStatus(
      raw?.assignment_status,
      legacyStatus
    ),
    pickup_area: raw?.pickup_area ? String(raw.pickup_area) : undefined,
    drop_area: raw?.drop_area ? String(raw.drop_area) : undefined,
    vehicle_type: raw?.vehicle_type ? String(raw.vehicle_type) : undefined,
    additional_instructions: raw?.additional_instructions
      ? String(raw.additional_instructions)
      : undefined,
    customer_name: raw?.customer_name ? String(raw.customer_name) : undefined,
    customer_phone: customerMobile,
    customer_mobile: customerMobile,
    offered_at: raw?.offered_at ? String(raw.offered_at) : undefined,
    accepted_at: raw?.accepted_at ? String(raw.accepted_at) : undefined,
    rejected_at: raw?.rejected_at ? String(raw.rejected_at) : undefined,
    rejection_reason: raw?.rejection_reason
      ? String(raw.rejection_reason)
      : undefined,
    admin_reviewed_at: raw?.admin_reviewed_at
      ? String(raw.admin_reviewed_at)
      : undefined,
    expires_at: raw?.expires_at ? String(raw.expires_at) : undefined,
    reoffered: normalizeAppSheetBoolean(raw?.reoffered, false),

    // Dedicated Order Types & Enhanced Fields
    order_type: normalizeOrderType(raw),
    order_id: raw?.order_id ? String(raw.order_id) : undefined,
    customer_id: raw?.customer_id ? String(raw.customer_id) : undefined,
    shifting_date: raw?.shifting_date ? String(raw.shifting_date) : undefined,
    delivery_date: raw?.delivery_date ? String(raw.delivery_date) : undefined,
    total_volume_cft:
      raw?.total_volume_cft !== undefined && raw?.total_volume_cft !== ''
        ? Number(raw.total_volume_cft)
        : undefined,

    // Transport Specific
    vehicle_number: raw?.vehicle_number
      ? String(raw.vehicle_number)
      : undefined,
    loading_contact: loadingContact,
    unloading_contact: unloadingContact,
    rate_per_km:
      raw?.rate_per_km !== undefined && raw?.rate_per_km !== ''
        ? Number(raw.rate_per_km)
        : undefined,
    transport_charges:
      raw?.transport_charges !== undefined && raw?.transport_charges !== ''
        ? Number(raw.transport_charges)
        : undefined,

    // Packers & Movers Specific
    survey_file_name: raw?.survey_file_name
      ? String(raw.survey_file_name)
      : undefined,
    inventory_pdf_url: raw?.inventory_pdf_url
      ? String(raw.inventory_pdf_url)
      : undefined,
    inventory_pdf_drive_id: raw?.inventory_pdf_drive_id
      ? String(raw.inventory_pdf_drive_id)
      : undefined,
    inventory_pdf_folder_url: raw?.inventory_pdf_folder_url
      ? String(raw.inventory_pdf_folder_url)
      : undefined,
    inventory_pdf_size:
      raw?.inventory_pdf_size !== undefined && raw?.inventory_pdf_size !== ''
        ? Number(raw.inventory_pdf_size)
        : undefined,
    materials_to_take: Array.isArray(materialsToTake)
      ? materialsToTake
      : undefined,
    packing_type: raw?.packing_type ? String(raw.packing_type) : undefined,
    addon_services: Array.isArray(addonServices) ? addonServices : undefined,
    packing_charges:
      raw?.packing_charges !== undefined && raw?.packing_charges !== ''
        ? Number(raw.packing_charges)
        : undefined,
    addon_charges:
      raw?.addon_charges !== undefined && raw?.addon_charges !== ''
        ? Number(raw.addon_charges)
        : undefined,
    material_charges:
      raw?.material_charges !== undefined && raw?.material_charges !== ''
        ? Number(raw.material_charges)
        : undefined,
    total_vendor_charges:
      raw?.total_vendor_charges !== undefined &&
      raw?.total_vendor_charges !== ''
        ? Number(raw.total_vendor_charges)
        : undefined,
    cancellation_reason: raw?.cancellation_reason
      ? String(raw.cancellation_reason)
      : undefined,
  };
}

function normalizeSheetTransaction(raw: any): WalletTransaction {
  return {
    txn_id: String(raw?.txn_id || ''),
    vendor_id: String(raw?.vendor_id || ''),
    title: String(raw?.title || ''),
    reason_code: String(raw?.reason_code || ''),
    booking_ref: String(raw?.booking_ref || ''),
    created_at: String(raw?.created_at || ''),
    closing_balance: Number(raw?.closing_balance ?? 0),
    amount: Number(raw?.amount ?? 0),
    type: String(raw?.type).trim() === 'Credited' ? 'Credited' : 'Debited',
  };
}

/**
 * Fetches all Vendor, Order, Wallet Transaction, and Modification data from the
 * live Google Spreadsheet Web App API.
 */
export async function fetchAllSheetData(
  mobile: string,
  customApiUrl?: string
): Promise<SyncedBackendPayload> {
  const targetUrl = requireApiUrl(customApiUrl);
  const cleanMobile = mobile.replace(/\D/g, '');
  if (!cleanMobile) {
    throw new Error('Partner mobile number is required to sync data.');
  }

  const separator = targetUrl.includes('?') ? '&' : '?';
  const url = `${targetUrl}${separator}action=allData&mobile=${encodeURIComponent(
    cleanMobile
  )}`;
  const response = await fetch(url, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });

  if (!response.ok) {
    throw new Error(`Failed to fetch data from server (HTTP ${response.status}).`);
  }

  const json = await response.json();
  if (!json || !json.success) {
    throw new Error(json?.error || 'Backend returned an unsuccessful response.');
  }
  if (!json.vendor) {
    throw new Error(`No registered vendor found for mobile +91 ${cleanMobile}.`);
  }

  const parsedMods: Record<string, OrderModification> = {};
  if (Array.isArray(json.modifications)) {
    json.modifications.forEach((m: any) => {
      if (!m?.booking_id) return;
      try {
        parsedMods[m.booking_id] = {
          booking_id: String(m.booking_id),
          items:
            typeof m.items_json === 'string'
              ? JSON.parse(m.items_json)
              : m.items_json || [],
          locations:
            typeof m.locations_json === 'string'
              ? JSON.parse(m.locations_json)
              : m.locations_json || [],
          addons:
            typeof m.addons_json === 'string'
              ? JSON.parse(m.addons_json)
              : m.addons_json || [],
          shiftingTime:
            typeof m.shifting_time_json === 'string'
              ? JSON.parse(m.shifting_time_json)
              : m.shifting_time_json || [],
        };
      } catch {
        parsedMods[m.booking_id] = {
          booking_id: String(m.booking_id),
          items: [],
          locations: [],
          addons: [],
          shiftingTime: [],
        };
      }
    });
  }

  const vendor = normalizeVendorProfile(json.vendor, cleanMobile);
  const allOrders: Order[] = Array.isArray(json.orders)
    ? json.orders.map(normalizeSheetOrder)
    : [];
  const allTransactions: WalletTransaction[] = Array.isArray(json.transactions)
    ? json.transactions.map(normalizeSheetTransaction)
    : [];

  // Keep orders assigned to this vendor plus open/offered orders available to claim
  const vendorOrders = allOrders.filter(
    o =>
      o.vendor_id === vendor.vendor_id ||
      !o.vendor_id ||
      o.status === 'Available' ||
      o.assignment_status === 'OFFERED'
  );
  const vendorTransactions = allTransactions.filter(
    t => t.vendor_id === vendor.vendor_id
  );

  return {
    vendor,
    orders: vendorOrders,
    transactions: vendorTransactions,
    modifications: parsedMods,
    source: 'google_sheets_live',
    syncedAt: json.syncedAt || new Date().toISOString(),
  };
}

/**
 * Requests a 4-digit OTP for the vendor mobile number from Google Apps Script.
 */
export async function requestVendorOtp(
  mobile: string,
  customApiUrl?: string
): Promise<{ success: boolean; otp: string; message: string }> {
  const cleanMobile = mobile.replace(/\D/g, '');
  if (cleanMobile.length !== 10) {
    throw new Error('Please enter a valid 10-digit registered mobile number.');
  }

  const targetUrl = requireApiUrl(customApiUrl);
  const response = await fetch(targetUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action: 'requestOtp', mobile: cleanMobile }),
  });

  if (!response.ok) {
    throw new Error(`Unable to request OTP (HTTP ${response.status}).`);
  }

  const data = await response.json();
  if (!data?.success || !data?.otp) {
    throw new Error(data?.error || 'Unable to generate OTP for this mobile number.');
  }

  return {
    success: true,
    otp: String(data.otp),
    message: data.message || 'OTP sent via Google Sheet Auth Service',
  };
}

/**
 * Verifies the 4-digit OTP against Google Apps Script and issues a 24-Hour AuthSession.
 */
export async function verifyVendorOtp(
  mobile: string,
  otp: string,
  customApiUrl?: string
): Promise<{ vendor: VendorProfile; session: AuthSession }> {
  const cleanMobile = mobile.replace(/\D/g, '');
  if (otp.length !== 4) {
    throw new Error('Invalid 4-digit OTP.');
  }

  const targetUrl = requireApiUrl(customApiUrl);
  const response = await fetch(targetUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'verifyOtp',
      mobile: cleanMobile,
      otp,
    }),
  });

  if (!response.ok) {
    throw new Error(`OTP verification failed (HTTP ${response.status}).`);
  }

  const data = await response.json();
  if (!data?.success || !data?.session || !data?.vendor) {
    throw new Error(data?.error || 'Invalid 4-digit OTP.');
  }

  return {
    vendor: normalizeVendorProfile(data.vendor, cleanMobile),
    session: data.session,
  };
}

/**
 * Refreshes the 24-hour session token via Google Apps Script.
 */
export async function refreshVendorSessionToken(
  mobile: string,
  refreshToken: string,
  customApiUrl?: string
): Promise<AuthSession> {
  const targetUrl = requireApiUrl(customApiUrl);
  const response = await fetch(targetUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'refreshToken',
      mobile: mobile.replace(/\D/g, ''),
      refreshToken,
    }),
  });

  if (!response.ok) {
    throw new Error(`Session refresh failed (HTTP ${response.status}).`);
  }

  const data = await response.json();
  if (!data?.success || !data?.session) {
    throw new Error(data?.error || 'Session expired. Please sign in again.');
  }

  return data.session;
}

/**
 * Accepts an Available (OFFERED) order for the vendor, updating its assignment_status
 * to 'ACCEPTED' (Waiting for Admin Approval) in Google Sheets.
 */
export async function acceptOrderInSheet(
  bookingId: string,
  vendorId: string,
  customApiUrl?: string
): Promise<{ success: boolean }> {
  const targetUrl = requireApiUrl(customApiUrl);
  const response = await fetch(targetUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'acceptOrder',
      booking_id: bookingId,
      vendor_id: vendorId,
      assignment_status: 'ACCEPTED',
      accepted_at: new Date().toISOString(),
    }),
  });

  if (!response.ok) {
    throw new Error(`Failed to accept order (HTTP ${response.status}).`);
  }

  const data = await response.json();
  if (!data?.success) {
    throw new Error(data?.error || 'Failed to accept order in Google Sheets.');
  }

  return { success: true };
}

/**
 * Rejects an offered order with a reason, updating its assignment_status to
 * 'REJECTED_BY_PARTNER' with timestamp so Admin is notified and order can be reassigned.
 */
export async function rejectOrderInSheet(
  bookingId: string,
  vendorId: string,
  reason: string,
  customApiUrl?: string
): Promise<{ success: boolean }> {
  const targetUrl = requireApiUrl(customApiUrl);
  const response = await fetch(targetUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'rejectOrder',
      booking_id: bookingId,
      vendor_id: vendorId,
      reason,
      assignment_status: 'REJECTED_BY_PARTNER',
      rejected_at: new Date().toISOString(),
    }),
  });

  if (!response.ok) {
    throw new Error(`Failed to reject order (HTTP ${response.status}).`);
  }

  const data = await response.json();
  if (!data?.success) {
    throw new Error(data?.error || 'Failed to reject order in Google Sheets.');
  }

  return { success: true };
}
