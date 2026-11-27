/**
 * ============================================================================
 * PACKERSOLUTIONS ADMIN & PARTNER PORTAL - GOOGLE SHEETS BACKEND API
 * ============================================================================
 * Supports:
 * 1. PackerSolutions Admin App (`e:\admin-app`):
 *    - 5-Stage Partner Onboarding & Lifecycle Workflow (Business Details,
 *      Documents, Admin Verification, Admin Approval, Partner Activation)
 *    - Full CRUD for Orders, OrderModifications, Wallet Ledger (`Transactions`),
 *      and Users with Roles (`Admins`).
 * 2. PackerSolutions Partner App (`e:\vendor-app`):
 *    - 10-Digit Mobile + 4-Digit Auto-OTP verification against `Vendors` tab.
 *    - Real-time orders, modifications & wallet sync.
 *
 * How to deploy to Google Apps Script:
 * 1. Open your Google Spreadsheet (or create a new one at https://sheets.new).
 * 2. Go to Extensions -> Apps Script.
 * 3. Replace all code in `Code.gs` with the contents of this file.
 * 4. In the toolbar function dropdown, select `setupPackerSolutionsDatabase` and click Run.
 *    (If you have an existing sheet with data, you can run `upgradeVendorsSchema` to safely
 *    append new onboarding columns without disturbing existing rows).
 * 5. Click Deploy -> New deployment -> Web app:
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 6. Copy the Web App URL into the Admin App & Partner App settings (or `.env`).
 * ============================================================================
 */

const SHEET_ADMINS = 'Admins';
const SHEET_VENDORS = 'Vendors';
const SHEET_TRANSACTIONS = 'Transactions';
const SHEET_ORDERS = 'Orders';
const SHEET_MOD_ENTRIES = 'ModificationEntries';
const SHEET_MODIFICATIONS = 'OrderModifications';

const VENDOR_HEADERS = [
  'vendor_id',
  'mobile',
  'name',
  'legal_name',
  'trade_name',
  'active',
  'tier',
  'wallet_balance',
  'security_deposit_required',
  'security_deposit_paid',
  'support_phone',
  'last_otp',
  'refresh_token',
  'token_expires_at',
  'owner_name',
  'business_type',
  'registered_address',
  'operating_locations',
  'vehicle_types',
  'crew_capacity',
  'service_types',
  'documents_json',
  'onboarding_status',
  'admin_notes',
  'correction_remarks',
  'reviewed_by',
  'reviewed_at',
  'is_activated',
];

/**
 * 1-Click Database Initializer & Migration Tool.
 * Creates/upgrades all 6 tabs and initializes sample Admins, Orders, Transactions,
 * and multi-stage Vendors (`Approved`, `Pending Verification`, `Correction Requested`, `Rejected`).
 */
