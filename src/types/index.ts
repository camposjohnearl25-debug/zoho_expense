// Common
export type ID = string;
export type ISODate = string;       // "2026-12-21"
export type ISODateTime = string;   // "2026-12-21T06:38:05Z"
export type Money = string;         // decimal string, 4dp
export type Currency = 'AED' | 'USD' | 'INR' | 'PHP' | 'EUR' | 'GBP' | 'SAR' | 'SGD';

export type SyncState =
  | 'local'
  | 'queued'
  | 'syncing'
  | 'synced'
  | 'retrying'
  | 'failed'
  | 'conflict'
  | 'inbound';

export interface SyncInfo {
  zoho_org_id: ID | null;
  zoho_entity_id: string | null;
  state: SyncState;
  last_synced_at: ISODateTime | null;
  last_attempt_at: ISODateTime | null;
  attempts: number;
  error_code?: string;
  error_message?: string;
  local_only?: boolean;
}

export interface Audit {
  created_at: ISODateTime;
  updated_at: ISODateTime;
  created_by: ID;
  updated_by: ID;
  version: number;
  deleted_at?: ISODateTime | null;
}

// Org structure
export interface Organization {
  id: ID;
  name: string;
  legal_name: string;
  base_currency: Currency;
  timezone: string;
  fiscal_year_start_month: number;
  date_format: string;
}

export type BusinessType = 'b2b' | 'retail' | 'supermarket' | 'other';

export interface Branch {
  id: ID;
  code: string;
  name: string;
  business_types: BusinessType[];
  status: 'active' | 'inactive';
}

export interface Department {
  id: ID;
  code: string;
  name: string;
  branch_id?: ID;
}

export interface CostCenter {
  id: ID;
  code: string;
  name: string;
}

export type JobLevel = 'associate' | 'supervisor' | 'manager' | 'director';
export type RoleCode = 'admin' | 'approver' | 'employee' | 'auditor';

export interface Employee extends Audit {
  id: ID;
  employee_number: string;
  first_name: string;
  last_name: string;
  email: string;
  branch_id: ID;
  department_id: ID;
  cost_center_id?: ID;
  job_level: JobLevel;
  manager_id: ID | null;
  roles: RoleCode[];
  status: 'active' | 'invited' | 'inactive';
  zoho_org_ids: ID[];
  default_zoho_org_id: ID;
  policy_id?: ID;
  delegate?: { employee_id: ID; from: ISODate; to: ISODate } | null;
}

// Zoho connections
export type ZohoModule =
  | 'expenses'
  | 'reports'
  | 'trips'
  | 'advances'
  | 'users'
  | 'categories'
  | 'taxes'
  | 'currencies'
  | 'projects'
  | 'customers'
  | 'tags';

export interface ZohoOrg {
  id: ID;
  code: string;
  name: string;
  zoho_organization_id: string;
  data_center: '.com' | '.eu' | '.in' | '.com.au' | '.jp' | '.ca' | '.com.cn' | '.sa';
  branch_id?: ID;
  plan: 'standard' | 'premium' | 'enterprise';
  status: 'connected' | 'token_expiring' | 'disconnected' | 'paused';
  token_expires_at: ISODateTime;
  last_sync_at: ISODateTime | null;
  api_calls_today: number;
  daily_limit: number;
  calls_last_minute: number;
  per_minute_limit: number;
  sync_direction: 'two_way' | 'push_only' | 'pull_only';
  conflict_policy: 'ask' | 'rare_wins' | 'zoho_wins';
  modules: ZohoModule[];
  webhook_secret_set: boolean;
}

export type MappingEntityType =
  | 'employee'
  | 'category'
  | 'tax'
  | 'currency'
  | 'project'
  | 'customer'
  | 'tag'
  | 'department';

export interface EntityMapping {
  id: ID;
  entity_type: MappingEntityType;
  rare_id: ID;
  rare_name: string;
  zoho_org_id: ID;
  zoho_id: string | null;
  zoho_name?: string;
}

