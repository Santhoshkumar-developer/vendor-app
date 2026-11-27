import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  VendorProfile,
  AuthSession,
  Order,
  WalletTransaction,
  OrderModification,
} from '../types/models';
import {
  fetchAllSheetData,
  requestVendorOtp,
  verifyVendorOtp,
  refreshVendorSessionToken,
  acceptOrderInSheet,
  rejectOrderInSheet,
  SESSION_DURATION_MS,
} from '../services/sheetsApi';

const STORAGE_KEY_SESSION = '@packersolutions_auth_session_v1';
const STORAGE_KEY_VENDOR = '@packersolutions_vendor_profile_v1';
const STORAGE_KEY_API_URL = '@packersolutions_sheets_api_url_v1';

const EMPTY_VENDOR: VendorProfile = {
  vendor_id: '',
  mobile: '',
  name: '',
  legal_name: '',
  trade_name: '',
  active: false,
  tier: '',
  wallet_balance: 0,
  security_deposit_required: 0,
  security_deposit_paid: 0,
  support_phone: '+918000123456',
};

export interface AppState {
  // Auth & Session
  isInitialized: boolean;
  isAuthenticated: boolean;
  session: AuthSession | null;
  sessionStatusMessage: string;
  customApiUrl: string;

  // Data from Google Spreadsheet
  vendor: VendorProfile;
  orders: Order[];
  transactions: WalletTransaction[];
  modifications: Record<string, OrderModification>;
  dataSource: 'google_sheets_live';
  lastSyncedAt: string | null;
  isSyncing: boolean;
  syncError: string | null;
  adminNotification: {
    type: 'approved' | 'rejected';
    bookingId: string;
    message: string;
  } | null;

  // Actions
  dismissAdminNotification: () => void;
  initializeAndValidateSession: () => Promise<boolean>;
  setCustomApiUrl: (url: string) => Promise<void>;
  requestOtp: (mobile: string) => Promise<{ otp: string; message: string }>;
  verifyOtpAndSignIn: (mobile: string, otp: string) => Promise<void>;
  refreshSessionIfNeeded: () => Promise<boolean>;
  syncWithGoogleSheet: () => Promise<void>;
  acceptOrder: (bookingId: string) => Promise<void>;
  rejectOrder: (bookingId: string, reason: string) => Promise<void>;
  logout: () => Promise<void>;
  getOrderById: (bookingId: string) => Order | undefined;
  getModificationById: (bookingId: string) => OrderModification;
}

