import { getDb } from '@/src/api/mock/db';
import { formatAmount, toMoney, toNum } from '@/src/lib/money';
import type { Expense, ExpenseReport, ReceiptExtraction } from '@/src/types';

const SAMPLE_EXTRACTIONS: Array<{ url: string; data: ReceiptExtraction }> = [
  {
    url: '/mock-receipts/receipt-dining.svg',
    data: {
      merchant: 'Carma Bistro Dubai',
      date: '2026-12-18',
      total: '539.7000',
      currency: 'AED',
      tax: '25.7000',
      language: 'EN',
      category_suggestion: [
        { category_id: 'cat-01', confidence: 94 },
        { category_id: 'cat-02', confidence: 76 },
      ],
      line_items: [
        { description: 'Grilled Hammour Fillet x2', amount: '240.0000', quantity: '2' },
        { description: 'Truffle Flatbread', amount: '68.0000', quantity: '1' },
        { description: 'Seasonal Greens Salad x2', amount: '84.0000', quantity: '2' },
        { description: 'Sparkling Water & Coffee', amount: '122.0000', quantity: '1' },
      ],
      confidence: { merchant: 97, date: 95, total: 99, tax: 92, category: 94 },
      boxes: {
        merchant: [14, 7, 72, 7],
        date: [10, 23, 38, 5],
        total: [10, 71, 80, 7],
      },
    },
  },
  {
    url: '/mock-receipts/receipt-arabic.svg',
    data: {
      merchant: 'Al Waha Hospitality (مطعم الواحة)',
      date: '2026-12-14',
      total: '487.6000',
      currency: 'SAR',
      tax: '63.6000',
      language: 'AR → EN',
      category_suggestion: [
        { category_id: 'cat-02', confidence: 91 },
        { category_id: 'cat-01', confidence: 84 },
      ],
      line_items: [
        { description: 'Mandi Platter (Large)', amount: '185.0000', quantity: '1' },
        { description: 'Grilled Mix Kebab', amount: '120.0000', quantity: '1' },
        { description: 'Fresh Mint Lemonade x4', amount: '64.0000', quantity: '4' },
        { description: 'Kunafa Sharing Dessert', amount: '55.0000', quantity: '1' },
      ],
      confidence: { merchant: 89, date: 93, total: 96, tax: 78, category: 91 },
      boxes: {
        merchant: [14, 6, 72, 10],
        date: [62, 23, 28, 5],
        total: [10, 67, 80, 8],
      },
    },
  },
  {
    url: '/mock-receipts/receipt-flight.svg',
    data: {
      merchant: 'Emirates Airline',
      date: '2026-12-12',
      total: '1910.0000',
      currency: 'AED',
      tax: '0.0000',
      language: 'EN',
      category_suggestion: [{ category_id: 'cat-03', confidence: 98 }],
      line_items: [
        { description: 'Base Airfare DXB → BOM', amount: '1420.0000', quantity: '1' },
        { description: 'Airport Facility Fee', amount: '185.0000', quantity: '1' },
        { description: 'Fuel Surcharge & Seat', amount: '305.0000', quantity: '1' },
      ],
      confidence: { merchant: 98, date: 94, total: 99, tax: 90, category: 98 },
      boxes: {
        merchant: [10, 5, 58, 7],
        date: [10, 28, 45, 5],
        total: [10, 66, 80, 8],
      },
    },
  },
  {
    url: '/mock-receipts/receipt-hotel.svg',
    data: {
      merchant: 'The Address Downtown',
      date: '2026-12-13',
      total: '2619.7500',
      currency: 'AED',
      tax: '124.7500',
      language: 'EN',
      category_suggestion: [{ category_id: 'cat-04', confidence: 97 }],
      confidence: { merchant: 97, date: 92, total: 98, tax: 86, category: 97 },
      boxes: {
        merchant: [10, 6, 52, 7],
        date: [58, 20, 32, 5],
        total: [10, 68, 80, 8],
      },
    },
  },
  {
    url: '/mock-receipts/receipt-fuel.svg',
    data: {
      merchant: 'ENOC Station 1042',
      date: '2026-12-19',
      total: '177.8400',
      currency: 'AED',
      tax: '8.4700',
      language: 'EN',
      category_suggestion: [{ category_id: 'cat-06', confidence: 95 }],
      confidence: { merchant: 96, date: 95, total: 97, tax: 84, category: 95 },
      boxes: {
        merchant: [14, 7, 72, 7],
        date: [10, 22, 46, 5],
        total: [10, 60, 80, 8],
      },
    },
  },
  {
    url: '/mock-receipts/receipt-taxi.svg',
    data: {
      merchant: 'Careem Rides',
      date: '2026-12-17',
      total: '71.9300',
      currency: 'AED',
      tax: '3.4300',
      language: 'EN',
      category_suggestion: [{ category_id: 'cat-05', confidence: 96 }],
      confidence: { merchant: 98, date: 95, total: 99, tax: 91, category: 96 },
      boxes: {
        merchant: [20, 7, 60, 7],
        date: [10, 22, 40, 5],
        total: [10, 67, 80, 8],
      },
    },
  },
  {
    url: '/mock-receipts/receipt-courier.svg',
    data: {
      merchant: 'Aramex Express',
      date: '2026-12-16',
      total: '420.0000',
      currency: 'AED',
      tax: '0.0000',
      language: 'EN',
      category_suggestion: [{ category_id: 'cat-11', confidence: 93 }],
      confidence: { merchant: 95, date: 91, total: 96, tax: 72, category: 93 },
      boxes: {
        merchant: [10, 7, 56, 7],
        date: [10, 22, 42, 5],
        total: [10, 63, 80, 8],
      },
    },
  },
  {
    url: '/mock-receipts/receipt-packaging.svg',
    data: {
      merchant: 'Al Maya Packaging',
      date: '2026-12-11',
      total: '955.5000',
      currency: 'AED',
      tax: '45.5000',
      language: 'EN',
      category_suggestion: [{ category_id: 'cat-17', confidence: 94 }],
      confidence: { merchant: 94, date: 93, total: 97, tax: 90, category: 94 },
      boxes: {
        merchant: [10, 7, 64, 7],
        date: [58, 22, 32, 5],
        total: [10, 63, 80, 8],
      },
    },
  },
];

