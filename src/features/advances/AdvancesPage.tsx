import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useDb } from '@/src/hooks/useDbData';
import { useSessionStore } from '@/src/store/session';
import { useUIStore } from '@/src/store/ui';
import { rareApi } from '@/src/api';
import { formatMonoDate, isOverdue } from '@/src/lib/dates';
import { PageHeader, Button, Amount, Modal } from '@/src/components/ui/Primitives';
import { StatusPill } from '@/src/components/status/StatusPill';
import { SyncChip } from '@/src/components/status/SyncChip';

export function AdvancesPage() {
  const db = useDb();
  const { userId, activeRole } = useSessionStore();
  const pushToast = useUIStore((s) => s.pushToast);
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(params.get('new') === '1');
  const [amount, setAmount] = useState('2500');
  const [purpose, setPurpose] = useState('');
  const [dueDate, setDueDate] = useState('2027-01-20');
  useEffect(() => {
    if (params.get('new') === '1') setOpen(true);
  }, [params]);
  const closeForm = () => {
    setOpen(false);
    if (params.has('new')) setParams({});
  };

  const isAdm = activeRole === 'admin';

  return (
    <div className="space-y-5">
      <PageHeader
        title="Advances."
        count={db.advances.length}
        subtitle="Cash advance lifecycle tracking requested, approved, disbursed, applied, and unapplied balances."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4" /> Request advance
          </Button>
        }
      />

      <div className="rounded-[12px] border border-line bg-bg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="h-9 border-b border-line bg-panel mono-meta text-fg-3">
                <th className="px-4">Advance</th>
                <th className="px-3 hidden md:table-cell">Employee</th>
                <th className="px-3 text-right">Requested</th>
                <th className="px-3 text-right hidden sm:table-cell">Paid</th>
                <th className="px-3 text-right">Unapplied</th>
                <th className="px-3 hidden lg:table-cell">Due</th>
                <th className="px-3">Status</th>
                <th className="px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {db.advances.map((a) => {
                const emp = db.employees.find((e) => e.id === a.employee_id);
                const overdue = isOverdue(a.due_date) && parseFloat(a.unapplied_amount) > 0;
                return (
                  <tr key={a.id} className="h-14 hover:bg-hover transition-colors">
                    <td className="px-4">
                      <div className="text-[13px] font-semibold">{a.purpose}</div>
                      <div className="font-mono text-[10px] text-fg-3 flex items-center gap-2 mt-0.5">
                        {a.advance_number}
                        <SyncChip sync={a.sync} />
                      </div>
                    </td>
                    <td className="px-3 hidden md:table-cell text-[13px] text-fg-2">
                      {emp?.first_name} {emp?.last_name}
                    </td>
                    <td className="px-3 text-right"><Amount value={a.requested_amount} size="sm" /></td>
                    <td className="px-3 text-right hidden sm:table-cell"><Amount value={a.paid_amount} size="sm" /></td>
                    <td className="px-3 text-right"><Amount value={a.unapplied_amount} size="sm" /></td>
                    <td className="px-3 hidden lg:table-cell">
                      <span className={`font-mono text-[10px] ${overdue ? 'text-signal font-semibold' : 'text-fg-3'}`}>
                        {formatMonoDate(a.due_date)}{overdue ? ' · OVERDUE' : ''}
                      </span>
                    </td>
                    <td className="px-3"><StatusPill status={a.status} /></td>
                    <td className="px-3 text-right">
                      {a.acknowledgement_status === 'pending' && (
                        <Button size="sm" variant="secondary" onClick={async () => { await rareApi.acknowledgeAdvance(a.id); pushToast(`Acknowledged receipt of ${a.advance_number}`); }}>
                          Acknowledge
                        </Button>
                      )}
                      {isAdm && a.status === 'submitted' && (
                        <Button size="sm" onClick={async () => { await rareApi.disburseAdvance(a.id, userId, `TRF-${Date.now().toString().slice(-4)}`); pushToast(`Disbursed ${a.advance_number}`); }}>
                          Disburse
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={open} onClose={closeForm} title="Request Advance">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await rareApi.createAdvance({ employee_id: userId, branch_id: 'br-rare', amount, purpose, due_date: dueDate });
            closeForm();
            setPurpose('');
            pushToast('Cash advance requested.');
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-[12px] font-medium text-fg-2 mb-1">Purpose *</label>
            <input required value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="e.g. Gulfood exhibition logistics float" className="h-9 w-full rounded-[6px] border border-line-strong px-3 text-[13px]" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-fg-2 mb-1">Amount (AED) *</label>
              <input type="number" required value={amount} onChange={(e) => setAmount(e.target.value)} className="h-9 w-full rounded-[6px] border border-line-strong px-3 text-[13px] tabular-nums" />
            </div>
            <div>
              <label className="block text-[12px] font-medium text-fg-2 mb-1">Due date</label>
              <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="h-9 w-full rounded-[6px] border border-line-strong px-3 text-[13px]" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" type="button" onClick={closeForm}>Cancel</Button>
            <Button type="submit">Submit request</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