// Reference data
export interface Category {
  id: ID;
  name: string;
  gl_code?: string;
  receipt_required_above?: Money;
  per_expense_limit?: Money;
  daily_limit?: Money;
  enabled: boolean;
}

export interface Tax {
  id: ID;
  name: string;
  rate: number;
}

export interface CurrencyRate {
  code: Currency;
  rate_to_base: string;
  effective_date: ISODate;
}

export interface Project {
  id: ID;
  name: string;
  code: string;
  customer_id?: ID;
  status: 'active' | 'inactive';
}

export interface Customer {
  id: ID;
  name: string;
  email?: string;
}

export interface Merchant {
  id: ID;
  name: string;
  default_category_id?: ID;
}

export interface ReportingTag {
  id: ID;
  name: string;
  mandatory: boolean;
  applies_to: Array<'expense' | 'report' | 'trip' | 'advance'>;
  options: { id: ID; name: string }[];
}

export interface CustomField {
  id: ID;
  module: 'expense' | 'report' | 'trip' | 'advance' | 'purchase_request';
  label: string;
  type: 'text' | 'number' | 'date' | 'dropdown' | 'checkbox';
  options?: string[];
  mandatory: boolean;
}

export interface PaymentAccount {
  id: ID;
  name: string;
  type: 'personal' | 'petty_cash' | 'bank' | 'corporate_card' | 'wallet' | 'revolving_fund' | 'other';
  masked_number?: string;
  currency: Currency;
}

// Expenses
export type ExpenseStatus =
  | 'unreported'
  | 'unsubmitted'
  | 'submitted'
  | 'approved'
  | 'rejected'
  | 'reimbursed';

export interface ReceiptExtraction {
  merchant?: string;
  date?: ISODate;
  total?: Money;
  currency?: Currency;
  tax?: Money;
  category_suggestion?: { category_id: ID; confidence: number }[];
  line_items?: { description: string; amount: Money; quantity?: string }[];
  language?: string;
  confidence: Record<string, number>;
  boxes?: Record<string, [number, number, number, number]>; // [x%, y%, w%, h%]
}

export interface ExpenseDocument {
  id: ID;
  file_name: string;
  media_type: string;
  size: number;
  url: string;
  sha256: string;
  is_primary: boolean;
  extraction_status: 'pending' | 'extracted' | 'failed' | 'manual';
  extracted_data?: ReceiptExtraction;
}

export interface ExpenseLineItem {
  id: ID;
  line_number: number;
  description?: string;
  category_id: ID;
  quantity: string;
  unit_price: Money;
  amount: Money;
  tax_id?: ID;
  tax_amount: Money;
}

export interface ExpenseSplit {
  id: ID;
  amount: Money;
  category_id?: ID;
  project_id?: ID;
  customer_id?: ID;
}

export interface PolicyViolation {
  id: ID;
  policy_id: ID;
  entity_type: string;
  entity_id: ID;
  severity: 'info' | 'warning' | 'blocking';
  message: string;
  status: 'open' | 'under_review' | 'resolved' | 'dismissed';
  justification?: string;
}