function setupPackerSolutionsDatabase() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  // 1. Setup Admins Sheet
  let adminsSheet = getOrCreateSheet(ss, SHEET_ADMINS, [
    'admin_id',
    'email',
    'mobile',
    'name',
    'role',
    'active',
    'created_at',
  ]);

  if (adminsSheet.getLastRow() === 1) {
    const nowIso = new Date().toISOString();
    let ownerEmail = 'admin@packersolutions.in';
    try {
      const activeUserEmail = Session.getActiveUser().getEmail();
      if (activeUserEmail) ownerEmail = activeUserEmail;
    } catch (e) {}

    const sampleAdmins = [
      ['ADM001', ownerEmail, '9876543210', 'Rajesh Kumar (Owner)', 'Super Admin', true, nowIso],
      ['ADM002', 'dispatch@packersolutions.in', '9876543211', 'Anita Sharma', 'Dispatch Manager', true, nowIso],
      ['ADM003', 'finance@packersolutions.in', '9876543212', 'Vikram Menon', 'Finance Admin', true, nowIso],
    ];
    sampleAdmins.forEach(r => adminsSheet.appendRow(r));
  }

  // 2. Setup Vendors Sheet with full 5-stage onboarding fields
  let vendorsSheet = getOrCreateSheet(ss, SHEET_VENDORS, VENDOR_HEADERS);
  upgradeVendorsSchema(ss);

  if (vendorsSheet.getLastRow() === 1) {
    const tokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

    const sampleVendors = [
      // VND001: Approved & Active
      [
        'VND001',
        '6092455237',
        'Karuneswaran K',
        'Karuneswaran',
        'KKM P&M (MB)',
        true,
        'Bronze Vendor',
        -38922,
        30000,
        5000,
        '+918000123456',
        '4829',
        'rt_initial_seed_token_vnd001',
        tokenExpiry,
        'Karuneswaran K',
        'Sole Proprietorship',
        '142/3 Cross Cut Road, Gandhipuram, Coimbatore - 641012',
        JSON.stringify(['Coimbatore', 'Tiruppur', 'Salem']),
        JSON.stringify(['Tata Ace / 1 Ton', '14ft Eicher / Canter']),
        6,
        JSON.stringify(['Home Relocation', 'Office Shifting', 'Packing & Unpacking']),
        JSON.stringify([
          { id: 'DOC-001-ID', category: 'identity', title: 'Aadhaar Card', docNumber: 'XXXX-XXXX-8821', fileName: 'aadhaar_karuneswaran.pdf', status: 'Verified', uploadedAt: '2026-06-12T14:20:00.000Z' },
          { id: 'DOC-001-BIZ', category: 'business', title: 'GSTIN Certificate', docNumber: '33AABCK1234F1Z8', fileName: 'gst_kkm.pdf', status: 'Verified', uploadedAt: '2026-06-12T14:25:00.000Z' },
          { id: 'DOC-001-VEH', category: 'vehicle', title: 'Commercial Vehicle RC Book', docNumber: 'TN-38-BZ-4109', fileName: 'rc_tn38bz4109.pdf', status: 'Verified', uploadedAt: '2026-06-12T14:30:00.000Z' }
        ]),
        'Approved',
        'All KYC identity, business GST and commercial vehicle documents verified.',
        '',
        'Kavitha R (Super Admin)',
        '2026-06-15T10:00:00.000Z',
        true
      ],
      // VND002: Pending Verification
      [
        'VND002',
        '9842211098',
        'Muruganathan S',
        'Muruganathan Subramanian',
        'Sri Murugan Logistics',
        false,
        'Silver Vendor',
        14500,
        30000,
        30000,
        '+918000123456',
        '7314',
        'rt_initial_seed_token_vnd002',
        tokenExpiry,
        'Muruganathan Subramanian',
        'Partnership',
        '58 Salem Main Road, Near Bypass, Namakkal - 637001',
        JSON.stringify(['Salem', 'Coimbatore', 'Erode']),
        JSON.stringify(['Pickup / 1.5 Ton', '14ft Eicher / Canter']),
        5,
        JSON.stringify(['Home Relocation', 'Vehicle Transport']),
        JSON.stringify([
          { id: 'DOC-002-ID', category: 'identity', title: 'PAN Card', docNumber: 'ABCPS8812K', fileName: 'pan_muruganathan.pdf', status: 'Pending', uploadedAt: '2026-07-20T09:15:00.000Z' },
          { id: 'DOC-002-BIZ', category: 'business', title: 'MSME Certificate', docNumber: 'UDYAM-TN-28-0019283', fileName: 'udyam_srimurugan.pdf', status: 'Pending', uploadedAt: '2026-07-20T09:20:00.000Z' }
        ]),
        'Pending Verification',
        'Awaiting Admin document audit & vehicle inspection.',
        '',
        '',
        '',
        false
      ],
      // VND003: Correction Requested
      [
        'VND003',
        '9443322110',
        'Senthil Nathan',
        'Senthil Nathan R',
        'Coimbatore Express Movers',
        false,
        'Gold Vendor',
        28400,
        30000,
        20000,
        '+918000123456',
        '5920',
        'rt_initial_seed_token_vnd003',
        tokenExpiry,
        'Senthil Nathan R',
        'Sole Proprietorship',
        '22 Avinashi Road, Peelamedu, Coimbatore - 641004',
        JSON.stringify(['Coimbatore', 'Madurai']),
        JSON.stringify(['Tata Ace / 1 Ton']),
        4,
        JSON.stringify(['Home Relocation', 'Intercity Moving']),
        JSON.stringify([
          { id: 'DOC-003-ID', category: 'identity', title: 'Aadhaar Card', docNumber: 'XXXX-XXXX-4412', fileName: 'aadhaar_senthil.pdf', status: 'Verified', uploadedAt: '2026-07-21T11:00:00.000Z' },
          { id: 'DOC-003-VEH', category: 'vehicle', title: 'Goods Carrier Insurance', docNumber: 'NIA-8829104', fileName: 'old_insurance.pdf', status: 'Correction Needed', uploadedAt: '2026-07-21T11:10:00.000Z', remarks: 'Expired policy submitted. Upload renewal.' }
        ]),
        'Correction Requested',
        '',
        'Commercial vehicle insurance policy expired. Please upload current valid 2026-2027 renewal.',
        'Kavitha R (Super Admin)',
        '2026-07-22T16:40:00.000Z',
        false
      ]
    ];

    sampleVendors.forEach(r => vendorsSheet.appendRow(r));
  }

  // 3. Setup Transactions Sheet
  let txnSheet = getOrCreateSheet(ss, SHEET_TRANSACTIONS, [
    'txn_id',
    'vendor_id',
    'title',
    'reason_code',
    'booking_ref',
    'created_at',
    'closing_balance',
    'amount',
    'type',
  ]);

  if (txnSheet.getLastRow() === 1) {
    const sampleTxns = [
      ['TXN6181', 'VND001', 'VendorPenalty for PNM09918077_Delay/App not used_6181 Created', 'Delay / App not used', 'PNM09918077', 'Sun 26 Jul 2026 10:32 pm', -38922, -500, 'Debited'],
      ['TXN6201', 'VND001', 'VendorPenalty for PNM05556127_Delay/App not used_6201 Created', 'Delay / App not used', 'PNM05556127', 'Sun 26 Jul 2026 08:15 pm', -38422, -400, 'Debited'],
      ['TXN6203', 'VND001', 'VendorPenalty for PNM01788341_Delay/App not used_6203 Created', 'Delay / App not used', 'PNM01788341', 'Sat 25 Jul 2026 06:40 pm', -38022, -500, 'Debited'],
      ['TXN6218', 'VND001', 'VendorPenalty for PNM08999540_Delay/App not used_6218 Created', 'Delay / App not used', 'PNM08999540', 'Fri 24 Jul 2026 04:20 pm', -37522, -500, 'Debited'],
      ['TXN6225', 'VND001', 'VendorOrderPayout for PNM09018377 Created', 'Order Settlement Deduction', 'PNM09018377', 'Thu 23 Jul 2026 02:10 pm', -37022, -1961, 'Debited'],
      ['TXN6230', 'VND001', 'VendorPenalty for PNM04412098_Delay/App not used_6230 Created', 'Delay / App not used', 'PNM04412098', 'Wed 22 Jul 2026 11:05 am', -35061, -500, 'Debited'],
      ['TXN6240', 'VND001', 'VendorOrderPayout for PNM089254990 Settled', 'Partner Order Payout', 'PNM089254990', 'Mon 20 Jul 2026 05:45 pm', -34561, 10940, 'Credited'],
    ];
    sampleTxns.forEach(r => txnSheet.appendRow(r));
  }

  // 4. Setup Orders Sheet
  let ordersSheet = getOrCreateSheet(ss, SHEET_ORDERS, [
    'booking_id',
    'vendor_id',
    'status',
    'trip_datetime',
    'package_name',
    'service_category',
    'distance_km',
    'is_long_distance',
    'vendor_payout',
    'quoted_amount',
    'amount_to_collect',
    'supervisor_name',
    'pickup_address',
    'pickup_meta',
    'drop_address',
    'drop_meta',
    'has_modification',
  ]);

  if (ordersSheet.getLastRow() === 1) {
    const sampleOrders = [
      ['PNM089254990', 'VND001', 'Completed', 'Wed, 10 Jun 2026 10:00 am', '2 BHK Small', 'Default', 16, false, 10940, 10549, 10449, 'null', '42, DB Road, RS Puram, Coimbatore, Tamil Nadu 641002, India', '1 | Lift Absent | 50 Meters', 'Sangam, Ramanathapuram, Coimbatore, Tamil Nadu 641045, India', '4 | Lift Absent | 50 Meters', true],
      ['PNM089112340', 'VND001', 'Completed', 'Sat, 30 May 2026 08:00 am', '2 BHK Medium', 'Default', 145, true, 15050, 16200, 15050, 'Ramesh S', 'Avinashi Road, Peelamedu, Coimbatore, Tamil Nadu 641004, India', '2 | Lift Present | 20 Meters', 'Fairlands, Salem, Tamil Nadu 636016, India', '1 | Lift Present | 15 Meters', true],
      ['PNM088990112', 'VND001', 'Completed', 'Fri, 29 May 2026 09:00 am', '2 BHK Small', 'Default', 18, false, 9851, 10200, 9851, 'null', 'Saibaba Colony, Coimbatore, Tamil Nadu 641011, India', '0 | Lift Absent | 10 Meters', 'Saravanampatti, Coimbatore, Tamil Nadu 641035, India', '3 | Lift Present | 30 Meters', false],
      ['PNM088764321', 'VND001', 'Completed', 'Thu, 28 May 2026 10:00 am', '3 BHK Small', 'Default', 24, false, 15531, 16000, 15531, 'Karthik V', 'Race Course, Coimbatore, Tamil Nadu 641018, India', '3 | Lift Present | 20 Meters', 'Vadavalli, Coimbatore, Tamil Nadu 641041, India', '1 | Lift Absent | 40 Meters', true],
      ['PNM088541209', 'VND001', 'Completed', 'Mon, 25 May 2026 09:00 am', 'Micro Shifting', 'Default', 0, false, 5450, 5800, 5450, 'null', 'Gandhipuram, Coimbatore, Tamil Nadu 641012, India', '1 | Lift Absent | 15 Meters', 'Ganapathy, Coimbatore, Tamil Nadu 641006, India', '2 | Lift Absent | 25 Meters', false],
      ['PNM088321098', 'VND001', 'Completed', 'Sun, 24 May 2026 08:00 am', '1 BHK Small', 'Default', 85, true, 9515, 10100, 9515, 'null', 'Singanallur, Coimbatore, Tamil Nadu 641005, India', '2 | Lift Present | 10 Meters', 'Tiruppur, Tamil Nadu 641601, India', '0 | Lift Absent | 20 Meters', false],
    ];
    sampleOrders.forEach(r => ordersSheet.appendRow(r));
  }

  // 5. Setup ModificationEntries Sheet
  let modEntriesSheet = getOrCreateSheet(ss, SHEET_MOD_ENTRIES, [
    'entry_id',
    'booking_id',
    'category',
    'item_or_field',
    'previous_value',
    'updated_value',
    'change_or_status',
  ]);

  if (modEntriesSheet.getLastRow() === 1) {
    const sampleModEntries = [
      ['MOD001', 'PNM089254990', 'Items', '3-Seater Fabric Sofa', '1', '2', 'Added (+1)'],
      ['MOD002', 'PNM089254990', 'Items', 'King Size Cot (Dismantling)', '1', '1', 'Modified'],
      ['MOD003', 'PNM089254990', 'Items', 'Double Door Refrigerator', '1', '1', 'Unchanged'],
      ['MOD004', 'PNM089254990', 'Locations', 'Drop Location', 'Olymbus, Ramanathapuram, Coimbatore', 'Sangam, Ramanathapuram, Coimbatore, Tamil Nadu 641045, India', 'Updated'],
      ['MOD005', 'PNM089254990', 'AddOns', 'Multi-layer Bubble Wrap Protection', 'Not Included', 'Included (+₹450)', 'Added'],
    ];
    sampleModEntries.forEach(r => modEntriesSheet.appendRow(r));
  }

  // 6. Setup OrderModifications Sheet
  let modSheet = getOrCreateSheet(ss, SHEET_MODIFICATIONS, [
    'booking_id',
    'items_json',
    'locations_json',
    'addons_json',
    'shifting_time_json',
  ]);

  if (modSheet.getLastRow() === 1) {
    compileModificationsFromEntries(ss);
  }
}