export const useAppStore = create<AppState>()((set, get) => ({
  isInitialized: false,
  isAuthenticated: false,
  session: null,
  sessionStatusMessage: 'Checking 24-hour partner session...',
  customApiUrl: '',

  vendor: EMPTY_VENDOR,
  orders: [],
  transactions: [],
  modifications: {},
  dataSource: 'google_sheets_live',
  lastSyncedAt: null,
  isSyncing: false,
  syncError: null,
  adminNotification: null,

  dismissAdminNotification: () => set({ adminNotification: null }),

  initializeAndValidateSession: async () => {
    try {
      const [rawSession, rawVendor, savedUrl] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEY_SESSION),
        AsyncStorage.getItem(STORAGE_KEY_VENDOR),
        AsyncStorage.getItem(STORAGE_KEY_API_URL),
      ]);

      const customApiUrl = savedUrl || '';
      set({ customApiUrl });

      if (!rawSession) {
        set({
          isInitialized: true,
          isAuthenticated: false,
          session: null,
          sessionStatusMessage: 'No active session found. Redirecting to login...',
        });
        return false;
      }

      const parsedSession: AuthSession = JSON.parse(rawSession);
      const parsedVendor: VendorProfile | null = rawVendor
        ? JSON.parse(rawVendor)
        : null;

      if (!parsedVendor?.mobile) {
        await AsyncStorage.multiRemove([
          STORAGE_KEY_SESSION,
          STORAGE_KEY_VENDOR,
        ]);
        set({
          isInitialized: true,
          isAuthenticated: false,
          session: null,
          vendor: EMPTY_VENDOR,
          sessionStatusMessage: 'No active session found. Redirecting to login...',
        });
        return false;
      }

      const now = Date.now();
      const ageMs = now - parsedSession.issuedAt;

      // Enforce 24-hour session validity window
      if (now < parsedSession.expiresAt && ageMs < SESSION_DURATION_MS) {
        set({
          sessionStatusMessage: 'Refreshing 24-hour session token...',
        });

        // Refresh the token on startup to keep the 24h rolling window fresh
        const refreshedSession = await refreshVendorSessionToken(
          parsedVendor.mobile,
          parsedSession.refreshToken,
          customApiUrl
        );

        await AsyncStorage.setItem(
          STORAGE_KEY_SESSION,
          JSON.stringify(refreshedSession)
        );

        set({
          session: refreshedSession,
          vendor: parsedVendor,
          isAuthenticated: true,
          isInitialized: true,
          sessionStatusMessage: '24h Session Verified & Token Refreshed',
        });

        // Trigger background sync with Google Spreadsheet
        get().syncWithGoogleSheet();
        return true;
      } else {
        // Session expired (> 24 hours)
        await AsyncStorage.multiRemove([
          STORAGE_KEY_SESSION,
          STORAGE_KEY_VENDOR,
        ]);
        set({
          isInitialized: true,
          isAuthenticated: false,
          session: null,
          sessionStatusMessage: '24-hour session expired. Please sign in again.',
        });
        return false;
      }
    } catch {
      set({
        isInitialized: true,
        isAuthenticated: false,
        session: null,
      });
      return false;
    }
  },

  setCustomApiUrl: async (url: string) => {
    const trimmed = url.trim();
    await AsyncStorage.setItem(STORAGE_KEY_API_URL, trimmed);
    set({ customApiUrl: trimmed });
    await get().syncWithGoogleSheet();
  },

  requestOtp: async (mobile: string) => {
    const { customApiUrl } = get();
    const res = await requestVendorOtp(mobile, customApiUrl);
    return { otp: res.otp, message: res.message };
  },

  verifyOtpAndSignIn: async (mobile: string, otp: string) => {
    const { customApiUrl } = get();
    const { vendor, session } = await verifyVendorOtp(
      mobile,
      otp,
      customApiUrl
    );

    await Promise.all([
      AsyncStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(session)),
      AsyncStorage.setItem(STORAGE_KEY_VENDOR, JSON.stringify(vendor)),
    ]);

    set({
      vendor,
      session,
      isAuthenticated: true,
      isInitialized: true,
    });

    await get().syncWithGoogleSheet();
  },

  refreshSessionIfNeeded: async () => {
    const { session, vendor, customApiUrl } = get();
    if (!session) return false;

    const now = Date.now();
    if (now >= session.expiresAt) {
      await get().logout();
      return false;
    }

    const refreshed = await refreshVendorSessionToken(
      vendor.mobile,
      session.refreshToken,
      customApiUrl
    );
    await AsyncStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(refreshed));
    set({ session: refreshed });
    return true;
  },

  syncWithGoogleSheet: async () => {
    const { vendor, customApiUrl, orders: previousOrders } = get();
    set({ isSyncing: true, syncError: null });
    try {
      const payload = await fetchAllSheetData(vendor.mobile, customApiUrl);
      await AsyncStorage.setItem(
        STORAGE_KEY_VENDOR,
        JSON.stringify(payload.vendor)
      );

      // Detect Admin approval or rejection transitions for previously ACCEPTED orders
      let detectedNotification = get().adminNotification;
      for (const prev of previousOrders) {
        if (prev.assignment_status === 'ACCEPTED') {
          const updated = payload.orders.find(
            o => o.booking_id === prev.booking_id
          );
          if (updated?.assignment_status === 'APPROVED_BY_ADMIN') {
            detectedNotification = {
              type: 'approved',
              bookingId: updated.booking_id,
              message: `Order ${updated.booking_id} has been approved by Admin and moved to Upcoming.`,
            };
            break;
          }
          if (updated?.assignment_status === 'REJECTED_BY_ADMIN') {
            detectedNotification = {
              type: 'rejected',
              bookingId: updated.booking_id,
              message: `Your request for Order ${updated.booking_id} was not approved by Admin.`,
            };
            break;
          }
        }
      }

      set({
        vendor: payload.vendor,
        orders: payload.orders,
        transactions: payload.transactions,
        modifications: payload.modifications,
        dataSource: payload.source,
        lastSyncedAt: payload.syncedAt,
        isSyncing: false,
        syncError: null,
        adminNotification: detectedNotification,
      });
    } catch {
      set({
        isSyncing: false,
        syncError: 'Failed to sync orders. Pull down to retry.',
      });
    }
  },

  logout: async () => {
    await AsyncStorage.multiRemove([STORAGE_KEY_SESSION, STORAGE_KEY_VENDOR]);
    set({
      isAuthenticated: false,
      session: null,
      vendor: EMPTY_VENDOR,
      orders: [],
      transactions: [],
      modifications: {},
      lastSyncedAt: null,
      syncError: null,
    });
  },

  acceptOrder: async (bookingId: string) => {
    const { vendor, customApiUrl, orders } = get();
    await acceptOrderInSheet(bookingId, vendor.vendor_id, customApiUrl);
    const acceptedAt = new Date().toISOString();
    // Move order from Available (OFFERED) -> Requested (ACCEPTED, awaiting Admin approval)
    const updatedOrders = orders.map(o =>
      o.booking_id === bookingId
        ? {
            ...o,
            status: 'Unassigned' as const,
            assignment_status: 'ACCEPTED' as const,
            accepted_at: acceptedAt,
            vendor_id: vendor.vendor_id,
          }
        : o
    );
    set({ orders: updatedOrders });
  },

  rejectOrder: async (bookingId: string, reason: string) => {
    const { vendor, customApiUrl, orders } = get();
    await rejectOrderInSheet(bookingId, vendor.vendor_id, reason, customApiUrl);
    const rejectedAt = new Date().toISOString();
    // Mark as REJECTED_BY_PARTNER so it is removed from this partner's Available list
    const updatedOrders = orders.map(o =>
      o.booking_id === bookingId
        ? {
            ...o,
            assignment_status: 'REJECTED_BY_PARTNER' as const,
            rejected_at: rejectedAt,
            rejection_reason: reason,
            reoffered: false,
          }
        : o
    );
    set({ orders: updatedOrders });
  },

  getOrderById: (bookingId: string) => {
    return get().orders.find(o => o.booking_id === bookingId);
  },

  getModificationById: (bookingId: string) => {
    return (
      get().modifications[bookingId] || {
        booking_id: bookingId,
        items: [],
        locations: [],
        addons: [],
        shiftingTime: [],
      }
    );
  },
}));
