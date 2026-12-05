export type OrderStatus =
  | 'Available'
  | 'Unassigned'
  | 'Upcoming'
  | 'Completed'
  | 'Cancelled';

export type OrderType = 'Transport' | 'PackersAndMovers';

export interface ContactPerson {
  name: string;
  mobile: string;
}

export interface MaterialToTake {
  item_id?: string;
  material: string;
  quantity: string;
}

export type OrderWorkflowStatus =
  | 'CREATED'
  | 'OPEN_FOR_ASSIGNMENT'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED';

export type PartnerAssignmentStatus =
  | 'OFFERED'
  | 'ACCEPTED'
  | 'REJECTED_BY_PARTNER'
  | 'APPROVED_BY_ADMIN'
  | 'REJECTED_BY_ADMIN'
  | 'EXPIRED'
  | 'WITHDRAWN';

export interface VendorProfile {
  vendor_id: string;
  mobile: string;
  name: string;
  legal_name: string;
  trade_name: string;
  active: boolean;
  tier: string;
  wallet_balance: number;
  security_deposit_required: number;
  security_deposit_paid: number;
  support_phone: string;
}

export interface AuthSession {
  accessToken: string;
  refreshToken: string;
  issuedAt: number;
  expiresAt: number; // issuedAt + 24 hours (86,400,000 ms)
}

export interface WalletTransaction {
  txn_id: string;
  vendor_id: string;
  title: string;
  reason_code: string;
  booking_ref: string;
  created_at: string;
  closing_balance: number;
  amount: number;
  type: 'Debited' | 'Credited';
}

export interface Order {
  booking_id: string;
  vendor_id: string;
  status: OrderStatus;
  trip_datetime: string;
  package_name: string;
  service_category: string;
  distance_km: number;
  is_long_distance: boolean;
  vendor_payout: number;
  quoted_amount: number;
  amount_to_collect: number;
  supervisor_name: string | null;
  pickup_address: string;
  pickup_city?: string;
  pickup_state?: string;
  pickup_pincode?: string;
  pickup_meta: string; // e.g., "1 | Lift Absent | 50 Meters"
  drop_address: string;
  drop_city?: string;
  drop_state?: string;
  drop_pincode?: string;
  drop_meta: string;   // e.g., "4 | Lift Absent | 50 Meters"
  has_modification: boolean;
  // Workflow & Partner Assignment fields
  order_status?: OrderWorkflowStatus;
  assignment_status?: PartnerAssignmentStatus;
  pickup_area?: string;
  drop_area?: string;
  vehicle_type?: string;
  additional_instructions?: string;
  customer_name?: string;
  customer_phone?: string;
  offered_at?: string;
  accepted_at?: string;
  rejected_at?: string;
  rejection_reason?: string;
  admin_reviewed_at?: string;
  expires_at?: string;
  reoffered?: boolean;

  // Dedicated Order Types & Enhanced Fields
  order_type?: OrderType;
  order_id?: string;
  customer_id?: string;
  customer_mobile?: string;
  shifting_date?: string;
  delivery_date?: string;
  total_volume_cft?: number;

  // Transport Specific
  vehicle_number?: string;
  loading_contact?: ContactPerson;
  unloading_contact?: ContactPerson;
  rate_per_km?: number;
  transport_charges?: number;

  // Packers & Movers Specific
  survey_file_name?: string;
  inventory_pdf_url?: string;
  inventory_pdf_drive_id?: string;
  inventory_pdf_folder_url?: string;
  inventory_pdf_size?: number;
  materials_to_take?: MaterialToTake[];
  packing_type?: string;
  addon_services?: string[];
  packing_charges?: number;
  addon_charges?: number;
  material_charges?: number;
  total_vendor_charges?: number;
  cancellation_reason?: string;
}

export interface ModifiedItemEntry {
  item: string;
  previousQty: number;
  updatedQty: number;
  changeType: string;
  modifiedAt?: string;
}

export interface ModifiedLocationEntry {
  field: string;
  previous: string;
  updated: string;
  modifiedAt?: string;
}

export interface ModifiedAddOnEntry {
  name: string;
  previous: string;
  updated: string;
  status: string;
  modifiedAt?: string;
}

export interface ModifiedShiftingTimeEntry {
  field: string;
  previous: string;
  updated: string;
  modifiedAt?: string;
}

export interface OrderModification {
  booking_id: string;
  items: ModifiedItemEntry[];
  locations: ModifiedLocationEntry[];
  addons: ModifiedAddOnEntry[];
  shiftingTime: ModifiedShiftingTimeEntry[];
}
