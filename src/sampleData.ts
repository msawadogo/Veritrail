export interface PaymentTransaction {
  id: string;
  date: string;
  vendor: string;
  amount: number;
  requiresDualApproval: boolean;
  status: 'Approved' | 'Flagged';
  controllerSignOff: string;
  cfoSignOff: string;
}

export interface ApprovalRecord {
  txnId: string;
  date: string;
  amount: number;
  vendor: string;
  controllerStatus: 'APPROVED' | 'MISSING' | 'LATE';
  cfoStatus: 'APPROVED' | 'MISSING' | 'LATE';
  evidenceKey: string;
}

export interface VendorMasterItem {
  id: string;
  name: string;
  taxId: string;
  bankAccount: string;
  verificationStatus: 'VERIFIED' | 'PENDING' | 'ALERT';
}

// Payment Approval Policy text
export const paymentApprovalPolicyText = `[TRAACK AI COMPLIANCE PLATFORM - DOCUMENT REF: POL-2026-DISB]
======================================================================
NORTHWIND MANUFACTURING CORP. - DISBURSEMENT & PAYMENT APPROVAL POLICY
======================================================================
Effective Date: January 1, 2026
Supercedes: POL-2024-DISB
Owner: Financial Control Committee

1. OBJECTIVE & SCOPE
   To establish structured dual-authorization controls on cash outflows, preventing unauthorized vendor disbursements, payment fraud, and ledger overrides. This policy applies to all accounts payable, manual wire transfers, and automated clearing house (ACH) payments issued from corporate bank accounts.

2. CORE CONTROL THRESHOLDS
   - Payments Under $10,000: Require single authorization from Accounts Payable Lead or Senior Accountant.
   - Payments $10,000 to $50,000: Require authorization from Financial Controller (P. Osei).
   - Payments Exceeding $50,000: Require dual-authorization from BOTH:
     1. Financial Controller (P. Osei) -- verifying ledger support, invoice match, and vendor profile.
     2. VP of Finance & CFO (K. Smith) -- verifying treasury liquidity and dual authorization release.

3. EVIDENCE OF COMPLIANCE
   - Approvals must be digitally stamped inside the ERP system prior to bank file release.
   - Backdated or post-release approvals are strictly prohibited and classified as "Control Failures".
   - Under no circumstances shall a single individual authorize both steps or use override privileges.`;

// 31 transactions require dual approval. We can show a curated population of 248 payments, with sample transactions.
export const paymentPopulation: PaymentTransaction[] = [
  { id: 'TXN-5012', date: '2026-06-03', vendor: 'Zenith Labs Corp', amount: 85000, requiresDualApproval: true, status: 'Flagged', controllerSignOff: 'P. Osei (ERP-STAMP: 2026-06-02)', cfoSignOff: 'MISSING (Manual override detected)' },
  { id: 'TXN-5098', date: '2026-06-11', vendor: 'Apex Logistics Inc', amount: 72000, requiresDualApproval: true, status: 'Flagged', controllerSignOff: 'MISSING (Bypass of dual authorization gate)', cfoSignOff: 'MISSING (Direct ERP DB write)' },
  { id: 'TXN-5124', date: '2026-06-18', vendor: 'Sentinel Security Systems', amount: 64000, requiresDualApproval: true, status: 'Flagged', controllerSignOff: 'P. Osei (ERP-STAMP: 2026-06-17)', cfoSignOff: 'K. Smith (ERP-STAMP: 2026-06-21) - LATE: Approved 3 days after release' },
  { id: 'TXN-5211', date: '2026-06-25', vendor: 'Orion Consulting Group', amount: 65000, requiresDualApproval: true, status: 'Flagged', controllerSignOff: 'P. Osei (ERP-STAMP: 2026-06-25)', cfoSignOff: 'K. Smith (ERP-STAMP: 2026-06-25) - DUPLICATE TOKEN USED' },
  { id: 'TXN-5001', date: '2026-06-01', vendor: 'Northside Utilities', amount: 8200, requiresDualApproval: false, status: 'Approved', controllerSignOff: 'P. Osei', cfoSignOff: 'N/A' },
  { id: 'TXN-5002', date: '2026-06-02', vendor: 'Standard Office Supplies', amount: 1540, requiresDualApproval: false, status: 'Approved', controllerSignOff: 'System-Auto', cfoSignOff: 'N/A' },
  { id: 'TXN-5005', date: '2026-06-04', vendor: 'Global Telecom Solutions', amount: 48500, requiresDualApproval: false, status: 'Approved', controllerSignOff: 'P. Osei', cfoSignOff: 'N/A' },
  { id: 'TXN-5020', date: '2026-06-08', vendor: 'Dynamic Rental Ltd', amount: 53200, requiresDualApproval: true, status: 'Approved', controllerSignOff: 'P. Osei (ERP-STAMP: 2026-06-07)', cfoSignOff: 'K. Smith (ERP-STAMP: 2026-06-08)' },
  { id: 'TXN-5025', date: '2026-06-10', vendor: 'Prime Logistics', amount: 120000, requiresDualApproval: true, status: 'Approved', controllerSignOff: 'P. Osei (ERP-STAMP: 2026-06-09)', cfoSignOff: 'K. Smith (ERP-STAMP: 2026-06-10)' },
  { id: 'TXN-5034', date: '2026-06-12', vendor: 'Swift Delivery Systems', amount: 9500, requiresDualApproval: false, status: 'Approved', controllerSignOff: 'System-Auto', cfoSignOff: 'N/A' },
  { id: 'TXN-5045', date: '2026-06-14', vendor: 'Integrity Legal Advisors', amount: 35000, requiresDualApproval: false, status: 'Approved', controllerSignOff: 'P. Osei', cfoSignOff: 'N/A' },
  { id: 'TXN-5060', date: '2026-06-15', vendor: 'Springfield Real Estate', amount: 110000, requiresDualApproval: true, status: 'Approved', controllerSignOff: 'P. Osei (ERP-STAMP: 2026-06-14)', cfoSignOff: 'K. Smith (ERP-STAMP: 2026-06-15)' },
  { id: 'TXN-5077', date: '2026-06-17', vendor: 'Vanguard Marketing', amount: 15000, requiresDualApproval: false, status: 'Approved', controllerSignOff: 'P. Osei', cfoSignOff: 'N/A' },
  { id: 'TXN-5110', date: '2026-06-20', vendor: 'Hale Group Inc', amount: 51000, requiresDualApproval: true, status: 'Approved', controllerSignOff: 'P. Osei (ERP-STAMP: 2026-06-19)', cfoSignOff: 'K. Smith (ERP-STAMP: 2026-06-20)' },
  { id: 'TXN-5150', date: '2026-06-22', vendor: 'Atlas Steel Works', amount: 62000, requiresDualApproval: true, status: 'Approved', controllerSignOff: 'P. Osei (ERP-STAMP: 2026-06-21)', cfoSignOff: 'K. Smith (ERP-STAMP: 2026-06-22)' }
];

