import { useState } from 'react';
import { CreditCard, Plus } from 'lucide-react';
import { useDb } from '@/src/hooks/useDbData';
import { useSessionStore } from '@/src/store/session';
import { useUIStore } from '@/src/store/ui';
import { rareApi } from '@/src/api';
import { formatMonoDate } from '@/src/lib/dates';
import { toNum } from '@/src/lib/money';
import { PageHeader, Button, Amount, Modal } from '@/src/components/ui/Primitives';
import { StatusPill } from '@/src/components/status/StatusPill';

export function ReimbursementsPage() {
  const db = useDb();
  const { userId } = useSessionStore();
  const pushToast = useUIStore((s) => s.pushToast);
  const [tab, setTab] = useState<'to_pay' | 'history'>('to_pay');
  const toPay = db.reports.filter((r) => r.status === 'approved');

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reimbursements."
        count={tab === 'to_pay' ? toPay.length : db.reimbursements.length}
        subtitle="Full and partial reimbursement batches linked to approved reports and ENBD operating payouts."
      />
      <div className="flex gap-5 border-b border-line pb-3">
        <button onClick={() => setTab('to_pay')} className={`pb-1 text-[13px] font-medium cursor-pointer ${tab === 'to_pay' ? 'text-fg border-b border-fg' : 'text-fg-3'}`}>
          To Pay ({toPay.length})
        </button>
        <button onClick={() => setTab('history')} className={`pb-1 text-[13px] font-medium cursor-pointer ${tab === 'history' ? 'text-fg border-b border-fg' : 'text-fg-3'}`}>
          Batch History ({db.reimbursements.length})
        </button>
      </div>

      {tab === 'to_pay' ? (
        <div className="rounded-[12px] border border-line bg-bg divide-y divide-line overflow-hidden">
          {toPay.map((r) => {
            const emp = db.employees.find((e) => e.id === r.employee_id);
            return (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4 hover:bg-hover">
                <div>
                  <div className="text-[14px] font-semibold">{r.report_name}</div>
                  <div className="font-mono text-[10px] text-fg-3 mt-0.5">
                    {r.report_number} · {emp?.first_name} {emp?.last_name}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Amount value={r.amount_to_reimburse} size="md" />
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={async () => {
                      const half = Math.round(toNum(r.amount_to_reimburse) * 0.5);
                      await rareApi.createReimbursement(r.id, userId, 'bank_transfer', `PART-${Date.now().toString().slice(-4)}`, half);
                      pushToast(`Recorded partial payment of AED ${half} for ${r.report_number}.`);
                    }}
                  >
                    Pay 50%
                  </Button>
                  <Button
                    size="sm"
                    onClick={async () => {
                      await rareApi.createReimbursement(r.id, userId, 'bank_transfer', `ENBD-${Date.now().toString().slice(-4)}`);
                      pushToast(`Paid ${r.report_number} in full.`);
                    }}
                  >
                    Mark paid
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="rounded-[12px] border border-line bg-bg divide-y divide-line overflow-hidden">
          {db.reimbursements.map((rmb) => {
            const emp = db.employees.find((e) => e.id === rmb.employee_id);
            return (
              <div key={rmb.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                <div>
                  <div className="font-mono text-[12px] font-semibold">{rmb.reimbursement_number}</div>
                  <div className="text-[12px] text-fg-2">
                    {emp?.first_name} {emp?.last_name} · {rmb.payment_method.replace('_', ' ')}
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <Amount value={rmb.paid_amount} size="sm" />
                    <div className="font-mono text-[9px] text-fg-3">OF {parseFloat(rmb.amount).toFixed(2)}</div>
                  </div>
                  <StatusPill status={rmb.status} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function FundsPage() {
  const db = useDb();
  const { userId } = useSessionStore();
  const pushToast = useUIStore((s) => s.pushToast);
  const [selectedFundId, setSelectedFundId] = useState(db.funds[0]?.id ?? '');
  const [adjOpen, setAdjOpen] = useState(false);
  const [adjType, setAdjType] = useState<'replenishment' | 'adjustment'>('replenishment');
  const [adjDir, setAdjDir] = useState<'credit' | 'debit'>('credit');
  const [adjAmt, setAdjAmt] = useState('1500');
  const [adjRef, setAdjRef] = useState('REPL-2026');

  const activeFund = db.funds.find((f) => f.id === selectedFundId) ?? db.funds[0];
  const ledger = db.fundTransactions.filter((t) => t.fund_id === activeFund?.id);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Revolving Funds."
        count={db.funds.length}
        badge="LOCAL ONLY · NOT IN ZOHO"
        subtitle="Departmental petty cash and operational floats with derived running balances and ledger audits."
        actions={
          <Button onClick={() => setAdjOpen(true)}>
            <Plus className="h-4 w-4" /> Post ledger entry
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {db.funds.map((f, idx) => {
          const pct = Math.round((toNum(f.available_balance) / Math.max(1, toNum(f.allocated_amount))) * 100);
          const low = pct < 20;
          const asym = ['kpi-asym-a', 'kpi-asym-b', 'kpi-asym-c', 'kpi-asym-d'][idx % 4];
          return (
            <button
              key={f.id}
              onClick={() => setSelectedFundId(f.id)}
              className={`${asym} border p-5 text-left transition-colors cursor-pointer ${
                activeFund?.id === f.id ? 'border-fg bg-panel' : 'border-line bg-bg hover:border-fg'
              }`}
            >
              <div className="flex items-center justify-between font-mono text-[10px] uppercase text-fg-3">
                <span>{f.code}</span>
                <span className={low ? 'text-signal font-semibold' : ''}>{low ? 'LOW' : `${pct}%`}</span>
              </div>
              <div className="mt-2 text-[16px] font-bold tracking-[-0.02em]">{f.name}</div>
              <div className="mt-3"><Amount value={f.available_balance} size="lg" /></div>
              <div className="mt-3 h-1.5 w-full rounded-full bg-hover overflow-hidden">
                <div className={`h-full ${low ? 'bg-signal' : 'bg-fg'}`} style={{ width: `${Math.min(100, pct)}%` }} />
              </div>
              <div className="mt-2 border-t border-line pt-2 font-mono text-[10px] text-fg-3">
                ALLOC: AED {parseFloat(f.allocated_amount).toLocaleString()}
              </div>
            </button>
          );
        })}
      </div>

      {activeFund && (
        <div className="rounded-[12px] border border-line bg-bg overflow-hidden">
          <div className="border-b border-line bg-panel px-5 py-3 flex items-center justify-between">
            <span className="mono-meta text-fg-2">Ledger · {activeFund.name}</span>
            <span className="mono-meta text-fg-3">{ledger.length} entries</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="h-9 border-b border-line mono-meta text-fg-3">
                  <th className="px-4">Date</th>
                  <th className="px-3">Type</th>
                  <th className="px-3">Reference</th>
                  <th className="px-3">CR / DR</th>
                  <th className="px-4 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-[13px]">
                {ledger.map((tx) => (
                  <tr key={tx.id} className="h-11 hover:bg-hover">
                    <td className="px-4 font-mono text-[11px] text-fg-3">{formatMonoDate(tx.date)}</td>
                    <td className="px-3 uppercase font-mono text-[10px]">{tx.type}</td>
                    <td className="px-3 font-mono text-[11px] text-fg-2">{tx.reference ?? '—'}</td>
                    <td className="px-3 font-mono text-[10px] uppercase">{tx.direction === 'credit' ? 'CR +' : 'DR −'}</td>
                    <td className="px-4 text-right"><Amount value={tx.amount} size="sm" /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal open={adjOpen} onClose={() => setAdjOpen(false)} title={`Post entry · ${activeFund?.code}`}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!activeFund) return;
            await rareApi.postFundTx(activeFund.id, adjType, adjDir, parseFloat(adjAmt) || 0, adjRef, userId);
            setAdjOpen(false);
            pushToast(`Updated balance for ${activeFund.name}`);
          }}
          className="space-y-3"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] text-fg-2 mb-1">Type</label>
              <select value={adjType} onChange={(e) => setAdjType(e.target.value as typeof adjType)} className="h-9 w-full rounded-[6px] border border-line-strong bg-bg px-2 text-[13px]">
                <option value="replenishment">Replenishment</option>
                <option value="adjustment">Adjustment</option>
              </select>
            </div>
            <div>
              <label className="block text-[12px] text-fg-2 mb-1">Direction</label>
              <select value={adjDir} onChange={(e) => setAdjDir(e.target.value as typeof adjDir)} className="h-9 w-full rounded-[6px] border border-line-strong bg-bg px-2 text-[13px]">
                <option value="credit">Credit (+)</option>
                <option value="debit">Debit (−)</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] text-fg-2 mb-1">Amount (AED)</label>
              <input type="number" required value={adjAmt} onChange={(e) => setAdjAmt(e.target.value)} className="h-9 w-full rounded-[6px] border border-line-strong px-3 text-[13px] tabular-nums" />
            </div>
            <div>
              <label className="block text-[12px] text-fg-2 mb-1">Reference</label>
              <input required value={adjRef} onChange={(e) => setAdjRef(e.target.value)} className="h-9 w-full rounded-[6px] border border-line-strong px-3 text-[13px]" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={() => setAdjOpen(false)}>Cancel</Button>
            <Button type="submit">Post entry</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function CardsPage() {
  const db = useDb();
  const pushToast = useUIStore((s) => s.pushToast);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Corporate Cards."
        count={db.cards.length}
        badge="FEEDS CONNECT IN PHASE 2"
        subtitle="Monochrome card portfolio with statement matching and personal transaction tagging."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {db.cards.map((c) => {
          const holder = db.employees.find((e) => e.id === c.holder_employee_id);
          return (
            <div key={c.id} className="rounded-[14px] bg-ink p-5 text-ink-fg flex flex-col justify-between h-44">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-white/60">{c.network}</span>
                <CreditCard className="h-5 w-5 text-white/80" />
              </div>
              <div className="font-mono text-[20px] tracking-[0.16em]">{c.masked_number}</div>
              <div className="flex items-end justify-between">
                <div>
                  <div className="font-mono text-[9px] uppercase text-white/50">Cardholder</div>
                  <div className="text-[13px] font-medium">{holder?.first_name} {holder?.last_name}</div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-[9px] uppercase text-white/50">Limit</div>
                  <div className="font-mono text-[12px]">{c.currency} {parseFloat(c.limit).toLocaleString()}</div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="rounded-[12px] border border-line bg-bg overflow-hidden">
        <div className="border-b border-line bg-panel px-5 py-3 mono-meta text-fg-2">
          Card Transactions ({db.cardTransactions.length})
        </div>
        <div className="divide-y divide-line">
          {db.cardTransactions.slice(0, 20).map((tx) => (
            <div key={tx.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-3 hover:bg-hover">
              <div>
                <div className="text-[13px] font-semibold">{tx.merchant}</div>
                <div className="font-mono text-[10px] text-fg-3">{formatMonoDate(tx.date)}</div>
              </div>
              <div className="flex items-center gap-3">
                <Amount value={tx.amount} currency={tx.currency} size="sm" />
                <StatusPill status={tx.status} />
                {tx.status === 'unmatched' && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={async () => {
                      await rareApi.updateCardTxStatus(tx.id, 'matched', db.expenses[0]?.id);
                      pushToast(`Matched ${tx.merchant} to existing expense.`);
                    }}
                  >
                    AI Match
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