export interface Expense extends Audit {
  id: ID;
  expense_number: string;
  employee_id: ID;
  expense_type: 'standard' | 'mileage' | 'per_diem' | 'itemized';
  expense_date: ISODate;
  merchant_id?: ID;
  merchant_name: string;
  amount: Money;
  currency: Currency;
  exchange_rate: string;
  base_amount: Money;
  tax_id?: ID;
  tax_amount: Money;
  is_inclusive_tax: boolean;
  category_id: ID | null;
  line_items: ExpenseLineItem[];
  splits: ExpenseSplit[];
  documents: ExpenseDocument[];
  payment_account_id: ID;
  is_reimbursable: boolean;
  is_billable: boolean;
  incurred_for: 'business' | 'personal' | 'mixed';
  branch_id: ID;
  business_type?: BusinessType;
  department_id?: ID;
  project_id?: ID;
  customer_id?: ID;
  reference_number?: string;
  purchase_request_id?: ID;
  advance_id?: ID;
  revolving_fund_id?: ID;
  trip_id?: ID;
  report_id?: ID | null;
  description?: string;
  attendees?: { employee_id?: ID; name: string }[];
  tags?: { tag_id: ID; option_id: ID }[];
  mileage?: {
    from: string;
    to: string;
    stops?: string[];
    distance: number;
    unit: 'km' | 'mi';
    rate: Money;
    round_trip: boolean;
  };
  per_diem?: {
    location: string;
    from: ISODate;
    to: ISODate;
    days: number;
    daily_rate: Money;
    meals_deducted: number;
  };
  status: ExpenseStatus;
  policy_status: 'not_checked' | 'ok' | 'warning' | 'blocked';
  violations: PolicyViolation[];
  duplicate_of_expense_id?: ID | null;
  receipt_match_status: 'not_checked' | 'matched' | 'mismatch' | 'no_receipt';
  comments: Comment[];
  ai?: {
    fields: Record<string, { value: unknown; confidence: number; confirmed: boolean }>;
  };
  sync: SyncInfo;
}

// Approvals
export type ApprovableType =
  | 'expense_report'
  | 'trip'
  | 'cash_advance'
  | 'purchase_request'
  | 'reimbursement';

export interface ApprovalStep {
  step_number: number;
  required_level?: JobLevel;
  approver_employee_id: ID;
  decision: 'pending' | 'approved' | 'rejected' | 'returned' | 'skipped' | 'forwarded';
  comment?: string;
  decided_at?: ISODateTime;
  on_behalf_of?: ID;
}

export interface ApprovalInstance {
  workflow_id: ID;
  entity_type: ApprovableType;
  current_step: number;
  total_steps: number;
  steps: ApprovalStep[];
}

export interface ApprovalWorkflow {
  id: ID;
  module: ApprovableType;
  name: string;
  branch_id?: ID;
  is_default: boolean;
  steps: {
    step_number: number;
    approver_type: 'manager_chain_level' | 'employee' | 'role' | 'department_head';
    job_level?: JobLevel;
    employee_id?: ID;
    role?: RoleCode;
    parallel?: boolean;
  }[];
  escalate_after_days?: number;
}

// Reports
export type ReportStatus =
  | 'draft'
  | 'submitted'
  | 'in_approval'
  | 'approved'
  | 'rejected'
  | 'returned'
  | 'recalled'
  | 'reimbursed'
  | 'archived';

export interface Comment {
  id: ID;
  author_id: ID;
  body: string;
  created_at: ISODateTime;
  mentions?: ID[];
}

export interface ExpenseReport extends Audit {
  id: ID;
  report_number: string;
  report_name: string;
  description?: string;
  employee_id: ID;
  branch_id: ID;
  period_start: ISODate;
  period_end: ISODate;
  currency: Currency;
  expense_ids: ID[];
  advances_applied: { advance_id: ID; amount_applied: Money }[];
  total_expense_amount: Money;
  reimbursable_total: Money;
  non_reimbursable_total: Money;
  total_advance_applied: Money;
  amount_to_reimburse: Money;
  amount_to_return: Money;
  project_id?: ID;
  customer_id?: ID;
  trip_id?: ID;
  check_issued_file_name?: string;
  check_number?: string;
  apv_number?: string;
  status: ReportStatus;
  approval: ApprovalInstance;
  submitted_at?: ISODateTime;
  approved_at?: ISODateTime;
  reimbursed_at?: ISODateTime;
  comments: Comment[];
  sync: SyncInfo;
}

// Trips
export type TripStatus = 'draft' | 'submitted' | 'approved' | 'rejected' | 'cancelled' | 'closed';