/**
 * Safely adds any missing onboarding & lifecycle columns to an existing Vendors sheet
 * without overwriting or deleting any existing records.
 */
function upgradeVendorsSchema(ss) {
  const spreadsheet = ss || SpreadsheetApp.getActiveSpreadsheet();
  const sheet = spreadsheet.getSheetByName(SHEET_VENDORS);
  if (!sheet) return;

  const lastCol = sheet.getLastColumn();
  if (lastCol === 0) return;
  const currentHeaders = sheet.getRange(1, 1, 1, lastCol).getValues()[0];

  VENDOR_HEADERS.forEach(col => {
    if (currentHeaders.indexOf(col) === -1) {
      const newColIdx = sheet.getLastColumn() + 1;
      sheet.getRange(1, newColIdx).setValue(col).setFontWeight('bold');
    }
  });
}

function getOrCreateSheet(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
    sheet.getRange(1, 1, 1, headers.length).setFontWeight('bold');
  }
  return sheet;
}

function sheetToObjects(sheetName) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = ss.getSheetByName(sheetName);
  if (!sheet) return [];
  const rows = sheet.getDataRange().getValues();
  if (rows.length < 2) return [];
  const headers = rows[0];
  return rows.slice(1).map(row => {
    const obj = {};
    headers.forEach((h, i) => {
      obj[h] = row[i];
    });
    return obj;
  });
}

