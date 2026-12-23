import type {
  ApprovalWorkflow,
  AuditEvent,
  Branch,
  CardTransaction,
  CashAdvance,
  Category,
  CorporateCard,
  CostCenter,
  Currency,
  CurrencyRate,
  Customer,
  Department,
  Employee,
  EntityMapping,
  Expense,
  ExpenseReport,
  Merchant,
  Notification,
  Organization,
  PaymentAccount,
  Policy,
  Project,
  PurchaseRequest,
  Reimbursement,
  ReportingTag,
  RevolvingFund,
  RevolvingFundTransaction,
  SyncConflict,
  SyncJob,
  Tax,
  Trip,
  WebhookEvent,
  ZohoOrg,
} from '@/src/types';
import { DEFAULT_FX_TO_AED, toMoney } from '@/src/lib/money';

export interface MockDatabase {
  organization: Organization;
  branches: Branch[];
  departments: Department[];
  costCenters: CostCenter[];
  employees: Employee[];
  zohoOrgs: ZohoOrg[];
  mappings: EntityMapping[];
  categories: Category[];
  taxes: Tax[];
  currencies: CurrencyRate[];
  projects: Project[];
  customers: Customer[];
  merchants: Merchant[];
  tags: ReportingTag[];
  paymentAccounts: PaymentAccount[];
  expenses: Expense[];
  reports: ExpenseReport[];
  trips: Trip[];
  advances: CashAdvance[];
  purchaseRequests: PurchaseRequest[];
  reimbursements: Reimbursement[];
  funds: RevolvingFund[];
  fundTransactions: RevolvingFundTransaction[];
  cards: CorporateCard[];
  cardTransactions: CardTransaction[];
  policies: Policy[];
  workflows: ApprovalWorkflow[];
  notifications: Notification[];
  auditEvents: AuditEvent[];
  syncJobs: SyncJob[];
  webhooks: WebhookEvent[];
  conflicts: SyncConflict[];
}

// Deterministic PRNG (Mulberry32)
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const RECEIPT_URLS = [
  '/mock-receipts/receipt-dining.svg',
  '/mock-receipts/receipt-flight.svg',
  '/mock-receipts/receipt-arabic.svg',
  '/mock-receipts/receipt-hotel.svg',
  '/mock-receipts/receipt-fuel.svg',
  '/mock-receipts/receipt-taxi.svg',
  '/mock-receipts/receipt-courier.svg',
  '/mock-receipts/receipt-packaging.svg',
];

