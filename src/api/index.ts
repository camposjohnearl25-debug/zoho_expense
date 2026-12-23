import { mutateDb, getDb } from '@/src/api/mock/db';
import { triggerSyncTransition, withLatency } from '@/src/api/client';
import { toMoney, toNum, DEFAULT_FX_TO_AED } from '@/src/lib/money';
import type {
  CardTransaction,
  CashAdvance,
  Currency,
  Expense,
  ExpenseReport,
  PurchaseRequest,
  Reimbursement,
  RevolvingFundTransaction,
  SyncConflict,
  Trip,
} from '@/src/types';

export const rareApi = {
  // Expenses
  async createExpense(input: Partial<Expense> & { merchant_name: string; amount: string; currency: Currency; employee_id: string; branch_id: string }): Promise<Expense> {
    return withLatency(() => {
      const db = getDb();
      const rate = DEFAULT_FX_TO_AED[input.currency] ?? 1;
      const numAmt = toNum(input.amount);
      const baseAmt = numAmt * rate;
      const hasReceipt = (input.documents?.length ?? 0) > 0;
      const violations: Expense['violations'] = [];
      const now = new Date().toISOString();
      const id = `exp-${Date.now()}`;
      const number = `EXP-${String(231 + db.expenses.length + 1).padStart(6, '0')}`;

      if (!hasReceipt && baseAmt > 50) {
        violations.push({
          id: `viol-${Date.now()}-r`,
          policy_id: 'pol-02',
          entity_type: 'expense',
          entity_id: id,
          severity: 'blocking',
          message: 'Receipt missing for expense over AED 50.00.',
          status: 'open',
        });
      }
      if (input.category_id === 'cat-01' && baseAmt > 300) {
        violations.push({
          id: `viol-${Date.now()}-m`,
          policy_id: 'pol-01',
          entity_type: 'expense',
          entity_id: id,
          severity: 'warning',
          message: `Over daily meals limit (AED 300.00; entered AED ${baseAmt.toFixed(2)}).`,
          status: 'open',
        });
      }

      const policy_status: Expense['policy_status'] = violations.some((v) => v.severity === 'blocking')
        ? 'blocked'
        : violations.length > 0
          ? 'warning'
          : 'ok';

      const exp: Expense = {
        id,
        expense_number: number,
        employee_id: input.employee_id,
        expense_type: input.expense_type ?? 'standard',
        expense_date: input.expense_date ?? now.slice(0, 10),
        merchant_name: input.merchant_name,
        amount: toMoney(numAmt),
        currency: input.currency,
        exchange_rate: String(rate),
        base_amount: toMoney(baseAmt),
        tax_id: input.tax_id ?? 'tax-vat5',
        tax_amount: input.tax_amount ?? toMoney(input.currency === 'AED' ? numAmt * 0.05 : 0),
        is_inclusive_tax: input.is_inclusive_tax ?? false,
        category_id: input.category_id ?? 'cat-01',
        line_items: input.line_items ?? [],
        splits: input.splits ?? [],
        documents: input.documents ?? [],
        payment_account_id: input.payment_account_id ?? 'pa-personal',
        is_reimbursable: input.is_reimbursable ?? true,
        is_billable: input.is_billable ?? false,
        incurred_for: input.incurred_for ?? 'business',
        branch_id: input.branch_id,
        business_type: input.business_type ?? 'b2b',
        department_id: input.department_id,
        project_id: input.project_id,
        customer_id: input.customer_id,
        reference_number: input.reference_number,
        purchase_request_id: input.purchase_request_id,
        advance_id: input.advance_id,
        revolving_fund_id: input.revolving_fund_id,
        report_id: input.report_id ?? null,
        description: input.description,
        mileage: input.mileage,
        per_diem: input.per_diem,
        status: input.report_id ? 'submitted' : 'unreported',
        policy_status,
        violations,
        receipt_match_status: hasReceipt ? 'matched' : 'no_receipt',
        comments: [],
        sync: {
          zoho_org_id: input.sync?.zoho_org_id ?? 'zo-01',
          zoho_entity_id: null,
          state: 'queued',
          last_synced_at: null,
          last_attempt_at: now,
          attempts: 0,
        },
        created_at: now,
        updated_at: now,
        created_by: input.employee_id,
        updated_by: input.employee_id,
        version: 1,
      };

      mutateDb((d) => {
        d.expenses.unshift(exp);
        if (exp.revolving_fund_id) {
          const fund = d.funds.find((f) => f.id === exp.revolving_fund_id);
          if (fund) {
            fund.available_balance = toMoney(Math.max(0, toNum(fund.available_balance) - baseAmt));
            d.fundTransactions.unshift({
              id: `ft-${Date.now()}`,
              fund_id: fund.id,
              date: exp.expense_date,
              type: 'expense',
              direction: 'debit',
              amount: exp.base_amount,
              expense_id: exp.id,
              reference: exp.expense_number,
              posted_by: exp.employee_id,
            });
          }
        }
        d.auditEvents.unshift({
          id: `aud-${Date.now()}`,
          at: now,
          actor_id: exp.employee_id,
          action: 'CREATE',
          entity_type: 'expense',
          entity_id: exp.id,
          summary: `Created ${exp.expense_number} (${exp.merchant_name} · ${exp.currency} ${toNum(exp.amount).toFixed(2)}).`,
          source: 'web',
        });
      });

      triggerSyncTransition('expense', exp.id, exp.expense_number, (state, code, msg) => {
        mutateDb((d) => {
          const target = d.expenses.find((x) => x.id === exp.id);
          if (!target) return;
          target.sync.state = state;
          target.sync.last_attempt_at = new Date().toISOString();
          if (state === 'synced') {
            target.sync.last_synced_at = new Date().toISOString();
            target.sync.zoho_entity_id = `ze_${Math.floor(100000 + Math.random() * 900000)}`;
          } else if (state === 'failed') {
            target.sync.error_code = code;
            target.sync.error_message = msg;
            target.sync.attempts += 1;
            d.syncJobs.unshift({
              id: `sj-${Date.now()}`,
              entity_type: 'expense',
              entity_id: exp.id,
              entity_label: exp.expense_number,
              action: 'create',
              zoho_org_id: target.sync.zoho_org_id ?? 'zo-01',
              attempts: 1,
              state: 'failed',
              error_code: code,
              error_message: msg,
              payload: { merchant: exp.merchant_name, total: exp.amount },
            });
          }
        });
      });

      return exp;
    });
  },

  async updateExpense(id: string, patch: Partial<Expense>): Promise<void> {
    return withLatency(() => {
      mutateDb((d) => {
        const exp = d.expenses.find((e) => e.id === id);
        if (!exp) return;
        Object.assign(exp, patch);
        exp.updated_at = new Date().toISOString();
        exp.version += 1;
      });
    });
  },

  async deleteExpense(id: string): Promise<void> {
    return withLatency(() => {
      mutateDb((d) => {
        d.expenses = d.expenses.filter((e) => e.id !== id);
      });
    });
  },

  async addExpenseComment(id: string, authorId: string, body: string): Promise<void> {
    return withLatency(() => {
      mutateDb((d) => {
        const exp = d.expenses.find((e) => e.id === id);
        if (!exp) return;
        exp.comments.push({ id: `cmt-${Date.now()}`, author_id: authorId, body, created_at: new Date().toISOString() });
      });
    });
  },

  // Reports
  async createReport(input: {
    report_name: string;
    employee_id: string;
    branch_id: string;
    period_start: string;
    period_end: string;
    expense_ids: string[];
    zoho_org_id: string;
    description?: string;
    project_id?: string;
    customer_id?: string;
    check_issued_file_name?: string;
    check_number?: string;
    apv_number?: string;
  }): Promise<ExpenseReport> {
    return withLatency(() => {
      const now = new Date().toISOString();
      const db = getDb();
      const id = `rep-${Date.now()}`;
      const selected = db.expenses.filter((e) => input.expense_ids.includes(e.id));
      const total = selected.reduce((s, e) => s + toNum(e.base_amount), 0);
      const reimb = selected.filter((e) => e.is_reimbursable).reduce((s, e) => s + toNum(e.base_amount), 0);
      const report: ExpenseReport = {
        id,
        report_number: `ER-${String(58 + db.reports.length + 1).padStart(5, '0')}`,
        report_name: input.report_name,
        description: input.description,
        employee_id: input.employee_id,
        branch_id: input.branch_id,
        period_start: input.period_start,
        period_end: input.period_end,
        currency: 'AED',
        expense_ids: input.expense_ids,
        advances_applied: [],
        total_expense_amount: toMoney(total),
        reimbursable_total: toMoney(reimb),
        non_reimbursable_total: toMoney(Math.max(0, total - reimb)),
        total_advance_applied: '0.0000',
        amount_to_reimburse: toMoney(reimb),
        amount_to_return: '0.0000',
        project_id: input.project_id,
        customer_id: input.customer_id,
        check_issued_file_name: input.check_issued_file_name,
        check_number: input.check_number,
        apv_number: input.apv_number,
        status: 'draft',
        approval: {
          workflow_id: 'wf-report-2l',
          entity_type: 'expense_report',
          current_step: 1,
          total_steps: 2,
          steps: [
            { step_number: 1, required_level: 'manager', approver_employee_id: 'emp-003', decision: 'pending' },
            { step_number: 2, required_level: 'director', approver_employee_id: 'emp-001', decision: 'pending' },
          ],
        },
        comments: [],
        sync: {
          zoho_org_id: input.zoho_org_id,
          zoho_entity_id: null,
          state: 'local',
          last_synced_at: null,
          last_attempt_at: null,
          attempts: 0,
        },
        created_at: now,
        updated_at: now,
        created_by: input.employee_id,
        updated_by: input.employee_id,
        version: 1,
      };
      mutateDb((d) => {
        d.reports.unshift(report);
        d.expenses.forEach((e) => {
          if (input.expense_ids.includes(e.id)) e.report_id = id;
        });
      });
      return report;
    });
  },

  async recalcReport(reportId: string): Promise<void> {
    mutateDb((d) => {
      const r = d.reports.find((x) => x.id === reportId);
      if (!r) return;
      const exps = d.expenses.filter((e) => r.expense_ids.includes(e.id));
      const total = exps.reduce((s, e) => s + toNum(e.base_amount), 0);
      const reimb = exps.filter((e) => e.is_reimbursable).reduce((s, e) => s + toNum(e.base_amount), 0);
      const adv = r.advances_applied.reduce((s, a) => s + toNum(a.amount_applied), 0);
      r.total_expense_amount = toMoney(total);
      r.reimbursable_total = toMoney(reimb);
      r.non_reimbursable_total = toMoney(Math.max(0, total - reimb));
      r.total_advance_applied = toMoney(adv);
      r.amount_to_reimburse = toMoney(Math.max(0, reimb - adv));
      r.amount_to_return = toMoney(Math.max(0, adv - reimb));
      r.updated_at = new Date().toISOString();
    });
  },

  async decideReport(reportId: string, actorId: string, decision: 'approved' | 'rejected' | 'returned', comment?: string): Promise<void> {
    return withLatency(() => {
      mutateDb((d) => {
        const r = d.reports.find((x) => x.id === reportId);
        if (!r) return;
        const now = new Date().toISOString();
        const step = r.approval.steps.find((s) => s.step_number === r.approval.current_step) ?? r.approval.steps[0];
        if (step) {
          step.decision = decision;
          step.comment = comment;
          step.decided_at = now;
        }
        if (decision === 'approved') {
          if (r.approval.current_step < r.approval.total_steps) {
            r.approval.current_step += 1;
            r.status = 'in_approval';
          } else {
            r.status = 'approved';
            r.approved_at = now;
          }
        } else {
          r.status = decision;
        }
        r.updated_at = now;
        d.auditEvents.unshift({
          id: `aud-${Date.now()}`,
          at: now,
          actor_id: actorId,
          action: decision.toUpperCase(),
          entity_type: 'expense_report',
          entity_id: r.id,
          summary: `${r.report_number} ${decision} at L${step?.step_number ?? 1}${comment ? `: "${comment}"` : '.'}`,
          source: 'web',
        });
      });
    });
  },

  async submitReport(reportId: string): Promise<void> {
    return withLatency(() => {
      mutateDb((d) => {
        const r = d.reports.find((x) => x.id === reportId);
        if (!r) return;
        r.status = 'in_approval';
        r.submitted_at = new Date().toISOString();
        r.sync.state = 'queued';
      });
      triggerSyncTransition('report', reportId, 'Report', (state) => {
        mutateDb((d) => {
          const r = d.reports.find((x) => x.id === reportId);
          if (r) {
            r.sync.state = state;
            if (state === 'synced') r.sync.last_synced_at = new Date().toISOString();
          }
        });
      });
    });
  },

  async recallReport(reportId: string): Promise<void> {
    return withLatency(() => {
      mutateDb((d) => {
        const r = d.reports.find((x) => x.id === reportId);
        if (!r) return;
        r.status = 'recalled';
        r.updated_at = new Date().toISOString();
      });
    });
  },

  // Reimbursements
  async createReimbursement(reportId: string, actorId: string, paymentMethod: Reimbursement['payment_method'], reference: string, partialAmount?: number): Promise<void> {
    return withLatency(() => {
      mutateDb((d) => {
        const r = d.reports.find((x) => x.id === reportId);
        if (!r) return;
        const fullAmt = toNum(r.amount_to_reimburse) || toNum(r.total_expense_amount);
        const payAmt = partialAmount !== undefined ? Math.min(fullAmt, partialAmount) : fullAmt;
        const now = new Date().toISOString();
        const isFull = payAmt >= fullAmt;
        const rmb: Reimbursement = {
          id: `rmb-${Date.now()}`,
          reimbursement_number: `RMB-${801 + d.reimbursements.length + 1}`,
          employee_id: r.employee_id,
          currency: 'AED',
          amount: toMoney(fullAmt),
          paid_amount: toMoney(payAmt),
          status: isFull ? 'paid' : 'partially_paid',
          payment_method: paymentMethod,
          items: [{ report_id: r.id, amount: toMoney(fullAmt) }],
          payments: [{ id: `rp-${Date.now()}`, date: now.slice(0, 10), amount: toMoney(payAmt), payment_account_id: 'pa-bank-enbd', reference }],
          sync: { zoho_org_id: r.sync.zoho_org_id, zoho_entity_id: null, state: 'synced', last_synced_at: now, last_attempt_at: now, attempts: 1 },
          created_at: now,
          updated_at: now,
          created_by: actorId,
          updated_by: actorId,
          version: 1,
        };
        d.reimbursements.unshift(rmb);
        if (isFull) {
          r.status = 'reimbursed';
          r.reimbursed_at = now;
        }
        d.auditEvents.unshift({
          id: `aud-${Date.now()}`,
          at: now,
          actor_id: actorId,
          action: 'PAY',
          entity_type: 'reimbursement',
          entity_id: rmb.id,
          summary: `Recorded ${isFull ? 'full' : 'partial'} payout of AED ${payAmt.toFixed(2)} for ${r.report_number} (${reference}).`,
          source: 'web',
        });
      });
    });
  },

  // Advances
  async createAdvance(input: { employee_id: string; branch_id: string; amount: string; purpose: string; due_date: string }): Promise<CashAdvance> {
    return withLatency(() => {
      const now = new Date().toISOString();
      const db = getDb();
      const adv: CashAdvance = {
        id: `adv-${Date.now()}`,
        advance_number: `ADV-${String(42 + db.advances.length + 1).padStart(4, '0')}`,
        employee_id: input.employee_id,
        branch_id: input.branch_id,
        advance_date: now.slice(0, 10),
        due_date: input.due_date,
        currency: 'AED',
        requested_amount: toMoney(toNum(input.amount)),
        paid_amount: '0.0000',
        applied_amount: '0.0000',
        unapplied_amount: '0.0000',
        purpose: input.purpose,
        acknowledgement_status: 'not_required',
        transactions: [],
        report_ids: [],
        status: 'submitted',
        approval: {
          workflow_id: 'wf-adv-2l',
          entity_type: 'cash_advance',
          current_step: 1,
          total_steps: 2,
          steps: [
            { step_number: 1, required_level: 'manager', approver_employee_id: 'emp-003', decision: 'pending' },
            { step_number: 2, required_level: 'director', approver_employee_id: 'emp-001', decision: 'pending' },
          ],
        },
        sync: { zoho_org_id: 'zo-01', zoho_entity_id: null, state: 'queued', last_synced_at: null, last_attempt_at: now, attempts: 0 },
        created_at: now,
        updated_at: now,
        created_by: input.employee_id,
        updated_by: input.employee_id,
        version: 1,
      };
      mutateDb((d) => {
        d.advances.unshift(adv);
      });
      return adv;
    });
  },

  async acknowledgeAdvance(id: string): Promise<void> {
    return withLatency(() => {
      mutateDb((d) => {
        const a = d.advances.find((x) => x.id === id);
        if (!a) return;
        a.acknowledgement_status = 'acknowledged';
        a.acknowledged_at = new Date().toISOString();
        a.status = 'acknowledged';
      });
    });
  },

  async disburseAdvance(id: string, actorId: string, ref: string): Promise<void> {
    return withLatency(() => {
      mutateDb((d) => {
        const a = d.advances.find((x) => x.id === id);
        if (!a) return;
        const amt = a.approved_amount ?? a.requested_amount;
        a.approved_amount = amt;
        a.paid_amount = amt;
        a.unapplied_amount = amt;
        a.status = 'paid';
        a.acknowledgement_status = 'pending';
        a.transactions.push({
          id: `at-${Date.now()}`,
          type: 'disbursement',
          date: new Date().toISOString().slice(0, 10),
          amount: amt,
          payment_account_id: 'pa-bank-enbd',
          reference: ref,
          direction: 'debit',
          posted_by: actorId,
        });
      });
    });
  },

  // Purchase Requests
  async createPurchaseRequest(input: {
    requester_employee_id: string;
    branch_id: string;
    expected_date: string;
    notes: string;
    items: { item_name: string; quantity: string; unit: string; estimated_unit_cost: string }[];
  }): Promise<PurchaseRequest> {
    return withLatency(() => {
      const now = new Date().toISOString();
      const db = getDb();
      const total = input.items.reduce((s, it) => s + toNum(it.quantity) * toNum(it.estimated_unit_cost), 0);
      const pr: PurchaseRequest = {
        id: `pr-${Date.now()}`,
        pr_number: `PR-2026-${String(113 + db.purchaseRequests.length + 1).padStart(4, '0')}`,
        requester_employee_id: input.requester_employee_id,
        branch_id: input.branch_id,
        expected_date: input.expected_date,
        currency: 'AED',
        notes: input.notes,
        items: input.items.map((it, i) => ({
          id: `pri-${Date.now()}-${i}`,
          line_number: i + 1,
          item_name: it.item_name,
          quantity: it.quantity,
          unit: it.unit,
          estimated_unit_cost: toMoney(toNum(it.estimated_unit_cost)),
        })),
        estimated_total: toMoney(total),
        status: 'in_approval',
        approval: {
          workflow_id: 'wf-pr-4l',
          entity_type: 'purchase_request',
          current_step: 1,
          total_steps: 4,
          steps: [
            { step_number: 1, required_level: 'director', approver_employee_id: 'emp-001', decision: 'pending' },
            { step_number: 2, required_level: 'manager', approver_employee_id: 'emp-003', decision: 'pending' },
            { step_number: 3, required_level: 'supervisor', approver_employee_id: 'emp-009', decision: 'pending' },
            { step_number: 4, required_level: 'associate', approver_employee_id: 'emp-019', decision: 'pending' },
          ],
        },
        comments: [],
        sync: { zoho_org_id: null, zoho_entity_id: null, state: 'local', last_synced_at: null, last_attempt_at: null, attempts: 0, local_only: true },
        created_at: now,
        updated_at: now,
        created_by: input.requester_employee_id,
        updated_by: input.requester_employee_id,
        version: 1,
      };
      mutateDb((d) => {
        d.purchaseRequests.unshift(pr);
      });
      return pr;
    });
  },

  async decidePR(id: string, decision: 'approved' | 'rejected' | 'returned'): Promise<void> {
    return withLatency(() => {
      mutateDb((d) => {
        const pr = d.purchaseRequests.find((p) => p.id === id);
        if (!pr) return;
        const now = new Date().toISOString();
        const step = pr.approval.steps.find((s) => s.step_number === pr.approval.current_step);
        if (step) {
          step.decision = decision;
          step.decided_at = now;
        }
        if (decision === 'approved') {
          if (pr.approval.current_step < pr.approval.total_steps) {
            pr.approval.current_step += 1;
            pr.status = 'in_approval';
          } else {
            pr.status = 'approved';
            pr.procurement_notified_at = now;
            d.notifications.unshift({
              id: `nt-${Date.now()}`,
              type: 'pr_procurement',
              title: `${pr.pr_number} approved at all 4 levels`,
              body: 'Procurement team notified to issue purchase order.',
              entity_type: 'pr',
              entity_id: pr.id,
              read: false,
              created_at: now,
            });
          }
        } else {
          pr.status = decision;
        }
      });
    });
  },

  // Trips
  async createTrip(input: Partial<Trip> & { trip_name: string; destination_city: string; destination_country: string; employee_id: string }): Promise<Trip> {
    return withLatency(() => {
      const now = new Date().toISOString();
      const db = getDb();
      const trip: Trip = {
        id: `trip-${Date.now()}`,
        trip_number: `TR-${410 + db.trips.length + 1}`,
        trip_name: input.trip_name,
        employee_id: input.employee_id,
        travel_type: input.travel_type ?? 'international',
        business_purpose: input.business_purpose ?? 'Commercial supply negotiations',
        departure: input.departure ?? 'Dubai',
        destination_country: input.destination_country,
        destination_city: input.destination_city,
        start_date: input.start_date ?? now.slice(0, 10),
        end_date: input.end_date ?? now.slice(0, 10),
        is_visa_required: input.is_visa_required ?? false,
        is_billable: input.is_billable ?? false,
        budget: toMoney(toNum(input.budget ?? '4500')),
        currency: 'AED',
        other_travellers: input.other_travellers ?? [],
        itineraries: input.itineraries ?? [],
        status: 'submitted',
        approval: {
          workflow_id: 'wf-trip-1l',
          entity_type: 'trip',
          current_step: 1,
          total_steps: 1,
          steps: [{ step_number: 1, required_level: 'manager', approver_employee_id: 'emp-003', decision: 'pending' }],
        },
        comments: [],
        sync: { zoho_org_id: 'zo-01', zoho_entity_id: null, state: 'queued', last_synced_at: null, last_attempt_at: now, attempts: 0 },
        created_at: now,
        updated_at: now,
        created_by: input.employee_id,
        updated_by: input.employee_id,
        version: 1,
      };
      mutateDb((d) => {
        d.trips.unshift(trip);
      });
      return trip;
    });
  },

  // Funds
  async postFundTx(fundId: string, type: RevolvingFundTransaction['type'], direction: 'credit' | 'debit', amount: number, reference: string, actorId: string): Promise<void> {
    return withLatency(() => {
      mutateDb((d) => {
        const f = d.funds.find((x) => x.id === fundId);
        if (!f) return;
        const curr = toNum(f.available_balance);
        f.available_balance = toMoney(direction === 'credit' ? curr + amount : Math.max(0, curr - amount));
        d.fundTransactions.unshift({
          id: `ft-${Date.now()}`,
          fund_id: fundId,
          date: new Date().toISOString().slice(0, 10),
          type,
          direction,
          amount: toMoney(amount),
          reference,
          posted_by: actorId,
        });
      });
    });
  },

  // Cards
  async updateCardTxStatus(txId: string, status: CardTransaction['status'], matchedExpenseId?: string): Promise<void> {
    return withLatency(() => {
      mutateDb((d) => {
        const tx = d.cardTransactions.find((t) => t.id === txId);
        if (!tx) return;
        tx.status = status;
        if (matchedExpenseId) tx.matched_expense_id = matchedExpenseId;
      });
    });
  },

  // Zoho Sync Center
  async retrySyncJob(jobId: string): Promise<void> {
    return withLatency(() => {
      mutateDb((d) => {
        const j = d.syncJobs.find((x) => x.id === jobId);
        if (!j) return;
        j.state = 'done';
        j.attempts += 1;
        const exp = d.expenses.find((e) => e.id === j.entity_id);
        if (exp) {
          exp.sync.state = 'synced';
          exp.sync.last_synced_at = new Date().toISOString();
          exp.sync.error_code = undefined;
          exp.sync.error_message = undefined;
        }
        const rep = d.reports.find((r) => r.id === j.entity_id);
        if (rep) {
          rep.sync.state = 'synced';
          rep.sync.last_synced_at = new Date().toISOString();
          rep.sync.error_code = undefined;
        }
      });
    });
  },

  async resolveConflict(conflictId: string, choiceMap: Record<string, 'rare' | 'zoho'>): Promise<void> {
    return withLatency(() => {
      mutateDb((d) => {
        const c = d.conflicts.find((x: SyncConflict) => x.id === conflictId);
        if (!c) return;
        c.status = 'resolved';
        const exp = d.expenses.find((e) => e.id === c.entity_id);
        if (exp) {
          exp.sync.state = 'synced';
          exp.sync.last_synced_at = new Date().toISOString();
        }
        const rep = d.reports.find((r) => r.id === c.entity_id);
        if (rep) {
          rep.sync.state = 'synced';
          rep.sync.last_synced_at = new Date().toISOString();
        }
        d.auditEvents.unshift({
          id: `aud-${Date.now()}`,
          at: new Date().toISOString(),
          actor_id: 'emp-001',
          action: 'SYNC',
          entity_type: c.entity_type,
          entity_id: c.entity_id,
          summary: `Conflict ${c.entity_label} resolved (${Object.values(choiceMap).join('/')}).`,
          source: 'web',
        });
      });
    });
  },

  async autoMatchMappings(zohoOrgId: string): Promise<void> {
    return withLatency(() => {
      mutateDb((d) => {
        d.mappings
          .filter((m) => m.zoho_org_id === zohoOrgId && !m.zoho_id)
          .forEach((m) => {
            m.zoho_id = `zc_auto_${Math.floor(1000 + Math.random() * 9000)}`;
            m.zoho_name = `${m.rare_name} (Auto)`;
          });
      });
    });
  },

  async reconnectZohoOrg(orgId: string): Promise<void> {
    return withLatency(() => {
      mutateDb((d) => {
        const o = d.zohoOrgs.find((z) => z.id === orgId);
        if (!o) return;
        o.status = 'connected';
        o.webhook_secret_set = true;
        o.last_sync_at = new Date().toISOString();
        const future = new Date();
        future.setDate(future.getDate() + 60);
        o.token_expires_at = future.toISOString();
      });
    });
  },

  async toggleZohoPause(orgId: string): Promise<void> {
    return withLatency(() => {
      mutateDb((d) => {
        const o = d.zohoOrgs.find((z) => z.id === orgId);
        if (!o) return;
        o.status = o.status === 'paused' ? 'connected' : 'paused';
      });
    });
  },

  async markAllNotificationsRead(): Promise<void> {
    return withLatency(() => {
      mutateDb((d) => {
        d.notifications.forEach((n) => (n.read = true));
      });
    });
  },
};
