import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, Plus } from 'lucide-react';
import { useDb } from '@/src/hooks/useDbData';
import { useSessionStore } from '@/src/store/session';
import { useUIStore } from '@/src/store/ui';
import { rareApi } from '@/src/api';
import { formatMonoDate } from '@/src/lib/dates';
import { PageHeader, Button, Amount, Modal } from '@/src/components/ui/Primitives';
import { StatusPill } from '@/src/components/status/StatusPill';

export function PurchaseRequestsPage() {
  const db = useDb();
  const { userId } = useSessionStore();
  const pushToast = useUIStore((s) => s.pushToast);
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(params.get('new') === '1');
  const [itemName, setItemName] = useState('');
  const [qty, setQty] = useState('20');
  const [unitCost, setUnitCost] = useState('95');
  const [notes, setNotes] = useState('');
  useEffect(() => {
    if (params.get('new') === '1') setOpen(true);
  }, [params]);
  const closeForm = () => {
    setOpen(false);
    if (params.has('new')) setParams({});
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Purchase Requests."
        count={db.purchaseRequests.length}
        badge="LOCAL ONLY · NOT IN ZOHO"
        subtitle="Four-level approval routing (Director → Manager → Supervisor → Associate) with automated procurement notification."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> New PR
          </Button>
        }
      />

      <div className="grid grid-cols-1 gap-4">
        {db.purchaseRequests.map((pr) => {
          const req = db.employees.find((e) => e.id === pr.requester_employee_id);
          return (
            <div key={pr.id} className="rounded-[12px] border border-line bg-bg p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 font-mono text-[10px] text-fg-3">
                    <span>{pr.pr_number}</span>
                    <span>·</span>
                    <span>EXPECTED {formatMonoDate(pr.expected_date)}</span>
                    <span>·</span>
                    <span>{req?.first_name} {req?.last_name}</span>
                  </div>
                  <h3 className="mt-1 text-[17px] font-bold">{pr.items.map((i) => `${i.quantity}× ${i.item_name}`).join(', ')}</h3>
                </div>
                <div className="flex items-center gap-3">
                  <Amount value={pr.estimated_total} size="md" />
                  <StatusPill status={pr.status} />
                </div>
              </div>

              {/* 4-Level Stepper */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-line">
                {pr.approval.steps.map((s) => (
                  <div
                    key={s.step_number}
                    className={`rounded-[6px] border px-3 py-2 text-[11px] ${
                      s.decision === 'approved'
                        ? 'border-fg bg-fg text-bg'
                        : s.step_number === pr.approval.current_step && pr.status === 'in_approval'
                          ? 'border-fg bg-panel text-fg'
                          : 'border-line text-fg-3'
                    }`}
                  >
                    <div className="font-mono text-[9px] uppercase">L{s.step_number} · {s.required_level}</div>
                    <div className="font-medium capitalize mt-0.5 flex items-center gap-1">
                      {s.decision === 'approved' && <Check className="h-3 w-3" />}
                      {s.decision}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-fg-2">
                <span>
                  {pr.procurement_notified_at
                    ? `Procurement notified ${formatMonoDate(pr.procurement_notified_at)}`
                    : `Awaiting L${pr.approval.current_step} sign-off`}
                </span>
                {pr.status === 'in_approval' && (
                  <div className="flex gap-2">
                    <Button size="sm" variant="secondary" onClick={async () => { await rareApi.decidePR(pr.id, 'returned'); pushToast(`Returned ${pr.pr_number}`); }}>
                      Return
                    </Button>
                    <Button size="sm" onClick={async () => { await rareApi.decidePR(pr.id, 'approved'); pushToast(`Approved L${pr.approval.current_step} of ${pr.pr_number}`); }}>
                      Approve L{pr.approval.current_step}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <Modal open={open} onClose={closeForm} title="New Purchase Request">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await rareApi.createPurchaseRequest({
              requester_employee_id: userId,
              branch_id: 'br-rare',
              expected_date: '2027-01-12',
              notes,
              items: [{ item_name: itemName, quantity: qty, unit: 'pcs', estimated_unit_cost: unitCost }],
            });
            closeForm();
            setItemName('');
            pushToast('Purchase Request created and routed to L1 Director.');
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-[12px] font-medium text-fg-2 mb-1">Item name *</label>
            <input required value={itemName} onChange={(e) => setItemName(e.target.value)} placeholder="e.g. Insulated Cold-Chain Crates" className="h-9 w-full rounded-[6px] border border-line-strong px-3 text-[13px]" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-fg-2 mb-1">Quantity</label>
              <input type="number" value={qty} onChange={(e) => setQty(e.target.value)} className="h-9 w-full rounded-[6px] border border-line-strong px-3 text-[13px] tabular-nums" />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-fg-2 mb-1">Est. Unit Cost (AED)</label>
              <input type="number" value={unitCost} onChange={(e) => setUnitCost(e.target.value)} className="h-9 w-full rounded-[6px] border border-line-strong px-3 text-[13px] tabular-nums" />
            </div>
          </div>
          <div>
            <label className="block text-[12px] font-medium text-fg-2 mb-1">Notes</label>
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full rounded-[6px] border border-line-strong p-2.5 text-[13px]" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={closeForm}>Cancel</Button>
            <Button type="submit">Submit PR</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