function compileModificationsFromEntries(ss) {
  const spreadsheet = ss || SpreadsheetApp.getActiveSpreadsheet();
  const entriesSheet = spreadsheet.getSheetByName(SHEET_MOD_ENTRIES);
  if (!entriesSheet) return;

  const entries = sheetToObjects(SHEET_MOD_ENTRIES);
  const grouped = {};

  entries.forEach(row => {
    const bookingId = String(row.booking_id || '').trim();
    if (!bookingId) return;

    if (!grouped[bookingId]) {
      grouped[bookingId] = { items: [], locations: [], addons: [], shiftingTime: [] };
    }

    const category = String(row.category || '').trim().toLowerCase();
    const title = String(row.item_or_field || '').trim();
    const prev = row.previous_value;
    const upd = row.updated_value;
    const change = row.change_or_status;

    if (category.includes('item')) {
      grouped[bookingId].items.push({
        item: title,
        previousQty: Number(prev) || 0,
        updatedQty: Number(upd) || 0,
        changeType: String(change || 'Modified'),
      });
    } else if (category.includes('location')) {
      grouped[bookingId].locations.push({
        field: title,
        previous: String(prev || ''),
        updated: String(upd || ''),
      });
    } else if (category.includes('addon')) {
      grouped[bookingId].addons.push({
        name: title,
        previous: String(prev || ''),
        updated: String(upd || ''),
        status: String(change || 'Active'),
      });
    } else if (category.includes('time') || category.includes('shift')) {
      grouped[bookingId].shiftingTime.push({
        field: title,
        previous: String(prev || ''),
        updated: String(upd || ''),
      });
    }
  });

  const modSheet = spreadsheet.getSheetByName(SHEET_MODIFICATIONS);
  if (!modSheet) return;

  const bookingIds = Object.keys(grouped);
  if (bookingIds.length === 0) return;

  const modData = modSheet.getDataRange().getValues();
  const existingRows = {};
  for (let r = 1; r < modData.length; r++) {
    const bId = String(modData[r][0] || '').trim();
    if (bId) existingRows[bId] = r + 1;
  }

  bookingIds.forEach(bId => {
    const g = grouped[bId];
    const rowValues = [
      bId,
      JSON.stringify(g.items),
      JSON.stringify(g.locations),
      JSON.stringify(g.addons),
      JSON.stringify(g.shiftingTime),
    ];
    if (existingRows[bId]) {
      modSheet.getRange(existingRows[bId], 1, 1, rowValues.length).setValues([rowValues]);
    } else {
      modSheet.appendRow(rowValues);
    }
  });
}