function hashName(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return h;
}

export const aiApi = {
  async extractReceipt(fileName: string): Promise<{ url: string; data: ReceiptExtraction }> {
    await new Promise((r) => setTimeout(r, 1250));
    const lower = fileName.toLowerCase();
    const matched =
      lower.includes('arab') || lower.includes('waha') || lower.includes('riyadh')
        ? SAMPLE_EXTRACTIONS[1]
        : lower.includes('flight') || lower.includes('emirates')
          ? SAMPLE_EXTRACTIONS[2]
          : lower.includes('hotel') || lower.includes('address')
            ? SAMPLE_EXTRACTIONS[3]
            : lower.includes('fuel') || lower.includes('enoc')
              ? SAMPLE_EXTRACTIONS[4]
              : lower.includes('taxi') || lower.includes('careem') || lower.includes('uber')
                ? SAMPLE_EXTRACTIONS[5]
                : lower.includes('courier') || lower.includes('aramex')
                  ? SAMPLE_EXTRACTIONS[6]
                  : lower.includes('pack') || lower.includes('maya')
                    ? SAMPLE_EXTRACTIONS[7]
                    : SAMPLE_EXTRACTIONS[hashName(fileName) % SAMPLE_EXTRACTIONS.length];
    return matched;
  },

  suggestCategory(merchant: string): { category_id: string; name: string; confidence: number } | null {
    const db = getDb();
    const m = merchant.toLowerCase();
    let catId = '';
    let conf = 88;
    if (m.includes('careem') || m.includes('uber') || m.includes('taxi')) { catId = 'cat-05'; conf = 96; }
    else if (m.includes('emirates') || m.includes('flydubai') || m.includes('air')) { catId = 'cat-03'; conf = 97; }
    else if (m.includes('hotel') || m.includes('address') || m.includes('marriott')) { catId = 'cat-04'; conf = 95; }
    else if (m.includes('enoc') || m.includes('adnoc') || m.includes('fuel')) { catId = 'cat-06'; conf = 94; }
    else if (m.includes('bistro') || m.includes('bakery') || m.includes('cafe') || m.includes('restaurant') || m.includes('waha')) { catId = 'cat-01'; conf = 92; }
    else if (m.includes('aramex') || m.includes('dhl') || m.includes('fedex')) { catId = 'cat-11'; conf = 93; }
    else if (m.includes('pack') || m.includes('box')) { catId = 'cat-17'; conf = 91; }
    else if (m.includes('salik') || m.includes('park')) { catId = 'cat-09'; conf = 95; }
    if (!catId) return null;
    const cat = db.categories.find((c) => c.id === catId);
    return cat ? { category_id: cat.id, name: cat.name, confidence: conf } : null;
  },

  parseNaturalQuery(query: string): {
    category?: string;
    branch?: string;
    status?: string;
    minAmount?: number;
    hasPolicyIssue?: boolean;
  } {
    const q = query.toLowerCase();
    const result: ReturnType<typeof aiApi.parseNaturalQuery> = {};
    if (q.includes('meal') || q.includes('dinner') || q.includes('food')) result.category = 'Meals';
    else if (q.includes('travel') || q.includes('flight') || q.includes('airfare')) result.category = 'Airfare';
    else if (q.includes('hotel')) result.category = 'Hotel';
    else if (q.includes('fuel') || q.includes('petrol')) result.category = 'Fuel';
    else if (q.includes('taxi') || q.includes('careem')) result.category = 'Taxi & ride-hailing';
    if (q.includes('mssi')) result.branch = 'br-mssi';
    else if (q.includes('rare')) result.branch = 'br-rare';
    if (q.includes('unreported') || q.includes('not in a report')) result.status = 'unreported';
    else if (q.includes('approved')) result.status = 'approved';
    else if (q.includes('pending') || q.includes('submitted')) result.status = 'submitted';
    if (q.includes('policy') || q.includes('issue') || q.includes('violation') || q.includes('flag')) result.hasPolicyIssue = true;
    const amtMatch = q.match(/(?:over|above|>)\s*(\d+)/);
    if (amtMatch) result.minAmount = Number(amtMatch[1]);
    return result;
  },

  reviewReportForApproval(report: ExpenseReport): {
    risk: 'LOW' | 'MEDIUM' | 'HIGH';
    summary: string[];
    flags: string[];
  } {
    const db = getDb();
    const exps = db.expenses.filter((e) => report.expense_ids.includes(e.id));
    const missingReceipts = exps.filter((e) => e.documents.length === 0 && toNum(e.base_amount) > 50).length;
    const blocked = exps.filter((e) => e.policy_status === 'blocked').length;
    const warnings = exps.filter((e) => e.policy_status === 'warning').length;
    const flags: string[] = [];
    if (missingReceipts > 0) flags.push(`${missingReceipts} expense(s) missing receipt above AED 50.`);
    if (blocked > 0) flags.push(`${blocked} blocking policy violation(s) attached.`);
    if (warnings > 0) flags.push(`${warnings} warning-level threshold exceeded.`);
    if (toNum(report.total_expense_amount) > 5000) flags.push('Total exceeds AED 5,000 Director review threshold.');
    const risk: 'LOW' | 'MEDIUM' | 'HIGH' =
      blocked > 0 || missingReceipts >= 2 ? 'HIGH' : warnings > 0 || missingReceipts === 1 ? 'MEDIUM' : 'LOW';
    const summary = [
      `${exps.length} expenses totalling AED ${formatAmount(report.total_expense_amount)} (${formatAmount(report.reimbursable_total)} reimbursable).`,
      toNum(report.total_advance_applied) > 0
        ? `Advance deduction of AED ${formatAmount(report.total_advance_applied)} applied cleanly.`
        : 'No cash advances deducted on this settlement.',
      report.sync.zoho_org_id
        ? `Target sync organization verified (${db.zohoOrgs.find((z) => z.id === report.sync.zoho_org_id)?.code ?? 'Z-01'}).`
        : 'Local draft only — not pushed to Zoho yet.',
    ];
    return { risk, summary, flags };
  },

  buildReportsFromUnreported(expenses: Expense[]): Array<{
    name: string;
    period_start: string;
    period_end: string;
    expense_ids: string[];
    total: string;
  }> {
    const unreported = expenses.filter((e) => e.status === 'unreported' && !e.report_id);
    if (unreported.length === 0) return [];
    const rareGroup = unreported.filter((e) => e.branch_id === 'br-rare');
    const mssiGroup = unreported.filter((e) => e.branch_id === 'br-mssi');
    const groups: Array<{ name: string; items: Expense[] }> = [];
    if (rareGroup.length > 0) groups.push({ name: 'Dubai Gulfood & Client Ops (AI Grouped)', items: rareGroup.slice(0, 6) });
    if (mssiGroup.length > 0) groups.push({ name: 'MSSI Store & Supply Run (AI Grouped)', items: mssiGroup.slice(0, 6) });
    return groups.map((g) => {
      const dates = g.items.map((x) => x.expense_date).sort();
      const total = g.items.reduce((s, x) => s + toNum(x.base_amount), 0);
      return {
        name: g.name,
        period_start: dates[0],
        period_end: dates[dates.length - 1],
        expense_ids: g.items.map((x) => x.id),
        total: toMoney(total),
      };
    });
  },

  async chat(prompt: string, context?: string | null): Promise<{ text: string; links?: { label: string; to: string }[] }> {
    await new Promise((r) => setTimeout(r, 420));
    const db = getDb();
    const p = prompt.toLowerCase();

    if (p.includes('approval') || p.includes('waiting')) {
      const pending = db.reports.filter((r) => r.status === 'in_approval' || r.status === 'submitted');
      const total = pending.reduce((s, r) => s + toNum(r.total_expense_amount), 0);
      return {
        text: `You have ${pending.length} expense reports waiting in approval, totalling AED ${formatAmount(total)}. The oldest item is ${pending[0]?.report_number ?? 'ER-00058'} (${pending[0]?.report_name ?? ''}). Open the Approvals inbox to inspect AI pre-checks and approve or return.`,
        links: [{ label: 'Open Approvals inbox', to: '/approvals' }],
      };
    }
    if (p.includes('mssi') || p.includes('spend') || p.includes('quarter') || p.includes('travel')) {
      const mssiExp = db.expenses.filter((e) => e.branch_id === 'br-mssi');
      const total = mssiExp.reduce((s, e) => s + toNum(e.base_amount), 0);
      return {
        text: `MSSI Foods logged ${mssiExp.length} expenses totalling AED ${formatAmount(total)} across B2B and Supermarket operations. Meals and packaging represent the highest share; 3 items carry policy warnings above the daily meal cap.`,
        links: [
          { label: 'View MSSI Analytics', to: '/analytics' },
          { label: 'Inspect Expenses', to: '/expenses' },
        ],
      };
    }
    if (p.includes('overdue') || p.includes('advance')) {
      const overdue = db.advances.filter((a) => a.status === 'paid' && toNum(a.unapplied_amount) > 0);
      const sum = overdue.reduce((s, a) => s + toNum(a.unapplied_amount), 0);
      return {
        text: `${overdue.length} cash advances are currently unacknowledged or unapplied with AED ${formatAmount(sum)} outstanding. Remind custodians to attach settlement reports or record repayments in Cash Advances.`,
        links: [{ label: 'Open Cash Advances', to: '/advances' }],
      };
    }
    if (p.includes('sync') || p.includes('zoho') || p.includes('conflict') || p.includes('fail')) {
      const failed = db.syncJobs.filter((j) => j.state === 'failed').length;
      const openConflicts = db.conflicts.filter((c) => c.status === 'open').length;
      const disconnected = db.zohoOrgs.filter((o) => o.status === 'disconnected').length;
      return {
        text: `${10 - disconnected} of 10 Zoho organizations are reachable. There are ${failed} failed outbound jobs (rate limit, missing category mapping, expired OAuth on Z-09) and ${openConflicts} open field conflicts awaiting side-by-side resolution.`,
        links: [{ label: 'Open Sync Center', to: '/sync' }],
      };
    }
    if (p.includes('policy') || p.includes('limit') || p.includes('dinner') || p.includes('meal')) {
      return {
        text: `Under policy POL-MEAL-300, standard meals above AED 300.00 require manager justification. Client entertainment above AED 800.00 (POL-ENT-800) must include an attendee list. Receipts are mandatory for every expense above AED 50.00 (POL-REC-50).`,
        links: [{ label: 'Review Policies in Settings', to: '/settings' }],
      };
    }
    if (p.includes('receipt') || p.includes('create') || p.includes('scan')) {
      return {
        text: `Drop one or more receipts into the Scanner to extract merchant, date, currency, tax, and line items automatically with bounding-box verification and live policy checks.`,
        links: [{ label: 'Launch Receipt Scanner', to: '/expenses/scan' }],
      };
    }
    return {
      text: `Context ${context ?? 'Workspace'} reviewed. I checked ${db.expenses.length} expenses, ${db.reports.length} reports, and 10 Zoho organization connections. Ask about pending approvals, MSSI spend, overdue advances, policy limits, or sync failures.`,
      links: [
        { label: 'Expenses', to: '/expenses' },
        { label: 'Analytics', to: '/analytics' },
      ],
    };
  },
};