export interface Itinerary {
  id: ID;
  kind: 'flight' | 'hotel' | 'car' | 'train' | 'bus' | 'ferry';
  from?: string;
  to?: string;
  city?: string;
  depart_date?: ISODate;
  return_date?: ISODate;
  check_in?: ISODate;
  check_out?: ISODate;
  preferences?: string;
}

export interface Trip extends Audit {
  id: ID;
  trip_number: string;
  trip_name: string;
  employee_id: ID;
  travel_type: 'domestic' | 'international';
  business_purpose: string;
  departure: string;
  destination_country: string;
  destination_city: string;
  start_date: ISODate;
  end_date: ISODate;
  is_visa_required: boolean;
  is_billable: boolean;
  customer_id?: ID;
  project_id?: ID;
  budget?: Money;
  currency: Currency;
  other_travellers: ID[];
  itineraries: Itinerary[];
  status: TripStatus;
  approval: ApprovalInstance;
  comments: Comment[];
  sync: SyncInfo;
}

// Cash advances
export type AdvanceStatus =
  | 'draft'
  | 'submitted'
  | 'in_approval'
  | 'approved'
  | 'rejected'
  | 'recalled'
  | 'paid'
  | 'acknowledged'
  | 'partially_settled'
  | 'settled'
  | 'void'
  | 'cancelled';

export interface CashAdvanceTransaction {
  id: ID;
  type: 'disbursement' | 'repayment' | 'adjustment';
  date: ISODate;
  amount: Money;
  payment_account_id?: ID;
  reference?: string;
  direction?: 'credit' | 'debit';
  posted_by: ID;
}

export interface CashAdvance extends Audit {
  id: ID;
  advance_number: string;
  employee_id: ID;
  branch_id: ID;
  advance_date: ISODate;
  due_date?: ISODate;
  currency: Currency;
  requested_amount: Money;
  approved_amount?: Money;
  paid_amount: Money;
  applied_amount: Money;
  unapplied_amount: Money;
  purpose: string;
  payment_account_id?: ID;
  purchase_request_id?: ID;
  trip_id?: ID;
  project_id?: ID;
  customer_id?: ID;
  acknowledgement_status: 'not_required' | 'pending' | 'acknowledged';
  acknowledged_at?: ISODateTime;
  transactions: CashAdvanceTransaction[];
  report_ids: ID[];
  status: AdvanceStatus;
  approval: ApprovalInstance;
  sync: SyncInfo;
}

// Purchase requests (local only)
export type PRStatus =
  | 'draft'
  | 'submitted'
  | 'in_approval'
  | 'approved'
  | 'rejected'
  | 'returned'
  | 'ordered'
  | 'received'
  | 'closed'
  | 'cancelled';

export interface PurchaseRequestItem {
  id: ID;
  line_number: number;
  item_name: string;
  description?: string;
  quantity: string;
  unit?: string;
  estimated_unit_cost?: Money;
  category_id?: ID;
}

export interface PurchaseRequest extends Audit {
  id: ID;
  pr_number: string;
  requester_employee_id: ID;
  branch_id: ID;
  department_id?: ID;
  expected_date: ISODate;
  currency: Currency;
  notes?: string;
  items: PurchaseRequestItem[];
  estimated_total: Money;
  status: PRStatus;
  approval: ApprovalInstance;
  procurement_notified_at?: ISODateTime;
  ordered_at?: ISODateTime;
  received_at?: ISODateTime;
  comments: Comment[];
  sync: SyncInfo;
}

// Reimbursements
export interface Reimbursement extends Audit {
  id: ID;
  reimbursement_number: string;
  employee_id: ID;
  currency: Currency;
  amount: Money;
  paid_amount: Money;
  status: 'pending' | 'approved' | 'paid' | 'partially_paid' | 'failed' | 'cancelled';
  payment_method: 'bank_transfer' | 'cash' | 'cheque' | 'payroll';
  items: { report_id: ID; amount: Money }[];
  payments: {
    id: ID;
    date: ISODate;
    amount: Money;
    payment_account_id: ID;
    reference?: string;
  }[];
  notes?: string;
  sync: SyncInfo;
}