function syncVendorWalletFromTransactions(ss, targetVendorId) {
  const spreadsheet = ss || SpreadsheetApp.getActiveSpreadsheet();
  const vendorsSheet = spreadsheet.getSheetByName(SHEET_VENDORS);
  const txnSheet = spreadsheet.getSheetByName(SHEET_TRANSACTIONS);
  if (!vendorsSheet || !txnSheet) return;

  const vendorData = vendorsSheet.getDataRange().getValues();
  const vHeaders = vendorData[0];
  const vIdIdx = vHeaders.indexOf('vendor_id');
  const vBalIdx = vHeaders.indexOf('wallet_balance');
  if (vIdIdx === -1 || vBalIdx === -1) return;

  const txnData = txnSheet.getDataRange().getValues();
  if (txnData.length < 2) return;
  const tHeaders = txnData[0];
  const tVendorIdx = tHeaders.indexOf('vendor_id');
  const tClosingIdx = tHeaders.indexOf('closing_balance');
  const tAmountIdx = tHeaders.indexOf('amount');
  const tTypeIdx = tHeaders.indexOf('type');

  for (let v = 1; v < vendorData.length; v++) {
    const vendorId = String(vendorData[v][vIdIdx] || '').trim();
    if (!vendorId) continue;
    if (targetVendorId && vendorId !== String(targetVendorId).trim()) continue;

    let currentWallet = Number(vendorData[v][vBalIdx]) || 0;
    for (let t = 1; t < txnData.length; t++) {
      if (String(txnData[t][tVendorIdx] || '').trim() !== vendorId) continue;
      const rawClosing = txnData[t][tClosingIdx];
      let amount = Number(txnData[t][tAmountIdx]) || 0;
      const type = String(txnData[t][tTypeIdx] || 'Debited').trim();

      if (type === 'Debited' && amount > 0) {
        amount = -amount;
        txnSheet.getRange(t + 1, tAmountIdx + 1).setValue(amount);
      } else if (type === 'Credited' && amount < 0) {
        amount = Math.abs(amount);
        txnSheet.getRange(t + 1, tAmountIdx + 1).setValue(amount);
      }

      if (rawClosing === '' || rawClosing === null || rawClosing === undefined) {
        currentWallet = currentWallet + amount;
        txnSheet.getRange(t + 1, tClosingIdx + 1).setValue(currentWallet);
        vendorsSheet.getRange(v + 1, vBalIdx + 1).setValue(currentWallet);
      }
    }
  }
}