// Approval Records Evidence list
export const approvalRecords: ApprovalRecord[] = [
  { txnId: 'TXN-5012', date: '2026-06-03', amount: 85000, vendor: 'Zenith Labs Corp', controllerStatus: 'APPROVED', cfoStatus: 'MISSING', evidenceKey: 'ERR: CFO approval token missing in ERP log.' },
  { txnId: 'TXN-5098', date: '2026-06-11', amount: 72000, vendor: 'Apex Logistics Inc', controllerStatus: 'MISSING', cfoStatus: 'MISSING', evidenceKey: 'ERR: Transaction bypassed ledger dual approval queue entirely.' },
  { txnId: 'TXN-5124', date: '2026-06-18', amount: 64000, vendor: 'Sentinel Security Systems', controllerStatus: 'APPROVED', cfoStatus: 'LATE', evidenceKey: 'CFO timestamp: 2026-06-21T14:22:00. Release date: 2026-06-18T09:00:00.' },
  { txnId: 'TXN-5211', date: '2026-06-25', amount: 65000, vendor: 'Orion Consulting Group', controllerStatus: 'APPROVED', cfoStatus: 'APPROVED', evidenceKey: 'WARN: CFO signature SHA-256 matches TXN-5025. Token duplication override detected.' },
  { txnId: 'TXN-5020', date: '2026-06-08', amount: 53200, vendor: 'Dynamic Rental Ltd', controllerStatus: 'APPROVED', cfoStatus: 'APPROVED', evidenceKey: 'ERP-SIGN-9104-OSEI / ERP-SIGN-4411-SMITH' },
  { txnId: 'TXN-5025', date: '2026-06-10', amount: 120000, vendor: 'Prime Logistics', controllerStatus: 'APPROVED', cfoStatus: 'APPROVED', evidenceKey: 'ERP-SIGN-9225-OSEI / ERP-SIGN-4411-SMITH' },
  { txnId: 'TXN-5060', date: '2026-06-15', amount: 110000, vendor: 'Springfield Real Estate', controllerStatus: 'APPROVED', cfoStatus: 'APPROVED', evidenceKey: 'ERP-SIGN-9400-OSEI / ERP-SIGN-4419-SMITH' }
];

// Vendor Master File
export const vendorMasterFile: VendorMasterItem[] = [
  { id: 'VND-001', name: 'Zenith Labs Corp', taxId: '94-0391049', bankAccount: 'Chase Wells-4211', verificationStatus: 'VERIFIED' },
  { id: 'VND-002', name: 'Apex Logistics Inc', taxId: '22-4919302', bankAccount: 'SVB-0042', verificationStatus: 'ALERT' },
  { id: 'VND-003', name: 'Sentinel Security Systems', taxId: '47-3829104', bankAccount: 'BofA-9921', verificationStatus: 'VERIFIED' },
  { id: 'VND-004', name: 'Orion Consulting Group', taxId: '88-1029410', bankAccount: 'City-5120', verificationStatus: 'VERIFIED' },
  { id: 'VND-005', name: 'Northside Utilities', taxId: '11-4819204', bankAccount: 'BofA-0421', verificationStatus: 'VERIFIED' },
  { id: 'VND-006', name: 'Standard Office Supplies', taxId: '54-1029482', bankAccount: 'Citi-4419', verificationStatus: 'VERIFIED' },
  { id: 'VND-007', name: 'Prime Logistics', taxId: '45-9204819', bankAccount: 'Chase-2255', verificationStatus: 'VERIFIED' }
];