export function createSeedDatabase(): MockDatabase {
  const rand = mulberry32(20261221);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
  const int = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;
  const isoDateDaysAgo = (days: number) => {
    const d = new Date('2026-12-20T09:00:00Z');
    d.setUTCDate(d.getUTCDate() - days);
    return d.toISOString().slice(0, 10);
  };
  const isoTimeDaysAgo = (days: number, hoursOffset = 0) => {
    const d = new Date('2026-12-20T14:30:00Z');
    d.setUTCDate(d.getUTCDate() - days);
    d.setUTCHours(d.getUTCHours() - hoursOffset);
    return d.toISOString();
  };

  const organization: Organization = {
    id: 'org-rare',
    name: 'RARE Expense',
    legal_name: 'Rare Global Food Trading Corp.',
    base_currency: 'AED',
    timezone: 'Asia/Dubai',
    fiscal_year_start_month: 1,
    date_format: 'DD MMM YYYY',
  };

  const branches: Branch[] = [
    { id: 'br-rare', code: 'RARE', name: 'RARE Global Food', business_types: ['b2b', 'retail'], status: 'active' },
    { id: 'br-mssi', code: 'MSSI', name: 'MSSI Foods', business_types: ['b2b', 'supermarket'], status: 'active' },
  ];

  const departments: Department[] = [
    { id: 'dept-fin', code: 'FIN', name: 'Finance', branch_id: 'br-rare' },
    { id: 'dept-prc', code: 'PRC', name: 'Procurement', branch_id: 'br-rare' },
    { id: 'dept-sal', code: 'SAL', name: 'Sales B2B', branch_id: 'br-rare' },
    { id: 'dept-ret', code: 'RET', name: 'Retail Ops', branch_id: 'br-rare' },
    { id: 'dept-sup', code: 'SUP', name: 'Supermarket Ops', branch_id: 'br-mssi' },
    { id: 'dept-log', code: 'LOG', name: 'Logistics', branch_id: 'br-rare' },
    { id: 'dept-it', code: 'IT', name: 'IT', branch_id: 'br-rare' },
    { id: 'dept-mgt', code: 'MGT', name: 'Management', branch_id: 'br-rare' },
  ];

  const costCenters: CostCenter[] = [
    { id: 'cc-01', code: 'CC-100', name: 'HQ Corporate' },
    { id: 'cc-02', code: 'CC-210', name: 'Dubai Cold Chain' },
    { id: 'cc-03', code: 'CC-305', name: 'Retail Distribution' },
    { id: 'cc-04', code: 'CC-401', name: 'MSSI Store Operations' },
    { id: 'cc-05', code: 'CC-510', name: 'Gulfood & Events' },
  ];

  const zohoOrgs: ZohoOrg[] = [
    { id: 'zo-01', code: 'Z-01', name: 'RARE Group HQ', zoho_organization_id: '78910001', data_center: '.com', branch_id: 'br-rare', plan: 'enterprise', status: 'connected', token_expires_at: isoTimeDaysAgo(-45), last_sync_at: isoTimeDaysAgo(0, 0), api_calls_today: 1840, daily_limit: 10000, calls_last_minute: 18, per_minute_limit: 100, sync_direction: 'two_way', conflict_policy: 'ask', modules: ['expenses', 'reports', 'trips', 'advances', 'users', 'categories', 'taxes', 'currencies', 'projects', 'customers', 'tags'], webhook_secret_set: true },
    { id: 'zo-02', code: 'Z-02', name: 'RARE B2B', zoho_organization_id: '78910002', data_center: '.com', branch_id: 'br-rare', plan: 'enterprise', status: 'connected', token_expires_at: isoTimeDaysAgo(-38), last_sync_at: isoTimeDaysAgo(0, 0), api_calls_today: 2410, daily_limit: 10000, calls_last_minute: 24, per_minute_limit: 100, sync_direction: 'two_way', conflict_policy: 'ask', modules: ['expenses', 'reports', 'trips', 'advances', 'users', 'categories', 'taxes', 'projects', 'customers'], webhook_secret_set: true },
    { id: 'zo-03', code: 'Z-03', name: 'RARE Retail', zoho_organization_id: '78910003', data_center: '.com', branch_id: 'br-rare', plan: 'premium', status: 'connected', token_expires_at: isoTimeDaysAgo(-22), last_sync_at: isoTimeDaysAgo(0, 0), api_calls_today: 1240, daily_limit: 10000, calls_last_minute: 12, per_minute_limit: 100, sync_direction: 'two_way', conflict_policy: 'rare_wins', modules: ['expenses', 'reports', 'advances', 'users', 'categories', 'taxes'], webhook_secret_set: true },
    { id: 'zo-04', code: 'Z-04', name: 'MSSI B2B', zoho_organization_id: '78910004', data_center: '.com', branch_id: 'br-mssi', plan: 'premium', status: 'connected', token_expires_at: isoTimeDaysAgo(-30), last_sync_at: isoTimeDaysAgo(0, 1), api_calls_today: 980, daily_limit: 10000, calls_last_minute: 8, per_minute_limit: 100, sync_direction: 'two_way', conflict_policy: 'ask', modules: ['expenses', 'reports', 'trips', 'advances', 'users', 'categories', 'taxes'], webhook_secret_set: true },
    { id: 'zo-05', code: 'Z-05', name: 'MSSI Supermarket', zoho_organization_id: '78910005', data_center: '.com', branch_id: 'br-mssi', plan: 'standard', status: 'connected', token_expires_at: isoTimeDaysAgo(-19), last_sync_at: isoTimeDaysAgo(0, 1), api_calls_today: 1520, daily_limit: 2000, calls_last_minute: 42, per_minute_limit: 100, sync_direction: 'two_way', conflict_policy: 'ask', modules: ['expenses', 'reports', 'advances', 'categories'], webhook_secret_set: true },
    { id: 'zo-06', code: 'Z-06', name: 'RARE Logistics', zoho_organization_id: '78910006', data_center: '.in', branch_id: 'br-rare', plan: 'premium', status: 'connected', token_expires_at: isoTimeDaysAgo(-55), last_sync_at: isoTimeDaysAgo(0, 0), api_calls_today: 615, daily_limit: 10000, calls_last_minute: 6, per_minute_limit: 100, sync_direction: 'two_way', conflict_policy: 'ask', modules: ['expenses', 'reports', 'advances', 'categories'], webhook_secret_set: true },
    { id: 'zo-07', code: 'Z-07', name: 'RARE Procurement', zoho_organization_id: '78910007', data_center: '.com', branch_id: 'br-rare', plan: 'standard', status: 'token_expiring', token_expires_at: isoTimeDaysAgo(-3), last_sync_at: isoTimeDaysAgo(0, 3), api_calls_today: 490, daily_limit: 2000, calls_last_minute: 2, per_minute_limit: 100, sync_direction: 'two_way', conflict_policy: 'ask', modules: ['expenses', 'reports', 'categories', 'taxes'], webhook_secret_set: true },
    { id: 'zo-08', code: 'Z-08', name: 'RARE Projects', zoho_organization_id: '78910008', data_center: '.eu', branch_id: 'br-rare', plan: 'premium', status: 'connected', token_expires_at: isoTimeDaysAgo(-62), last_sync_at: isoTimeDaysAgo(0, 0), api_calls_today: 310, daily_limit: 10000, calls_last_minute: 4, per_minute_limit: 100, sync_direction: 'push_only', conflict_policy: 'rare_wins', modules: ['expenses', 'reports', 'projects', 'customers'], webhook_secret_set: true },
    { id: 'zo-09', code: 'Z-09', name: 'RARE Events', zoho_organization_id: '78910009', data_center: '.com', branch_id: 'br-rare', plan: 'standard', status: 'disconnected', token_expires_at: isoTimeDaysAgo(2), last_sync_at: isoTimeDaysAgo(2, 4), api_calls_today: 0, daily_limit: 2000, calls_last_minute: 0, per_minute_limit: 100, sync_direction: 'two_way', conflict_policy: 'ask', modules: ['expenses', 'reports', 'trips'], webhook_secret_set: false },
    { id: 'zo-10', code: 'Z-10', name: 'RARE Sandbox', zoho_organization_id: '78910010', data_center: '.com', branch_id: 'br-rare', plan: 'standard', status: 'connected', token_expires_at: isoTimeDaysAgo(-90), last_sync_at: isoTimeDaysAgo(0, 2), api_calls_today: 84, daily_limit: 2000, calls_last_minute: 1, per_minute_limit: 100, sync_direction: 'two_way', conflict_policy: 'rare_wins', modules: ['expenses', 'reports', 'trips', 'advances'], webhook_secret_set: true },
  ];

  const firstNames = [
    'Aisha', 'Omar', 'Rishi', 'Priya', 'Tarik', 'Nadia', 'Karim', 'Fatima', 'Zain', 'Maya',
    'Salim', 'Hana', 'Arjun', 'Layla', 'Vikram', 'Samira', 'Bilal', 'Meera', 'Yusuf', 'Noor',
    'Hassan', 'Ananya', 'Darius', 'Rania', 'Kiran', 'Yasmin', 'Faisal', 'Divya', 'Adel', 'Sana',
  ];
  const lastNames = [
    'Al-Mansoori', 'Haddad', 'Jampala', 'Nair', 'Khan', 'Qureshi', 'Menon', 'Farooq', 'Rahman', 'Patel',
    'Siddiqui', 'Saleh', 'Kulkarni', 'Darwish', 'Verma', 'Nasser', 'Malik', 'Iyer', 'Abbas', 'Aziz',
  ];

  const employees: Employee[] = [];
  for (let i = 0; i < 60; i++) {
    const id = `emp-${String(i + 1).padStart(3, '0')}`;
    let first = firstNames[i % firstNames.length];
    let last = lastNames[(i * 3 + Math.floor(i / 10)) % lastNames.length];
    let email = `${first.toLowerCase()}.${last.toLowerCase().replace(/[^a-z]/g, '')}${i > 29 ? i : ''}@rareglobalfood.com`;
    let job_level: Employee['job_level'] = 'associate';
    let roles: Employee['roles'] = ['employee'];
    let manager_id: string | null = 'emp-009';
    let branch_id = i % 3 === 0 ? 'br-mssi' : 'br-rare';
    let department_id = departments[i % departments.length].id;

    if (i === 0) {
      first = 'Aisha';
      last = 'Al-Mansoori';
      email = 'admin@rare.demo';
      job_level = 'director';
      roles = ['admin', 'approver', 'employee'];
      manager_id = null;
      branch_id = 'br-rare';
      department_id = 'dept-fin';
    } else if (i === 1) {
      first = 'Rishi';
      last = 'Jampala';
      email = 'rishi@rare.demo';
      job_level = 'director';
      roles = ['admin', 'approver', 'employee'];
      manager_id = null;
      branch_id = 'br-rare';
      department_id = 'dept-mgt';
    } else if (i === 2) {
      first = 'Omar';
      last = 'Haddad';
      email = 'approver@rare.demo';
      job_level = 'manager';
      roles = ['approver', 'employee'];
      manager_id = 'emp-001';
      branch_id = 'br-rare';
      department_id = 'dept-sal';
    } else if (i >= 3 && i <= 7) {
      job_level = 'manager';
      roles = i === 3 ? ['admin', 'approver', 'employee'] : ['approver', 'employee'];
      manager_id = i % 2 === 0 ? 'emp-001' : 'emp-002';
    } else if (i >= 8 && i <= 17) {
      job_level = 'supervisor';
      roles = ['approver', 'employee'];
      manager_id = `emp-00${(i % 6) + 3}`;
    } else if (i === 18) {
      first = 'Priya';
      last = 'Nair';
      email = 'employee@rare.demo';
      job_level = 'associate';
      roles = ['employee'];
      manager_id = 'emp-003';
      branch_id = 'br-rare';
      department_id = 'dept-ret';
    } else if (i === 59) {
      first = 'Tarik';
      last = 'Qureshi';
      email = 'auditor@rare.demo';
      job_level = 'manager';
      roles = ['auditor'];
      manager_id = 'emp-001';
      branch_id = 'br-rare';
      department_id = 'dept-fin';
    } else {
      manager_id = `emp-${String((i % 10) + 9).padStart(3, '0')}`;
      if (i === 20) roles = ['admin', 'employee'];
    }

    const defaultZoho =
      branch_id === 'br-mssi'
        ? i % 2 === 0 ? 'zo-04' : 'zo-05'
        : zohoOrgs[i % 6].id;

    employees.push({
      id,
      employee_number: `RGF-${String(1001 + i)}`,
      first_name: first,
      last_name: last,
      email,
      branch_id,
      department_id,
      cost_center_id: costCenters[i % costCenters.length].id,
      job_level,
      manager_id,
      roles,
      status: i === 54 ? 'invited' : i === 57 ? 'inactive' : 'active',
      zoho_org_ids: i === 0 || i === 1 ? zohoOrgs.map((z) => z.id) : [defaultZoho, 'zo-01'],
      default_zoho_org_id: defaultZoho,
      delegate: i === 2 ? { employee_id: 'emp-004', from: '2026-12-20', to: '2026-12-31' } : null,
      created_at: isoTimeDaysAgo(180),
      updated_at: isoTimeDaysAgo(int(1, 30)),
      created_by: 'emp-001',
      updated_by: 'emp-001',
      version: 1,
    });
  }

  const categoryDefs = [
    ['Meals', '6100', '300.0000'],
    ['Client entertainment', '6110', '800.0000'],
    ['Airfare', '6200', '3500.0000'],
    ['Hotel', '6210', '1200.0000'],
    ['Taxi & ride-hailing', '6220', '200.0000'],
    ['Fuel', '6230', '400.0000'],
    ['Mileage', '6235', '500.0000'],
    ['Per diem', '6240', '600.0000'],
    ['Parking & tolls', '6250', '150.0000'],
    ['Office supplies', '6300', '700.0000'],
    ['Courier', '6310', '600.0000'],
    ['Telephone & internet', '6320', '400.0000'],
    ['Software', '6330', '1500.0000'],
    ['Training', '6340', '2500.0000'],
    ['Visa fees', '6350', '1200.0000'],
    ['Samples & tasting', '6400', '1000.0000'],
    ['Packaging', '6410', '2000.0000'],
    ['Cold-chain supplies', '6420', '2500.0000'],
    ['Market visits', '6430', '600.0000'],
    ['Gifts', '6440', '400.0000'],
    ['Repairs & maintenance', '6450', '1800.0000'],
    ['Miscellaneous', '6900', '500.0000'],
  ];

  const categories: Category[] = categoryDefs.map(([name, gl, limit], i) => ({
    id: `cat-${String(i + 1).padStart(2, '0')}`,
    name,
    gl_code: gl,
    receipt_required_above: '50.0000',
    per_expense_limit: limit,
    daily_limit: limit,
    enabled: true,
  }));

  const taxes: Tax[] = [
    { id: 'tax-vat5', name: 'VAT 5%', rate: 5 },
    { id: 'tax-zero', name: 'Zero-rated 0%', rate: 0 },
    { id: 'tax-ex', name: 'Exempt', rate: 0 },
  ];

  const currencies: CurrencyRate[] = (Object.entries(DEFAULT_FX_TO_AED) as [Currency, number][]).map(
    ([code, rate]) => ({
      code,
      rate_to_base: String(rate),
      effective_date: '2026-12-20',
    })
  );

  const customers: Customer[] = [
    'Carrefour Gulf', 'Lulu Hypermarket', 'Spinneys Dubai', 'Choithrams UAE', 'Al Maya Group',
    'Union Coop', 'Tamimi Markets', 'Danube Home & Food', 'Panda Retail KSA', 'Kibsons International',
    'Talabat Mart', 'Noon Minutes', 'Waitrose UAE', 'West Zone Fresh', 'Geant Middle East',
  ].map((name, i) => ({
    id: `cus-${String(i + 1).padStart(2, '0')}`,
    name,
    email: `ap@${name.toLowerCase().replace(/[^a-z]/g, '')}.com`,
  }));

  const projects: Project[] = [
    'Gulfood 2026 Exhibition', 'Q4 Cold-Chain Expansion', 'MSSI Store Launch 04', 'Ramadan Campaign 2027',
    'Saudi B2B Market Entry', 'Private Label Packaging', 'ERP & Zoho Integration', 'Dubai Retail Refresh',
    'Organic Range Sourcing', 'Fleet Telemetry Rollout', 'Annual Supplier Audit', 'Q1 Tasting Roadshow',
  ].map((name, i) => ({
    id: `prj-${String(i + 1).padStart(2, '0')}`,
    name,
    code: `PRJ-${201 + i}`,
    customer_id: customers[i % customers.length].id,
    status: i < 10 ? 'active' : 'inactive',
  }));

  const merchantDefs: [string, string][] = [
    ['Carma Bistro Dubai', 'cat-01'], ['Zuma DIFC', 'cat-02'], ['Al Waha Hospitality', 'cat-02'],
    ['Emirates Airline', 'cat-03'], ['Flydubai', 'cat-03'], ['The Address Downtown', 'cat-04'],
    ['Marriott Marquis Dubai', 'cat-04'], ['Careem Rides', 'cat-05'], ['Uber Business', 'cat-05'],
    ['ENOC Station 1042', 'cat-06'], ['ADNOC Distribution', 'cat-06'], ['Salik Tolls UAE', 'cat-09'],
    ['Aramex Express', 'cat-11'], ['DHL Global Forwarding', 'cat-11'], ['Al Maya Packaging', 'cat-17'],
    ['Du Telecom', 'cat-12'], ['Etisalat Business', 'cat-12'], ['Office One Supplies', 'cat-10'],
    ['Amazon Business AE', 'cat-10'], ['AWS Middle East', 'cat-13'], ['Slack Technologies', 'cat-13'],
    ['ThermoKing Cold Services', 'cat-18'], ['Al Quoz Packaging Co', 'cat-17'], ['Spinneys Market', 'cat-16'],
    ['Lulu Fresh Sourcing', 'cat-16'], ['Riyadh Marriott Hotel', 'cat-04'], ['Taj Lands End Mumbai', 'cat-04'],
    ['Parkin Dubai', 'cat-09'], ['VFS Global Visa', 'cat-15'], ['Paul Bakery DIFC', 'cat-01'],
    ['Salt Camp Kite Beach', 'cat-01'], ['Jones The Grocer', 'cat-01'], ['Cipriani Yas Island', 'cat-02'],
    ['Gargash Auto Service', 'cat-21'], ['Al Futtaim Cold Units', 'cat-21'], ['Gulf News Subscriptions', 'cat-13'],
    ['DIFC Conference Centre', 'cat-14'], ['Coursera Enterprise', 'cat-14'], ['Kibsons Tasting Lab', 'cat-16'],
    ['Sharjah Airport Parking', 'cat-09'],
  ];

  const merchants: Merchant[] = merchantDefs.map(([name, default_category_id], i) => ({
    id: `mer-${String(i + 1).padStart(2, '0')}`,
    name,
    default_category_id,
  }));

  const tags: ReportingTag[] = [
    { id: 'tag-cost', name: 'Cost type', mandatory: true, applies_to: ['expense', 'report'], options: [{ id: 'to-opex', name: 'OpEx' }, { id: 'to-capex', name: 'CapEx' }] },
    { id: 'tag-chan', name: 'Channel', mandatory: false, applies_to: ['expense', 'report', 'trip'], options: [{ id: 'to-b2b', name: 'B2B' }, { id: 'to-ret', name: 'Retail' }, { id: 'to-sup', name: 'Supermarket' }] },
    { id: 'tag-evt', name: 'Event', mandatory: false, applies_to: ['expense', 'report', 'trip', 'advance'], options: [{ id: 'to-gf', name: 'Gulfood 2026' }, { id: 'to-ram', name: 'Ramadan campaign' }, { id: 'to-none', name: 'None' }] },
  ];

  const paymentAccounts: PaymentAccount[] = [
    { id: 'pa-personal', name: 'Personal / Out of pocket', type: 'personal', currency: 'AED' },
    { id: 'pa-petty-rare', name: 'Petty cash RARE', type: 'petty_cash', currency: 'AED' },
    { id: 'pa-petty-mssi', name: 'Petty cash MSSI', type: 'petty_cash', currency: 'AED' },
    { id: 'pa-bank-enbd', name: 'ENBD Operating Bank', type: 'bank', masked_number: '••3301', currency: 'AED' },
    { id: 'pa-card-4421', name: 'Corporate Visa ••4421', type: 'corporate_card', masked_number: '••4421', currency: 'AED' },
    { id: 'pa-card-9012', name: 'Logistics Fleet ••9012', type: 'corporate_card', masked_number: '••9012', currency: 'AED' },
    { id: 'pa-card-7745', name: 'Exec Mastercard ••7745', type: 'corporate_card', masked_number: '••7745', currency: 'USD' },
    { id: 'pa-wallet', name: 'Digital Wallet (Careem/Salik)', type: 'wallet', currency: 'AED' },
  ];

  const policies: Policy[] = [
    { id: 'pol-01', code: 'POL-MEAL-300', name: 'Daily meals limit', type: 'category_limit', description: 'Meals above AED 300 per expense require manager justification.', config: { category_id: 'cat-01', max_amount: 300 }, severity: 'warning', active: true },
    { id: 'pol-02', code: 'POL-REC-50', name: 'Receipt required above AED 50', type: 'receipt_required', description: 'Every expense over AED 50 must include an attached receipt.', config: { min_amount: 50 }, severity: 'blocking', active: true },
    { id: 'pol-03', code: 'POL-AGE-90', name: 'Max expense age (90 days)', type: 'max_age', description: 'Expenses older than 90 days cannot be submitted without Finance approval.', config: { max_days: 90 }, severity: 'warning', active: true },
    { id: 'pol-04', code: 'POL-DUP', name: 'Duplicate receipt detection', type: 'duplicate_expense', description: 'Same employee, merchant, amount ±1%, and date ±2 days flagged.', config: { amount_pct: 1, date_days: 2 }, severity: 'blocking', active: true },
    { id: 'pol-05', code: 'POL-PR-1500', name: 'Purchase Request required > AED 1,500', type: 'pr_process', description: 'Packaging, cold-chain, or supplies above AED 1,500 require an approved PR.', config: { min_amount: 1500 }, severity: 'warning', active: true },
    { id: 'pol-06', code: 'POL-ADV-OVD', name: 'Overdue cash advance (30 days)', type: 'overdue', description: 'Unsettled advances older than 30 days trigger settlement reminder.', config: { max_days: 30 }, severity: 'warning', active: true },
    { id: 'pol-07', code: 'POL-MIS', name: 'Receipt total mismatch', type: 'receipt_mismatch', description: 'Entered total differs from OCR-extracted total by more than 2%.', config: { tolerance_pct: 2 }, severity: 'warning', active: true },
    { id: 'pol-08', code: 'POL-ADV-CAP', name: 'Cash advance ceiling AED 10,000', type: 'cash_advance_limit', description: 'Associates and Supervisors capped at AED 10,000 per open advance.', config: { max_amount: 10000 }, severity: 'blocking', active: true },
    { id: 'pol-09', code: 'POL-PD-600', name: 'International per diem cap', type: 'per_diem_cap', description: 'Daily allowance capped at AED 600 with meal deductions.', config: { max_daily: 600 }, severity: 'info', active: true },
    { id: 'pol-10', code: 'POL-ENT-800', name: 'Client entertainment guest list', type: 'other', description: 'Client dinners over AED 800 must list attendees.', config: { min_amount: 800 }, severity: 'info', active: true },
  ];

  const workflows: ApprovalWorkflow[] = [
    {
      id: 'wf-report-2l',
      module: 'expense_report',
      name: 'Standard Report (2-Level)',
      is_default: true,
      escalate_after_days: 4,
      steps: [
        { step_number: 1, approver_type: 'manager_chain_level', job_level: 'manager' },
        { step_number: 2, approver_type: 'manager_chain_level', job_level: 'director' },
      ],
    },
    {
      id: 'wf-pr-4l',
      module: 'purchase_request',
      name: 'Purchase Request (4-Level)',
      is_default: true,
      escalate_after_days: 3,
      steps: [
        { step_number: 1, approver_type: 'manager_chain_level', job_level: 'director' },
        { step_number: 2, approver_type: 'manager_chain_level', job_level: 'manager' },
        { step_number: 3, approver_type: 'manager_chain_level', job_level: 'supervisor' },
        { step_number: 4, approver_type: 'role', role: 'employee' },
      ],
    },
    {
      id: 'wf-trip-1l',
      module: 'trip',
      name: 'Travel Request (1-Level)',
      is_default: true,
      escalate_after_days: 3,
      steps: [{ step_number: 1, approver_type: 'manager_chain_level', job_level: 'manager' }],
    },
    {
      id: 'wf-adv-2l',
      module: 'cash_advance',
      name: 'Cash Advance (2-Level)',
      is_default: true,
      escalate_after_days: 2,
      steps: [
        { step_number: 1, approver_type: 'manager_chain_level', job_level: 'manager' },
        { step_number: 2, approver_type: 'role', role: 'admin' },
      ],
    },
  ];

  // Mappings matrix
  const mappings: EntityMapping[] = [];
  for (const cat of categories.slice(0, 12)) {
    for (const org of zohoOrgs) {
      const missing = (org.code === 'Z-04' && cat.name === 'Parking & tolls') || (org.code === 'Z-07' && cat.name === 'Cold-chain supplies') || rand() < 0.06;
      mappings.push({
        id: `map-${cat.id}-${org.id}`,
        entity_type: 'category',
        rare_id: cat.id,
        rare_name: cat.name,
        zoho_org_id: org.id,
        zoho_id: missing ? null : `zc_${org.code.slice(-2)}_${cat.id.slice(-2)}`,
        zoho_name: missing ? undefined : `${cat.name} (${org.code})`,
      });
    }
  }
  for (const tx of taxes) {
    for (const org of zohoOrgs) {
      mappings.push({
        id: `map-${tx.id}-${org.id}`,
        entity_type: 'tax',
        rare_id: tx.id,
        rare_name: tx.name,
        zoho_org_id: org.id,
        zoho_id: `zt_${org.code.slice(-2)}_${tx.id}`,
        zoho_name: tx.name,
      });
    }
  }

  // Expenses (180 dense records across statuses, types, policies, sync states)
  const expenses: Expense[] = [];
  const statusPool: Expense['status'][] = ['unreported', 'unreported', 'unreported', 'submitted', 'submitted', 'approved', 'approved', 'reimbursed', 'reimbursed', 'rejected'];
  const syncStates: Expense['sync']['state'][] = ['synced', 'synced', 'synced', 'synced', 'synced', 'queued', 'inbound', 'failed', 'conflict', 'local'];

  for (let i = 0; i < 180; i++) {
    const id = `exp-${String(i + 1).padStart(4, '0')}`;
    const emp = i < 20 ? employees[18] : i < 38 ? employees[2] : i < 52 ? employees[0] : pick(employees);
    const mer = pick(merchants);
    const catId = mer.default_category_id ?? pick(categories).id;
    const cat = categories.find((c) => c.id === catId) ?? categories[0];
    const currency: Currency = rand() < 0.78 ? 'AED' : pick(['USD', 'SAR', 'EUR', 'GBP', 'INR']);
    const rate = DEFAULT_FX_TO_AED[currency];
    const rawAmount =
      cat.name === 'Airfare'
        ? int(850, 4200)
        : cat.name === 'Hotel'
          ? int(450, 2800)
          : cat.name === 'Meals'
            ? int(65, 560)
            : cat.name === 'Client entertainment'
              ? int(420, 1450)
              : cat.name === 'Packaging' || cat.name === 'Cold-chain supplies'
                ? int(320, 1950)
                : int(35, 480);
    const amount = rawAmount + (rand() < 0.4 ? 0.5 : 0);
    const baseAmt = amount * rate;
    const days = int(0, 150);
    const expDate = isoDateDaysAgo(days);
    const status = i < 12 ? 'unreported' : pick(statusPool);
    const hasReceipt = i < 6 ? true : rand() > 0.14;
    const receiptUrl =
      cat.name === 'Airfare'
        ? '/mock-receipts/receipt-flight.svg'
        : cat.name === 'Hotel'
          ? '/mock-receipts/receipt-hotel.svg'
          : cat.name === 'Fuel'
            ? '/mock-receipts/receipt-fuel.svg'
            : cat.name === 'Taxi & ride-hailing'
              ? '/mock-receipts/receipt-taxi.svg'
              : cat.name === 'Courier'
                ? '/mock-receipts/receipt-courier.svg'
                : cat.name === 'Packaging' || cat.name === 'Cold-chain supplies'
                  ? '/mock-receipts/receipt-packaging.svg'
                  : currency === 'SAR'
                    ? '/mock-receipts/receipt-arabic.svg'
                    : pick(RECEIPT_URLS);

    const violations: Expense['violations'] = [];
    if (!hasReceipt && baseAmt > 50) {
      violations.push({
        id: `viol-rec-${i}`,
        policy_id: 'pol-02',
        entity_type: 'expense',
        entity_id: id,
        severity: 'blocking',
        message: 'Receipt missing for expense over AED 50.00.',
        status: 'open',
      });
    }
    if (cat.name === 'Meals' && baseAmt > 300) {
      violations.push({
        id: `viol-meal-${i}`,
        policy_id: 'pol-01',
        entity_type: 'expense',
        entity_id: id,
        severity: 'warning',
        message: `Over daily meals limit (AED 300.00; entered AED ${baseAmt.toFixed(2)}).`,
        status: 'open',
      });
    }
    if (days > 90 && status === 'unreported') {
      violations.push({
        id: `viol-age-${i}`,
        policy_id: 'pol-03',
        entity_type: 'expense',
        entity_id: id,
        severity: 'warning',
        message: `Expense is ${days} days old (limit 90 days).`,
        status: 'open',
      });
    }
    const isDup = i === 14 || i === 42;
    if (isDup) {
      violations.push({
        id: `viol-dup-${i}`,
        policy_id: 'pol-04',
        entity_type: 'expense',
        entity_id: id,
        severity: 'blocking',
        message: `Possible duplicate of EXP-${String(i).padStart(6, '0')}.`,
        status: 'open',
      });
    }

    const policy_status: Expense['policy_status'] = violations.some((v) => v.severity === 'blocking')
      ? 'blocked'
      : violations.length > 0
        ? 'warning'
        : 'ok';

    const expType: Expense['expense_type'] =
      i % 15 === 0 ? 'itemized' : i % 22 === 0 ? 'mileage' : i % 35 === 0 ? 'per_diem' : 'standard';

    const pa = i % 4 === 0 ? paymentAccounts[4] : i % 7 === 0 ? paymentAccounts[1] : paymentAccounts[0];
    const zohoOrg = zohoOrgs.find((z) => z.id === emp.default_zoho_org_id) ?? zohoOrgs[0];
    const syncState = status === 'unreported' && rand() < 0.3 ? 'local' : i === 3 ? 'failed' : i === 7 ? 'conflict' : pick(syncStates);

    expenses.push({
      id,
      expense_number: `EXP-${String(231 + i).padStart(6, '0')}`,
      employee_id: emp.id,
      expense_type: expType,
      expense_date: expDate,
      merchant_id: mer.id,
      merchant_name: i === 2 ? 'Al Waha Hospitality (مطعم الواحة)' : mer.name,
      amount: toMoney(amount),
      currency,
      exchange_rate: String(rate),
      base_amount: toMoney(baseAmt),
      tax_id: currency === 'AED' ? 'tax-vat5' : 'tax-zero',
      tax_amount: toMoney(currency === 'AED' ? amount * 0.05 : 0),
      is_inclusive_tax: false,
      category_id: cat.id,
      line_items:
        expType === 'itemized'
          ? [
              { id: `li-${i}-1`, line_number: 1, description: `${cat.name} primary charge`, category_id: cat.id, quantity: '1', unit_price: toMoney(amount * 0.65), amount: toMoney(amount * 0.65), tax_amount: toMoney(amount * 0.65 * 0.05) },
              { id: `li-${i}-2`, line_number: 2, description: 'Service & ancillary charges', category_id: 'cat-22', quantity: '1', unit_price: toMoney(amount * 0.35), amount: toMoney(amount * 0.35), tax_amount: toMoney(amount * 0.35 * 0.05) },
            ]
          : [],
      splits: [],
      documents: hasReceipt
        ? [
            {
              id: `doc-${i}`,
              file_name: `${mer.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}-${expDate}.svg`,
              media_type: 'image/svg+xml',
              size: 48200 + int(1000, 18000),
              url: receiptUrl,
              sha256: `sha256_${id}_${int(1000, 9999)}`,
              is_primary: true,
              extraction_status: 'extracted',
              extracted_data: {
                merchant: mer.name,
                date: expDate,
                total: toMoney(amount),
                currency,
                language: currency === 'SAR' ? 'AR → EN' : 'EN',
                confidence: { merchant: 96, date: 94, total: 98, tax: 88, category: 91 },
                boxes: {
                  merchant: [12, 7, 76, 8],
                  date: [10, 22, 38, 6],
                  total: [10, 68, 80, 10],
                },
              },
            },
          ]
        : [],
      payment_account_id: pa.id,
      is_reimbursable: pa.type === 'personal',
      is_billable: rand() < 0.22,
      incurred_for: 'business',
      branch_id: emp.branch_id,
      business_type: emp.branch_id === 'br-mssi' ? (rand() < 0.5 ? 'b2b' : 'supermarket') : rand() < 0.55 ? 'b2b' : 'retail',
      department_id: emp.department_id,
      project_id: rand() < 0.65 ? pick(projects).id : undefined,
      customer_id: rand() < 0.45 ? pick(customers).id : undefined,
      reference_number: `REF-${int(10000, 99999)}`,
      description: `${cat.name} expense logged for ${emp.branch_id === 'br-mssi' ? 'MSSI operations' : 'RARE Global Food operations'}.`,
      mileage:
        expType === 'mileage'
          ? { from: 'Al Quoz Cold Depot', to: 'Jebel Ali Port Gate 4', distance: int(24, 92), unit: 'km', rate: '1.5000', round_trip: true }
          : undefined,
      per_diem:
        expType === 'per_diem'
          ? { location: 'Riyadh, KSA', from: isoDateDaysAgo(days + 2), to: expDate, days: 3, daily_rate: '220.0000', meals_deducted: 2 }
          : undefined,
      status,
      policy_status,
      violations,
      duplicate_of_expense_id: isDup ? `exp-${String(i).padStart(4, '0')}` : null,
      receipt_match_status: hasReceipt ? 'matched' : 'no_receipt',
      comments:
        i < 8
          ? [{ id: `cmt-${i}`, author_id: 'emp-003', body: 'Please attach the attendee list before L2 review.', created_at: isoTimeDaysAgo(1, 3) }]
          : [],
      sync: {
        zoho_org_id: zohoOrg.id,
        zoho_entity_id: syncState === 'local' ? null : `ze_${zohoOrg.code.slice(-2)}_${88000 + i}`,
        state: syncState,
        last_synced_at: syncState === 'local' ? null : isoTimeDaysAgo(0, int(0, 12)),
        last_attempt_at: isoTimeDaysAgo(0, int(0, 4)),
        attempts: syncState === 'failed' ? 3 : 1,
        error_code: syncState === 'failed' ? 'MAPPING_MISSING' : undefined,
        error_message: syncState === 'failed' ? `Category "${cat.name}" has no Zoho ID in ${zohoOrg.code}.` : undefined,
      },
      created_at: isoTimeDaysAgo(days, 2),
      updated_at: isoTimeDaysAgo(Math.max(0, days - 1), 1),
      created_by: emp.id,
      updated_by: emp.id,
      version: 1,
    });
  }

  // Reports (32 rich reports)
  const reportNames = [
    'Dubai Gulfood visit', 'Riyadh B2B buyer meetings', 'MSSI store audit Dec', 'Jebel Ali cold-chain ops',
    'Mumbai spice sourcing trip', 'Q4 client hospitality', 'Regional fleet fuel Nov', 'Retail tasting roadshow',
    'Al Quoz depot maintenance', 'Abu Dhabi distributor tour', 'Ramadan packaging samples', 'IT infrastructure tools',
    'Sharjah supermarket launch', 'Management quarterly summit', 'Jeddah cold freight claim', 'HR & compliance visas',
  ];
  const reportStatuses: ExpenseReport['status'][] = [
    'in_approval', 'in_approval', 'submitted', 'submitted', 'approved', 'approved',
    'draft', 'draft', 'returned', 'recalled', 'reimbursed', 'reimbursed', 'archived',
  ];

  const reports: ExpenseReport[] = [];
  for (let i = 0; i < 32; i++) {
    const id = `rep-${String(i + 1).padStart(4, '0')}`;
    const emp = i < 4 ? employees[18] : i < 8 ? employees[2] : i < 11 ? employees[0] : pick(employees.slice(0, 28));
    const status = i < 8 ? 'in_approval' : i < 12 ? 'approved' : i < 15 ? 'draft' : pick(reportStatuses);
    const slice = expenses.slice((i * 4) % 140, ((i * 4) % 140) + int(3, 6));
    const total = slice.reduce((acc, e) => acc + parseFloat(e.base_amount), 0);
    const reimb = slice.filter((e) => e.is_reimbursable).reduce((acc, e) => acc + parseFloat(e.base_amount), 0);
    const nonReimb = Math.max(0, total - reimb);
    const advApplied = i % 3 === 0 ? Math.min(reimb + 300, int(400, 1200)) : 0;
    const toReimburse = Math.max(0, reimb - advApplied);
    const toReturn = Math.max(0, advApplied - reimb);
    const startDays = 10 + i * 3;
    const zohoOrg = zohoOrgs.find((z) => z.id === emp.default_zoho_org_id) ?? zohoOrgs[0];

    // link expenses to non-draft/non-archived reports
    slice.forEach((e) => {
      if (!e.report_id && status !== 'draft') {
        e.report_id = id;
      }
    });

    const l1Done = status === 'approved' || status === 'reimbursed' || (status === 'in_approval' && i % 2 === 1);
    const l2Done = status === 'approved' || status === 'reimbursed';

    reports.push({
      id,
      report_number: `ER-${String(58 + i).padStart(5, '0')}`,
      report_name: `${reportNames[i % reportNames.length]}${i >= 16 ? ' II' : ''}`,
      description: 'Consolidated business expenses submitted under Rare Global Food Trading Corp. policy.',
      employee_id: emp.id,
      branch_id: emp.branch_id,
      period_start: isoDateDaysAgo(startDays + 7),
      period_end: isoDateDaysAgo(startDays),
      currency: 'AED',
      expense_ids: slice.map((e) => e.id),
      advances_applied: advApplied > 0 ? [{ advance_id: `adv-${String((i % 12) + 1).padStart(4, '0')}`, amount_applied: toMoney(advApplied) }] : [],
      total_expense_amount: toMoney(total),
      reimbursable_total: toMoney(reimb),
      non_reimbursable_total: toMoney(nonReimb),
      total_advance_applied: toMoney(advApplied),
      amount_to_reimburse: toMoney(toReimburse),
      amount_to_return: toMoney(toReturn),
      project_id: pick(projects).id,
      status,
      approval: {
        workflow_id: 'wf-report-2l',
        entity_type: 'expense_report',
        current_step: l2Done ? 2 : l1Done ? 2 : 1,
        total_steps: 2,
        steps: [
          {
            step_number: 1,
            required_level: 'manager',
            approver_employee_id: 'emp-003',
            decision: l1Done ? 'approved' : status === 'returned' ? 'returned' : status === 'rejected' ? 'rejected' : 'pending',
            comment: l1Done ? 'Receipts verified against Gulfood itinerary.' : status === 'returned' ? 'Missing itemized folio on hotel entry.' : undefined,
            decided_at: l1Done || status === 'returned' ? isoTimeDaysAgo(2, 4) : undefined,
          },
          {
            step_number: 2,
            required_level: 'director',
            approver_employee_id: 'emp-001',
            decision: l2Done ? 'approved' : 'pending',
            decided_at: l2Done ? isoTimeDaysAgo(1, 2) : undefined,
          },
        ],
      },
      submitted_at: status !== 'draft' ? isoTimeDaysAgo(Math.max(1, i % 9), 3) : undefined,
      approved_at: l2Done ? isoTimeDaysAgo(1, 2) : undefined,
      reimbursed_at: status === 'reimbursed' ? isoTimeDaysAgo(0, 6) : undefined,
      comments: [
        { id: `rc-${i}-1`, author_id: emp.id, body: 'All VAT invoices attached in original currency.', created_at: isoTimeDaysAgo(3, 5) },
      ],
      sync: {
        zoho_org_id: zohoOrg.id,
        zoho_entity_id: status === 'draft' ? null : `zr_${zohoOrg.code.slice(-2)}_${300 + i}`,
        state: status === 'draft' ? 'local' : i === 4 ? 'failed' : i === 6 ? 'conflict' : 'synced',
        last_synced_at: status === 'draft' ? null : isoTimeDaysAgo(0, int(0, 8)),
        last_attempt_at: isoTimeDaysAgo(0, 1),
        attempts: i === 4 ? 4 : 1,
        error_code: i === 4 ? '44_RATE_LIMIT' : undefined,
        error_message: i === 4 ? 'Rate limit exceeded (100 req/min). Retry scheduled.' : undefined,
      },
      created_at: isoTimeDaysAgo(startDays + 2),
      updated_at: isoTimeDaysAgo(Math.max(0, i % 5)),
      created_by: emp.id,
      updated_by: emp.id,
      version: 1,
    });
  }

  // Trips (16 trips)
  const destinations: [string, string, Trip['travel_type']][] = [
    ['Riyadh', 'Saudi Arabia', 'international'],
    ['Mumbai', 'India', 'international'],
    ['Jeddah', 'Saudi Arabia', 'international'],
    ['Abu Dhabi', 'UAE', 'domestic'],
    ['London', 'United Kingdom', 'international'],
    ['Singapore', 'Singapore', 'international'],
    ['Sharjah', 'UAE', 'domestic'],
    ['Doha', 'Qatar', 'international'],
  ];

  const trips: Trip[] = Array.from({ length: 16 }, (_, i) => {
    const id = `trip-${String(i + 1).padStart(4, '0')}`;
    const [city, country, travel_type] = destinations[i % destinations.length];
    const emp = i < 4 ? employees[18] : pick(employees.slice(0, 24));
    const status: Trip['status'] = i < 3 ? 'submitted' : i < 8 ? 'approved' : i < 11 ? 'draft' : i === 14 ? 'cancelled' : 'closed';
    const start = isoDateDaysAgo(20 - i * 4);
    const end = isoDateDaysAgo(17 - i * 4);
    const zohoOrg = zohoOrgs.find((z) => z.id === emp.default_zoho_org_id) ?? zohoOrgs[0];
    return {
      id,
      trip_number: `TR-${String(410 + i)}`,
      trip_name: `${city} ${i % 2 === 0 ? 'Supplier Audit' : 'Buyer Summit'}`,
      employee_id: emp.id,
      travel_type,
      business_purpose: `Commercial review and retail supply negotiations in ${city}.`,
      departure: 'Dubai',
      destination_country: country,
      destination_city: city,
      start_date: start,
      end_date: end,
      is_visa_required: country === 'United Kingdom' || country === 'India',
      is_billable: i % 3 === 0,
      customer_id: i % 3 === 0 ? pick(customers).id : undefined,
      project_id: pick(projects).id,
      budget: toMoney(travel_type === 'domestic' ? int(1500, 3500) : int(5500, 14000)),
      currency: 'AED',
      other_travellers: i % 2 === 0 ? [employees[2].id] : [],
      itineraries: [
        { id: `it-${i}-1`, kind: 'flight', from: 'DXB', to: city.slice(0, 3).toUpperCase(), depart_date: start, return_date: end, preferences: 'Morning departure, aisle seat' },
        { id: `it-${i}-2`, kind: 'hotel', city, check_in: start, check_out: end, preferences: 'Near commercial district, breakfast included' },
        { id: `it-${i}-3`, kind: 'car', city, check_in: start, check_out: end, preferences: 'Sedan / airport transfer' },
      ],
      status,
      approval: {
        workflow_id: 'wf-trip-1l',
        entity_type: 'trip',
        current_step: 1,
        total_steps: 1,
        steps: [{ step_number: 1, required_level: 'manager', approver_employee_id: 'emp-003', decision: status === 'approved' || status === 'closed' ? 'approved' : status === 'submitted' ? 'pending' : 'pending' }],
      },
      comments: [],
      sync: {
        zoho_org_id: zohoOrg.id,
        zoho_entity_id: status === 'draft' ? null : `ztp_${i}`,
        state: status === 'draft' ? 'local' : 'synced',
        last_synced_at: status === 'draft' ? null : isoTimeDaysAgo(0, 2),
        last_attempt_at: isoTimeDaysAgo(0, 2),
        attempts: 1,
      },
      created_at: isoTimeDaysAgo(25),
      updated_at: isoTimeDaysAgo(2),
      created_by: emp.id,
      updated_by: emp.id,
      version: 1,
    };
  });

  // Cash advances (20 advances, incl. overdue & pending acknowledgement)
  const advances: CashAdvance[] = Array.from({ length: 20 }, (_, i) => {
    const id = `adv-${String(i + 1).padStart(4, '0')}`;
    const emp = i < 4 ? employees[18] : pick(employees.slice(0, 24));
    const req = int(1200, 6500);
    const status: CashAdvance['status'] =
      i < 4 ? 'paid' : i < 7 ? 'submitted' : i < 11 ? 'acknowledged' : i < 15 ? 'partially_settled' : i < 18 ? 'settled' : 'draft';
    const paid = ['paid', 'acknowledged', 'partially_settled', 'settled'].includes(status) ? req : 0;
    const applied = status === 'settled' ? req : status === 'partially_settled' ? Math.round(req * 0.45) : 0;
    const unapplied = Math.max(0, paid - applied);
    const dueDaysAgo = i < 5 ? int(4, 22) : -int(5, 25); // first 5 overdue
    const zohoOrg = zohoOrgs.find((z) => z.id === emp.default_zoho_org_id) ?? zohoOrgs[0];
    return {
      id,
      advance_number: `ADV-${String(42 + i).padStart(4, '0')}`,
      employee_id: emp.id,
      branch_id: emp.branch_id,
      advance_date: isoDateDaysAgo(dueDaysAgo + 30),
      due_date: isoDateDaysAgo(dueDaysAgo),
      currency: 'AED',
      requested_amount: toMoney(req),
      approved_amount: status !== 'draft' && status !== 'submitted' ? toMoney(req) : undefined,
      paid_amount: toMoney(paid),
      applied_amount: toMoney(applied),
      unapplied_amount: toMoney(unapplied),
      purpose: i % 2 === 0 ? 'Gulfood booth setup & logistics float' : 'Market visit travel & per diem advance',
      payment_account_id: 'pa-bank-enbd',
      trip_id: trips[i % trips.length].id,
      acknowledgement_status: status === 'paid' ? 'pending' : status === 'acknowledged' || status === 'partially_settled' || status === 'settled' ? 'acknowledged' : 'not_required',
      acknowledged_at: status === 'acknowledged' || status === 'settled' ? isoTimeDaysAgo(4) : undefined,
      transactions: paid > 0
        ? [{ id: `at-${i}-1`, type: 'disbursement', date: isoDateDaysAgo(dueDaysAgo + 28), amount: toMoney(paid), payment_account_id: 'pa-bank-enbd', reference: `TRF-${8810 + i}`, direction: 'debit', posted_by: 'emp-001' }]
        : [],
      report_ids: applied > 0 ? [reports[i % reports.length].id] : [],
      status,
      approval: {
        workflow_id: 'wf-adv-2l',
        entity_type: 'cash_advance',
        current_step: status === 'submitted' ? 1 : 2,
        total_steps: 2,
        steps: [
          { step_number: 1, required_level: 'manager', approver_employee_id: 'emp-003', decision: status === 'submitted' || status === 'draft' ? 'pending' : 'approved' },
          { step_number: 2, required_level: 'director', approver_employee_id: 'emp-001', decision: ['paid', 'acknowledged', 'partially_settled', 'settled'].includes(status) ? 'approved' : 'pending' },
        ],
      },
      sync: {
        zoho_org_id: zohoOrg.id,
        zoho_entity_id: status === 'draft' ? null : `zadv_${i}`,
        state: status === 'draft' ? 'local' : 'synced',
        last_synced_at: status === 'draft' ? null : isoTimeDaysAgo(0, 3),
        last_attempt_at: isoTimeDaysAgo(0, 3),
        attempts: 1,
      },
      created_at: isoTimeDaysAgo(dueDaysAgo + 30),
      updated_at: isoTimeDaysAgo(1),
      created_by: emp.id,
      updated_by: emp.id,
      version: 1,
    };
  });

  // Purchase Requests (18 local-only PRs with 4-level approval)
  const prStatuses: PurchaseRequest['status'][] = [
    'in_approval', 'in_approval', 'submitted', 'approved', 'ordered', 'received', 'draft', 'returned', 'closed',
  ];
  const purchaseRequests: PurchaseRequest[] = Array.from({ length: 18 }, (_, i) => {
    const id = `pr-${String(i + 1).padStart(4, '0')}`;
    const emp = i < 4 ? employees[18] : pick(employees.slice(0, 26));
    const status = i < 4 ? 'in_approval' : pick(prStatuses);
    const items = [
      { id: `pri-${i}-1`, line_number: 1, item_name: i % 2 === 0 ? 'Insulated Cold-Chain Crates (40L)' : 'Vacuum Food Pouches (500pk)', description: 'Food-grade certified stock', quantity: String(int(10, 40)), unit: 'pcs', estimated_unit_cost: toMoney(int(45, 160)), category_id: 'cat-17' },
      { id: `pri-${i}-2`, line_number: 2, item_name: 'Thermal Barcode Labels', description: 'Direct thermal rolls 100x150mm', quantity: String(int(4, 15)), unit: 'rolls', estimated_unit_cost: toMoney(int(25, 65)), category_id: 'cat-10' },
    ];
    const total = items.reduce((acc, it) => acc + parseFloat(it.quantity) * parseFloat(it.estimated_unit_cost ?? '0'), 0);
    const stepDone = status === 'approved' || status === 'ordered' || status === 'received' || status === 'closed' ? 4 : status === 'in_approval' ? (i % 3) + 1 : 0;

    return {
      id,
      pr_number: `PR-2026-${String(113 + i).padStart(4, '0')}`,
      requester_employee_id: emp.id,
      branch_id: emp.branch_id,
      department_id: emp.department_id,
      expected_date: isoDateDaysAgo(-int(3, 21)),
      currency: 'AED',
      notes: 'Required prior to Q1 Gulfood fulfilment surge.',
      items,
      estimated_total: toMoney(total),
      status,
      approval: {
        workflow_id: 'wf-pr-4l',
        entity_type: 'purchase_request',
        current_step: Math.min(4, stepDone + 1),
        total_steps: 4,
        steps: [
          { step_number: 1, required_level: 'director', approver_employee_id: 'emp-001', decision: stepDone >= 1 ? 'approved' : 'pending', decided_at: stepDone >= 1 ? isoTimeDaysAgo(3) : undefined },
          { step_number: 2, required_level: 'manager', approver_employee_id: 'emp-003', decision: stepDone >= 2 ? 'approved' : 'pending', decided_at: stepDone >= 2 ? isoTimeDaysAgo(2) : undefined },
          { step_number: 3, required_level: 'supervisor', approver_employee_id: 'emp-009', decision: stepDone >= 3 ? 'approved' : 'pending', decided_at: stepDone >= 3 ? isoTimeDaysAgo(1) : undefined },
          { step_number: 4, required_level: 'associate', approver_employee_id: 'emp-019', decision: stepDone >= 4 ? 'approved' : 'pending', decided_at: stepDone >= 4 ? isoTimeDaysAgo(0, 6) : undefined },
        ],
      },
      procurement_notified_at: stepDone >= 4 ? isoTimeDaysAgo(0, 5) : undefined,
      ordered_at: ['ordered', 'received', 'closed'].includes(status) ? isoTimeDaysAgo(0, 3) : undefined,
      received_at: ['received', 'closed'].includes(status) ? isoTimeDaysAgo(0, 1) : undefined,
      comments: [],
      sync: { zoho_org_id: null, zoho_entity_id: null, state: 'local', last_synced_at: null, last_attempt_at: null, attempts: 0, local_only: true },
      created_at: isoTimeDaysAgo(int(2, 18)),
      updated_at: isoTimeDaysAgo(0, 4),
      created_by: emp.id,
      updated_by: emp.id,
      version: 1,
    };
  });

  // Reimbursements (12 batches)
  const reimbursements: Reimbursement[] = Array.from({ length: 12 }, (_, i) => {
    const id = `rmb-${String(i + 1).padStart(4, '0')}`;
    const rep = reports[i % reports.length];
    const amt = Math.max(450, parseFloat(rep.amount_to_reimburse));
    const status: Reimbursement['status'] = i < 3 ? 'partially_paid' : i < 9 ? 'paid' : 'pending';
    const paid = status === 'paid' ? amt : status === 'partially_paid' ? Math.round(amt * 0.5) : 0;
    return {
      id,
      reimbursement_number: `RMB-${String(801 + i)}`,
      employee_id: rep.employee_id,
      currency: 'AED',
      amount: toMoney(amt),
      paid_amount: toMoney(paid),
      status,
      payment_method: i % 4 === 0 ? 'payroll' : 'bank_transfer',
      items: [{ report_id: rep.id, amount: toMoney(amt) }],
      payments: paid > 0 ? [{ id: `rp-${i}`, date: isoDateDaysAgo(i + 1), amount: toMoney(paid), payment_account_id: 'pa-bank-enbd', reference: `ENBD-${5400 + i}` }] : [],
      notes: status === 'partially_paid' ? 'First tranche disbursed; balance queued for Friday payroll run.' : undefined,
      sync: { zoho_org_id: rep.sync.zoho_org_id, zoho_entity_id: status === 'paid' ? `zrmb_${i}` : null, state: status === 'paid' ? 'synced' : 'local', last_synced_at: status === 'paid' ? isoTimeDaysAgo(1) : null, last_attempt_at: isoTimeDaysAgo(1), attempts: 1 },
      created_at: isoTimeDaysAgo(i + 3),
      updated_at: isoTimeDaysAgo(i),
      created_by: 'emp-001',
      updated_by: 'emp-001',
      version: 1,
    };
  });

  // Revolving funds (4 funds + ledger rows)
  const funds: RevolvingFund[] = [
    { id: 'fnd-01', code: 'RF-LOG', name: 'RARE Logistics petty cash', branch_id: 'br-rare', department_id: 'dept-log', custodian_employee_id: 'emp-009', currency: 'AED', allocated_amount: '15000.0000', available_balance: '6420.5000', status: 'active' },
    { id: 'fnd-02', code: 'RF-MSSI', name: 'MSSI Store float', branch_id: 'br-mssi', department_id: 'dept-sup', custodian_employee_id: 'emp-010', currency: 'AED', allocated_amount: '10000.0000', available_balance: '1480.0000', status: 'active' },
    { id: 'fnd-03', code: 'RF-PRC', name: 'Procurement urgent fund', branch_id: 'br-rare', department_id: 'dept-prc', custodian_employee_id: 'emp-003', currency: 'AED', allocated_amount: '25000.0000', available_balance: '18240.0000', status: 'active' },
    { id: 'fnd-04', code: 'RF-EVT', name: 'Events & tasting float', branch_id: 'br-rare', department_id: 'dept-sal', custodian_employee_id: 'emp-019', currency: 'AED', allocated_amount: '8000.0000', available_balance: '4850.0000', status: 'active' },
  ];

  const fundTransactions: RevolvingFundTransaction[] = [];
  funds.forEach((f, fi) => {
    fundTransactions.push({ id: `ft-${fi}-0`, fund_id: f.id, date: isoDateDaysAgo(60), type: 'allocation', direction: 'credit', amount: f.allocated_amount, payment_account_id: 'pa-bank-enbd', reference: `OPEN-${f.code}`, posted_by: 'emp-001' });
    for (let j = 1; j <= 10; j++) {
      const isRep = j % 4 === 0;
      fundTransactions.push({
        id: `ft-${fi}-${j}`,
        fund_id: f.id,
        date: isoDateDaysAgo(55 - j * 5),
        type: isRep ? 'replenishment' : 'expense',
        direction: isRep ? 'credit' : 'debit',
        amount: toMoney(isRep ? int(1800, 3200) : int(220, 1280)),
        expense_id: !isRep ? expenses[(fi * 10 + j) % expenses.length].id : undefined,
        reference: `${isRep ? 'REPL' : 'VCH'}-${fi}${j}4`,
        posted_by: isRep ? 'emp-001' : f.custodian_employee_id,
      });
    }
  });

  // Corporate cards & transactions
  const cards: CorporateCard[] = [
    { id: 'crd-01', holder_employee_id: 'emp-001', masked_number: '•••• 4421', network: 'Visa Corporate', limit: '45000.0000', currency: 'AED', status: 'active' },
    { id: 'crd-02', holder_employee_id: 'emp-002', masked_number: '•••• 7745', network: 'Mastercard Exec', limit: '35000.0000', currency: 'USD', status: 'active' },
    { id: 'crd-03', holder_employee_id: 'emp-003', masked_number: '•••• 9012', network: 'Visa Fleet', limit: '18000.0000', currency: 'AED', status: 'active' },
    { id: 'crd-04', holder_employee_id: 'emp-004', masked_number: '•••• 3180', network: 'Visa Corporate', limit: '15000.0000', currency: 'AED', status: 'active' },
    { id: 'crd-05', holder_employee_id: 'emp-009', masked_number: '•••• 6629', network: 'Visa Fleet', limit: '12000.0000', currency: 'AED', status: 'active' },
    { id: 'crd-06', holder_employee_id: 'emp-019', masked_number: '•••• 1104', network: 'Visa Retail', limit: '8000.0000', currency: 'AED', status: 'frozen' },
  ];

  const cardTransactions: CardTransaction[] = Array.from({ length: 48 }, (_, i) => {
    const crd = cards[i % cards.length];
    const mer = pick(merchants);
    const status: CardTransaction['status'] = i < 16 ? 'unmatched' : i < 24 ? 'missing_receipt' : i < 44 ? 'matched' : 'personal';
    return {
      id: `ctx-${String(i + 1).padStart(4, '0')}`,
      card_id: crd.id,
      date: isoDateDaysAgo(int(0, 35)),
      merchant: mer.name,
      amount: toMoney(int(48, 1850)),
      currency: crd.currency,
      status,
      matched_expense_id: status === 'matched' ? expenses[i % expenses.length].id : undefined,
    };
  });

  // Sync jobs / failures / webhooks / conflicts
  const syncJobs: SyncJob[] = [
    { id: 'sj-01', entity_type: 'expense', entity_id: 'exp-0004', entity_label: 'EXP-000234', action: 'create', zoho_org_id: 'zo-04', attempts: 3, state: 'failed', error_code: 'MAPPING_MISSING', error_message: 'Category "Parking & tolls" has no Zoho ID in Z-04.', payload: { total: 42.0, currency_code: 'AED' } },
    { id: 'sj-02', entity_type: 'report', entity_id: 'rep-0005', entity_label: 'ER-00062', action: 'submit', zoho_org_id: 'zo-05', attempts: 4, next_attempt_at: isoTimeDaysAgo(0, -1), state: 'failed', error_code: '44_RATE_LIMIT', error_message: 'Rate limit exceeded (100 req/min). Exponential backoff active.', payload: { report_number: 'ER-00062' } },
    { id: 'sj-03', entity_type: 'expense', entity_id: 'exp-0019', entity_label: 'EXP-000249', action: 'update', zoho_org_id: 'zo-09', attempts: 5, state: 'failed', error_code: '401_TOKEN_EXPIRED', error_message: 'OAuth refresh token revoked for Z-09 · RARE Events.', payload: { expense_id: 'ze_09_88019' } },
    { id: 'sj-04', entity_type: 'expense', entity_id: 'exp-0028', entity_label: 'EXP-000258', action: 'upload_receipt', zoho_org_id: 'zo-07', attempts: 2, state: 'failed', error_code: '1070_CONCURRENT', error_message: 'Too many concurrent API calls on Z-07.', payload: { file_name: 'invoice-enoc.svg' } },
    { id: 'sj-05', entity_type: 'expense', entity_id: 'exp-0033', entity_label: 'EXP-000263', action: 'create', zoho_org_id: 'zo-05', attempts: 1, state: 'failed', error_code: '45_DAILY_LIMIT', error_message: 'Daily API quota approaching cap (1,520 / 2,000 Standard plan).', payload: { total: 318.5 } },
    ...Array.from({ length: 14 }, (_, i) => ({
      id: `sj-q-${i}`,
      entity_type: i % 3 === 0 ? 'report' : 'expense',
      entity_id: i % 3 === 0 ? reports[i].id : expenses[i].id,
      entity_label: i % 3 === 0 ? reports[i].report_number : expenses[i].expense_number,
      action: (i % 4 === 0 ? 'approve' : i % 2 === 0 ? 'create' : 'update') as SyncJob['action'],
      zoho_org_id: zohoOrgs[i % 6].id,
      attempts: 0,
      state: 'queued' as const,
      payload: { synced_by: 'outbox_worker' },
    })),
  ];

  const conflicts: SyncConflict[] = [
    {
      id: 'cnf-01',
      entity_type: 'expense',
      entity_id: 'exp-0008',
      entity_label: 'EXP-000238 · Carma Bistro Dubai',
      zoho_org_id: 'zo-02',
      status: 'open',
      ai_explanation: 'Zoho changed category to Travel at 10:42 after Rishi changed it to Meals at 10:40. Suggest keeping the RARE value because the attached receipt lists restaurant food items.',
      fields: [
        { field: 'category', rare_value: 'Meals', zoho_value: 'Travel', rare_changed_at: isoTimeDaysAgo(0, 3), zoho_changed_at: isoTimeDaysAgo(0, 2) },
        { field: 'reference_number', rare_value: 'CHK-40912', zoho_value: 'CB-40912', rare_changed_at: isoTimeDaysAgo(0, 3), zoho_changed_at: isoTimeDaysAgo(0, 2) },
      ],
    },
    {
      id: 'cnf-02',
      entity_type: 'report',
      entity_id: 'rep-0007',
      entity_label: 'ER-00064 · Regional fleet fuel Nov',
      zoho_org_id: 'zo-06',
      status: 'open',
      ai_explanation: 'Report name and project tag were modified inside Zoho Logistics before the RARE approval step finalized. Recommend keeping RARE project code for consistent branch reporting.',
      fields: [
        { field: 'project', rare_value: 'Q4 Cold-Chain Expansion', zoho_value: 'Fleet Telemetry Rollout', rare_changed_at: isoTimeDaysAgo(0, 5), zoho_changed_at: isoTimeDaysAgo(0, 4) },
      ],
    },
    {
      id: 'cnf-03',
      entity_type: 'expense',
      entity_id: 'exp-0022',
      entity_label: 'EXP-000252 · Al Maya Packaging',
      zoho_org_id: 'zo-03',
      status: 'open',
      ai_explanation: 'Billable flag differs between systems. Invoice customer matches Spinneys Dubai contract terms—verify with Retail Ops before finalizing.',
      fields: [
        { field: 'is_billable', rare_value: true, zoho_value: false, rare_changed_at: isoTimeDaysAgo(1, 2), zoho_changed_at: isoTimeDaysAgo(1, 1) },
      ],
    },
    {
      id: 'cnf-04',
      entity_type: 'expense',
      entity_id: 'exp-0041',
      entity_label: 'EXP-000271 · ENOC Station 1042',
      zoho_org_id: 'zo-04',
      status: 'open',
      ai_explanation: 'Tax rounding differs by AED 0.02 between Zoho VAT 5% inclusive calculation and RARE exclusive entry.',
      fields: [
        { field: 'tax_amount', rare_value: '8.4700', zoho_value: '8.4500', rare_changed_at: isoTimeDaysAgo(1, 6), zoho_changed_at: isoTimeDaysAgo(1, 4) },
      ],
    },
  ];

  const webhooks: WebhookEvent[] = Array.from({ length: 42 }, (_, i) => ({
    id: `wh-${String(i + 1).padStart(4, '0')}`,
    received_at: isoTimeDaysAgo(Math.floor(i / 6), i % 6),
    zoho_org_id: zohoOrgs[i % 8].id,
    module: pick(['expenses', 'expense_reports', 'trips', 'advancepayments']),
    event: pick(['created', 'edited', 'approved', 'submitted', 'rejected']),
    zoho_entity_id: `ze_${int(10000, 99999)}`,
    signature_valid: i !== 7 && i !== 21,
    result: i === 7 ? 'error' : i % 9 === 0 ? 'conflict' : i % 3 === 0 ? 'ignored_echo' : 'applied',
    payload: { webhook_source: 'zoho_workflow_rule', verified_hmac: i !== 7 && i !== 21 },
  }));

  const notifications: Notification[] = [
    { id: 'nt-01', type: 'approval_needed', title: '8 expense reports awaiting review', body: 'Oldest item ER-00058 has been pending for 4 days.', entity_type: 'report', entity_id: reports[0].id, read: false, created_at: isoTimeDaysAgo(0, 1) },
    { id: 'nt-02', type: 'sync_failed', title: 'Z-09 RARE Events disconnected', body: 'OAuth token expired 2 days ago. Reconnect in Sync Center.', entity_type: 'sync', entity_id: 'zo-09', read: false, created_at: isoTimeDaysAgo(0, 2) },
    { id: 'nt-03', type: 'conflict', title: '4 Zoho sync conflicts need resolution', body: 'EXP-000238 category edited in both RARE and Zoho.', entity_type: 'conflict', entity_id: 'cnf-01', read: false, created_at: isoTimeDaysAgo(0, 3) },
    { id: 'nt-04', type: 'policy_violation', title: 'Duplicate receipt flagged', body: 'EXP-000245 matches EXP-000244 within ±1% tolerance.', entity_type: 'expense', entity_id: 'exp-0015', read: false, created_at: isoTimeDaysAgo(0, 5) },
    { id: 'nt-05', type: 'advance_paid', title: 'Cash advance ready to acknowledge', body: 'Confirm receipt of ADV-0042 for Gulfood logistics.', entity_type: 'advance', entity_id: advances[0].id, read: true, created_at: isoTimeDaysAgo(1, 2) },
    { id: 'nt-06', type: 'pr_procurement', title: 'PR-2026-0117 approved at all 4 levels', body: 'Procurement notified to issue purchase order.', entity_type: 'pr', entity_id: purchaseRequests[4].id, read: true, created_at: isoTimeDaysAgo(1, 5) },
    { id: 'nt-07', type: 'reimbursed', title: 'Batch RMB-804 paid via ENBD', body: 'Reimbursement settled for Dubai Gulfood visit.', entity_type: 'reimbursement', entity_id: reimbursements[3].id, read: true, created_at: isoTimeDaysAgo(2, 1) },
  ];

  const auditEvents: AuditEvent[] = Array.from({ length: 80 }, (_, i) => {
    const actions = ['CREATE', 'UPDATE', 'SUBMIT', 'APPROVE', 'REJECT', 'SYNC', 'PAY', 'ADJUST', 'LOGIN'];
    const act = actions[i % actions.length];
    const emp = employees[i % 20];
    return {
      id: `aud-${String(i + 1).padStart(4, '0')}`,
      at: isoTimeDaysAgo(Math.floor(i / 6), i % 12),
      actor_id: act === 'SYNC' ? 'zoho' : emp.id,
      action: act,
      entity_type: act === 'PAY' ? 'reimbursement' : act === 'ADJUST' ? 'revolving_fund' : i % 3 === 0 ? 'expense_report' : 'expense',
      entity_id: i % 3 === 0 ? reports[i % reports.length].id : expenses[i % expenses.length].id,
      summary: `${act} executed on ${i % 3 === 0 ? reports[i % reports.length].report_number : expenses[i % expenses.length].expense_number} via ${act === 'SYNC' ? 'Zoho webhook' : 'web workspace'}.`,
      before: act === 'UPDATE' ? { category: 'Miscellaneous', amount: '240.0000' } : undefined,
      after: act === 'UPDATE' ? { category: 'Meals', amount: '264.5000' } : { status: act.toLowerCase() },
      source: act === 'SYNC' ? 'zoho_webhook' : i % 5 === 0 ? 'mobile' : 'web',
      ip: `10.42.${(i % 8) + 1}.${20 + (i % 90)}`,
    };
  });

  return {
    organization,
    branches,
    departments,
    costCenters,
    employees,
    zohoOrgs,
    mappings,
    categories,
    taxes,
    currencies,
    projects,
    customers,
    merchants,
    tags,
    paymentAccounts,
    expenses,
    reports,
    trips,
    advances,
    purchaseRequests,
    reimbursements,
    funds,
    fundTransactions,
    cards,
    cardTransactions,
    policies,
    workflows,
    notifications,
    auditEvents,
    syncJobs,
    webhooks,
    conflicts,
  };
}