function jsonResponse(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'allData';
  const mobile = (e && e.parameter && e.parameter.mobile) || '6092455237';
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  try {
    upgradeVendorsSchema(ss);
    compileModificationsFromEntries(ss);
    syncVendorWalletFromTransactions(ss);
  } catch (syncErr) {}

  const admins = sheetToObjects(SHEET_ADMINS);
  const vendors = sheetToObjects(SHEET_VENDORS);
  const vendor =
    vendors.find(v => String(v.mobile).trim() === String(mobile).trim()) ||
    vendors[0];

  if (!vendor && vendors.length === 0) {
    return jsonResponse({ success: false, error: 'No vendors found in Google Sheet.' });
  }

  if (action === 'allData') {
    const orders = sheetToObjects(SHEET_ORDERS);
    const transactions = sheetToObjects(SHEET_TRANSACTIONS);
    const modifications = sheetToObjects(SHEET_MODIFICATIONS);

    return jsonResponse({
      success: true,
      admins: admins,
      vendors: vendors,
      vendor: vendor || vendors[0],
      orders: orders,
      transactions: transactions,
      modifications: modifications,
      syncedAt: new Date().toISOString(),
    });
  }

  return jsonResponse({ success: true, vendor: vendor || vendors[0], vendors: vendors, admins: admins });
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents || '{}');
    const action = body.action;
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    // -------------------------------------------------------------
    // ACTION: upsertVendor (Supports 5-Stage Onboarding & KYC)
    // -------------------------------------------------------------
    if (action === 'upsertVendor' && body.vendor) {
      upgradeVendorsSchema(ss);
      const v = body.vendor;
      const sheet = ss.getSheetByName(SHEET_VENDORS);
      const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      const data = sheet.getDataRange().getValues();

      let rowIdx = -1;
      const vIdColIdx = headers.indexOf('vendor_id');
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][vIdColIdx !== -1 ? vIdColIdx : 0]).trim() === String(v.vendor_id).trim()) {
          rowIdx = i + 1;
          break;
        }
      }

      // Map row values dynamically to header columns
      const rowValues = headers.map(header => {
        switch (header) {
          case 'vendor_id': return v.vendor_id || '';
          case 'mobile': return String(v.mobile || '').replace(/\D/g, '');
          case 'name': return v.name || '';
          case 'legal_name': return v.legal_name || v.name || '';
          case 'trade_name': return v.trade_name || v.name || '';
          case 'active': return Boolean(v.active);
          case 'tier': return v.tier || 'Bronze Vendor';
          case 'wallet_balance': return Number(v.wallet_balance) || 0;
          case 'security_deposit_required': return Number(v.security_deposit_required) || 30000;
          case 'security_deposit_paid': return Number(v.security_deposit_paid) || 0;
          case 'support_phone': return v.support_phone || '+918000123456';
          case 'last_otp': return v.last_otp || '4829';
          case 'refresh_token': return v.refresh_token || '';
          case 'token_expires_at': return v.token_expires_at || '';
          case 'owner_name': return v.owner_name || v.name || '';
          case 'business_type': return v.business_type || 'Sole Proprietorship';
          case 'registered_address': return v.registered_address || 'Coimbatore, Tamil Nadu';
          case 'operating_locations':
            return Array.isArray(v.operating_locations)
              ? JSON.stringify(v.operating_locations)
              : (v.operating_locations || '["Coimbatore"]');
          case 'vehicle_types':
            return Array.isArray(v.vehicle_types)
              ? JSON.stringify(v.vehicle_types)
              : (v.vehicle_types || '["Tata Ace / 1 Ton"]');
          case 'crew_capacity': return Number(v.crew_capacity) || 4;
          case 'service_types':
            return Array.isArray(v.service_types)
              ? JSON.stringify(v.service_types)
              : (v.service_types || '["Home Relocation"]');
          case 'documents_json':
            return Array.isArray(v.documents)
              ? JSON.stringify(v.documents)
              : (v.documents_json || (typeof v.documents === 'string' ? v.documents : '[]'));
          case 'onboarding_status':
            return v.onboarding_status || (v.active ? 'Approved' : 'Pending Verification');
          case 'admin_notes': return v.admin_notes || '';
          case 'correction_remarks': return v.correction_remarks || '';
          case 'reviewed_by': return v.reviewed_by || '';
          case 'reviewed_at': return v.reviewed_at || '';
          case 'is_activated': return Boolean(v.is_activated !== undefined ? v.is_activated : v.active);
          default: return v[header] !== undefined ? v[header] : '';
        }
      });

      if (rowIdx !== -1) {
        sheet.getRange(rowIdx, 1, 1, rowValues.length).setValues([rowValues]);
      } else {
        sheet.appendRow(rowValues);
      }
      return jsonResponse({ success: true, vendor: v });
    }

    // -------------------------------------------------------------
    // ACTION: approvePartner
    // -------------------------------------------------------------
    if (action === 'approvePartner' && body.vendor_id) {
      upgradeVendorsSchema(ss);
      const sheet = ss.getSheetByName(SHEET_VENDORS);
      const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      const data = sheet.getDataRange().getValues();
      const vIdColIdx = headers.indexOf('vendor_id');

      for (let i = 1; i < data.length; i++) {
        if (String(data[i][vIdColIdx !== -1 ? vIdColIdx : 0]).trim() === String(body.vendor_id).trim()) {
          const rowNum = i + 1;
          const statusIdx = headers.indexOf('onboarding_status');
          const activeIdx = headers.indexOf('active');
          const activatedIdx = headers.indexOf('is_activated');
          const reviewedByIdx = headers.indexOf('reviewed_by');
          const reviewedAtIdx = headers.indexOf('reviewed_at');
          const notesIdx = headers.indexOf('admin_notes');

          if (statusIdx !== -1) sheet.getRange(rowNum, statusIdx + 1).setValue('Approved');
          if (activeIdx !== -1) sheet.getRange(rowNum, activeIdx + 1).setValue(true);
          if (activatedIdx !== -1) sheet.getRange(rowNum, activatedIdx + 1).setValue(true);
          if (reviewedByIdx !== -1) sheet.getRange(rowNum, reviewedByIdx + 1).setValue(body.reviewed_by || 'Admin');
          if (reviewedAtIdx !== -1) sheet.getRange(rowNum, reviewedAtIdx + 1).setValue(new Date().toISOString());
          if (notesIdx !== -1 && body.admin_notes) sheet.getRange(rowNum, notesIdx + 1).setValue(body.admin_notes);

          return jsonResponse({ success: true, vendor_id: body.vendor_id, status: 'Approved' });
        }
      }
      return jsonResponse({ success: false, error: 'Vendor not found' });
    }

    // -------------------------------------------------------------
    // ACTION: rejectPartner
    // -------------------------------------------------------------
    if (action === 'rejectPartner' && body.vendor_id) {
      upgradeVendorsSchema(ss);
      const sheet = ss.getSheetByName(SHEET_VENDORS);
      const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      const data = sheet.getDataRange().getValues();
      const vIdColIdx = headers.indexOf('vendor_id');

      for (let i = 1; i < data.length; i++) {
        if (String(data[i][vIdColIdx !== -1 ? vIdColIdx : 0]).trim() === String(body.vendor_id).trim()) {
          const rowNum = i + 1;
          const statusIdx = headers.indexOf('onboarding_status');
          const activeIdx = headers.indexOf('active');
          const activatedIdx = headers.indexOf('is_activated');
          const notesIdx = headers.indexOf('admin_notes');

          if (statusIdx !== -1) sheet.getRange(rowNum, statusIdx + 1).setValue('Rejected');
          if (activeIdx !== -1) sheet.getRange(rowNum, activeIdx + 1).setValue(false);
          if (activatedIdx !== -1) sheet.getRange(rowNum, activatedIdx + 1).setValue(false);
          if (notesIdx !== -1) sheet.getRange(rowNum, notesIdx + 1).setValue(body.reason || 'Rejected by Admin');

          return jsonResponse({ success: true, vendor_id: body.vendor_id, status: 'Rejected' });
        }
      }
      return jsonResponse({ success: false, error: 'Vendor not found' });
    }

    // -------------------------------------------------------------
    // ACTION: requestPartnerCorrections
    // -------------------------------------------------------------
    if (action === 'requestPartnerCorrections' && body.vendor_id) {
      upgradeVendorsSchema(ss);
      const sheet = ss.getSheetByName(SHEET_VENDORS);
      const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
      const data = sheet.getDataRange().getValues();
      const vIdColIdx = headers.indexOf('vendor_id');

      for (let i = 1; i < data.length; i++) {
        if (String(data[i][vIdColIdx !== -1 ? vIdColIdx : 0]).trim() === String(body.vendor_id).trim()) {
          const rowNum = i + 1;
          const statusIdx = headers.indexOf('onboarding_status');
          const activeIdx = headers.indexOf('active');
          const activatedIdx = headers.indexOf('is_activated');
          const remarksIdx = headers.indexOf('correction_remarks');

          if (statusIdx !== -1) sheet.getRange(rowNum, statusIdx + 1).setValue('Correction Requested');
          if (activeIdx !== -1) sheet.getRange(rowNum, activeIdx + 1).setValue(false);
          if (activatedIdx !== -1) sheet.getRange(rowNum, activatedIdx + 1).setValue(false);
          if (remarksIdx !== -1) sheet.getRange(rowNum, remarksIdx + 1).setValue(body.remarks || '');

          return jsonResponse({ success: true, vendor_id: body.vendor_id, status: 'Correction Requested' });
        }
      }
      return jsonResponse({ success: false, error: 'Vendor not found' });
    }

    // -------------------------------------------------------------
    // ACTION: upsertOrder
    // -------------------------------------------------------------
    if (action === 'upsertOrder' && body.order) {
      const o = body.order;
      const sheet = ss.getSheetByName(SHEET_ORDERS);
      const data = sheet.getDataRange().getValues();
      let rowIdx = -1;
      for (let i = 1; i < data.length; i++) {
        if (String(data[i][0]).trim() === String(o.booking_id).trim()) {
          rowIdx = i + 1;
          break;
        }
      }
      const rowValues = [
        o.booking_id,
        o.vendor_id,
        o.status,
        o.trip_datetime,
        o.package_name,
        o.service_category,
        Number(o.distance_km) || 0,
        Boolean(o.is_long_distance),
        Number(o.vendor_payout) || 0,
        Number(o.quoted_amount) || 0,
        Number(o.amount_to_collect) || 0,
        o.supervisor_name || 'null',
        o.pickup_address,
        o.pickup_meta,
        o.drop_address,
        o.drop_meta,
        Boolean(o.has_modification),
      ];
      if (rowIdx !== -1) {
        sheet.getRange(rowIdx, 1, 1, rowValues.length).setValues([rowValues]);
      } else {
        sheet.appendRow(rowValues);
      }
      return jsonResponse({ success: true, order: o });
    }

    // -------------------------------------------------------------
    // ACTION: appSheetWebhook (Transactions & Ledger sync)
    // -------------------------------------------------------------
    if (action === 'appSheetWebhook') {
      if (body.transaction) {
        const t = body.transaction;
        const txnSheet = ss.getSheetByName(SHEET_TRANSACTIONS);
        txnSheet.appendRow([
          t.txn_id,
          t.vendor_id,
          t.title,
          t.reason_code,
          t.booking_ref,
          t.created_at,
          t.closing_balance,
          t.amount,
          t.type,
        ]);
      }
      compileModificationsFromEntries(ss);
      syncVendorWalletFromTransactions(ss, body.vendor_id);
      return jsonResponse({
        success: true,
        syncedAt: new Date().toISOString(),
      });
    }

    return jsonResponse({ success: false, error: 'Unsupported action' });
  } catch (err) {
    return jsonResponse({ success: false, error: err.message });
  }
}