// Revolving funds (local only)
export interface RevolvingFund {
  id: ID;
  code: string;
  name: string;
  branch_id: ID;
  department_id: ID;
  custodian_employee_id: ID;
  currency: Currency;
  allocated_amount: Money;
  available_balance: Money;
  status: 'active' | 'suspended' | 'closed';
}

export interface RevolvingFundTransaction {
  id: ID;
  fund_id: ID;
  date: ISODate;
  type: 'allocation' | 'replenishment' | 'expense' | 'withdrawal' | 'adjustment';
  direction: 'credit' | 'debit';
  amount: Money;
  expense_id?: ID;
  payment_account_id?: ID;
  reference?: string;
  posted_by: ID;
}

// Cards
export interface CorporateCard {
  id: ID;
  holder_employee_id: ID;
  masked_number: string;
  network: string;
  limit: Money;
  currency: Currency;
  status: 'active' | 'frozen';
}

export interface CardTransaction {
  id: ID;
  card_id: ID;
  date: ISODate;
  merchant: string;
  amount: Money;
  currency: Currency;
  status: 'unmatched' | 'matched' | 'missing_receipt' | 'personal';
  matched_expense_id?: ID;
}

// Policies
export interface Policy {
  id: ID;
  code: string;
  name: string;
  type:
    | 'category_limit'
    | 'receipt_required'
    | 'max_age'
    | 'duplicate_expense'
    | 'pr_process'
    | 'overdue'
    | 'receipt_mismatch'
    | 'cash_advance_limit'
    | 'per_diem_cap'
    | 'other';
  description: string;
  config: Record<string, unknown>;
  severity: 'info' | 'warning' | 'blocking';
  active: boolean;
}

// Misc
export interface Notification {
  id: ID;
  type: string;
  title: string;
  body?: string;
  entity_type?: string;
  entity_id?: ID;
  read: boolean;
  created_at: ISODateTime;
}

export interface AuditEvent {
  id: ID;
  at: ISODateTime;
  actor_id: ID | 'system' | 'zoho';
  action: string;
  entity_type: string;
  entity_id: ID;
  summary: string;
  before?: unknown;
  after?: unknown;
  source: 'web' | 'mobile' | 'zoho_webhook' | 'system';
  ip?: string;
}

export interface SyncJob {
  id: ID;
  entity_type: string;
  entity_id: ID;
  entity_label: string;
  action:
    | 'create'
    | 'update'
    | 'delete'
    | 'submit'
    | 'approve'
    | 'reject'
    | 'reimburse'
    | 'upload_receipt';
  zoho_org_id: ID;
  attempts: number;
  next_attempt_at?: ISODateTime;
  state: 'queued' | 'running' | 'failed' | 'done';
  error_code?: string;
  error_message?: string;
  payload: unknown;
}

export interface WebhookEvent {
  id: ID;
  received_at: ISODateTime;
  zoho_org_id: ID;
  module: string;
  event: 'created' | 'edited' | 'deleted' | 'submitted' | 'approved' | 'rejected';
  zoho_entity_id: string;
  signature_valid: boolean;
  result: 'applied' | 'ignored_echo' | 'conflict' | 'error';
  payload: unknown;
}

export interface SyncConflict {
  id: ID;
  entity_type: string;
  entity_id: ID;
  entity_label: string;
  zoho_org_id: ID;
  fields: {
    field: string;
    rare_value: unknown;
    zoho_value: unknown;
    rare_changed_at: ISODateTime;
    zoho_changed_at: ISODateTime;
  }[];
  ai_explanation: string;
  status: 'open' | 'resolved';
}
