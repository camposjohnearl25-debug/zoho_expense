import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, CornerUpLeft, X } from 'lucide-react';
import { useDb } from '@/src/hooks/useDbData';
import { useSessionStore } from '@/src/store/session';
import { useUIStore } from '@/src/store/ui';
import { rareApi } from '@/src/api';
import { aiApi } from '@/src/api/ai';
import { daysAgo, formatMonoDate } from '@/src/lib/dates';
import { PageHeader, Button, Amount, AITag, EmptyState } from '@/src/components/ui/Primitives';
import { StatusPill } from '@/src/components/status/StatusPill';

export function ApprovalsPage() {
  const db = useDb();
  const navigate = useNavigate();
  const { userId } = useSessionStore();
  const pushToast = useUIStore((s) => s.pushToast);

  const [tab, setTab] = useState<'reports' | 'prs' | 'history'>('reports');
  const pendingReports = db.reports.filter((r) => r.status === 'in_approval' || r.status === 'submitted');
  const pendingPRs = db.purchaseRequests.filter((p) => p.status === 'in_approval' || p.status === 'submitted');
  const [selectedId, setSelectedId] = useState<string | null>(pendingReports[0]?.id ?? null);
  const [reason, setReason] = useState('');

  const selectedReport = pendingReports.find((r) => r.id === selectedId) ?? pendingReports[0] ?? null;
  const selectedPR = pendingPRs.find((p) => p.id === selectedId) ?? pendingPRs[0] ?? null;

  const decideReport = async (decision: 'approved' | 'rejected' | 'returned') => {
    if (!selectedReport) return;
    if (decision !== 'approved' && !reason.trim()) {
      pushToast('Add a brief reason before rejecting or returning.');
      return;
    }
    await rareApi.decideReport(selectedReport.id, userId, decision, reason || undefined);
    setReason('');
    pushToast(`${selectedReport.report_number} marked ${decision}.`);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
      if (tab !== 'reports' || pendingReports.length === 0) return;
      const idx = Math.max(0, pendingReports.findIndex((r) => r.id === selectedReport?.id));
      if (e.key.toLowerCase() === 'j') setSelectedId(pendingReports[Math.min(pendingReports.length - 1, idx + 1)].id);
      if (e.key.toLowerCase() === 'k') setSelectedId(pendingReports[Math.max(0, idx - 1)].id);
      if (e.key.toLowerCase() === 'a') decideReport('approved');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tab, pendingReports, selectedReport, reason]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Approvals."
        count={tab === 'prs' ? pendingPRs.length : pendingReports.length}
        subtitle="Keyboard ready: J / K navigate · A approve. AI pre-checks highlight policy and receipt exceptions before you decide."
      />

      <div className="rounded-[8px] border border-line bg-panel px-4 py-2.5 flex items-center justify-between text-[12px]">
        <span>Approving on behalf of <strong>Omar Haddad</strong> until 31 Dec 2026 (Delegation active)</span>
        <span className="mono-meta text-fg-3">L1 / L2</span>
      </div>

      <div className="flex gap-5 border-b border-line pb-3">
        {[
          ['reports', `Reports (${pendingReports.length})`],
          ['prs', `Purchase Requests (${pendingPRs.length})`],
          ['history', 'History'],
        ].map(([k, l]) => (
          <button
            key={k}
            onClick={() => {
              setTab(k as typeof tab);
              setSelectedId(null);
            }}
            className={`pb-1 text-[13px] font-medium cursor-pointer ${tab === k ? 'text-fg border-b border-fg' : 'text-fg-3 hover:text-fg'}`}
          >
            {l}
          </button>
        ))}
      </div>

      {tab === 'reports' && (
        pendingReports.length === 0 ? (
          <EmptyState title="Inbox zero." description="All submitted expense reports have been reviewed." />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 rounded-[12px] border border-line bg-bg divide-y divide-line overflow-hidden max-h-[680px] overflow-y-auto">
              {pendingReports.map((r) => {
                const emp = db.employees.find((e) => e.id === r.employee_id);
                const rev = aiApi.reviewReportForApproval(r);
                const active = selectedReport?.id === r.id;
                return (
                  <button
                    key={r.id}
                    onClick={() => setSelectedId(r.id)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      active ? 'bg-hover shadow-[inset_2px_0_0_#000]' : 'hover:bg-hover/60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold truncate">{r.report_name}</div>
                        <div className="font-mono text-[10px] uppercase text-fg-3 mt-0.5">
                          {r.report_number} · {emp?.first_name} {emp?.last_name} · {daysAgo(r.submitted_at)}D AGO
                        </div>
                      </div>
                      <Amount value={r.total_expense_amount} size="sm" />
                    </div>
                    <div className="mt-2.5 flex items-center justify-between">
                      <AITag label={`${rev.risk} RISK`} />
                      <span className="font-mono text-[10px] text-fg-3">
                        L{r.approval.current_step} OF {r.approval.total_steps}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedReport && (() => {
              const rev = aiApi.reviewReportForApproval(selectedReport);
              const exps = db.expenses.filter((e) => selectedReport.expense_ids.includes(e.id));
              return (
                <div className="lg:col-span-7 rounded-[12px] border border-line bg-bg flex flex-col justify-between overflow-hidden">
                  <div className="p-6 space-y-5">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line pb-4">
                      <div>
                        <div className="mono-meta text-fg-3">{selectedReport.report_number}</div>
                        <h3 className="text-[24px] font-bold tracking-[-0.03em] mt-1">{selectedReport.report_name}</h3>
                      </div>
                      <Amount value={selectedReport.total_expense_amount} size="xl" />
                    </div>

                    <div className="rounded-[8px] border border-line bg-panel p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <AITag label={`AI PRE-CHECK · ${rev.risk} RISK`} />
                        <button
                          onClick={() => navigate(`/reports/${selectedReport.id}`)}
                          className="font-mono text-[10px] uppercase underline text-fg-2 cursor-pointer"
                        >
                          Open full report
                        </button>
                      </div>
                      <ul className="text-[13px] text-fg-2 space-y-1">
                        {rev.summary.map((s) => <li key={s}>• {s}</li>)}
                      </ul>
                      {rev.flags.map((f) => (
                        <div key={f} className="text-[12px] text-signal font-medium">! {f}</div>
                      ))}
                    </div>

                    <div className="space-y-2">
                      <div className="mono-meta text-fg-3">Receipts Preview ({exps.length})</div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        {exps.slice(0, 6).map((e) => (
                          <div key={e.id} className="rounded-[8px] border border-line overflow-hidden bg-panel">
                            {e.documents[0] ? (
                              <img src={e.documents[0].url} alt={e.merchant_name} className="aspect-[4/3] w-full object-cover object-top" />
                            ) : (
                              <div className="aspect-[4/3] flex items-center justify-center font-mono text-[9px] text-signal">NO RECEIPT</div>
                            )}
                            <div className="p-2 text-[11px]">
                              <div className="font-medium truncate">{e.merchant_name}</div>
                              <div className="font-mono text-[10px] text-fg-3">{e.currency} {parseFloat(e.amount).toFixed(2)}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-line bg-panel p-4 space-y-3">
                    <input
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Optional approval note or required rejection reason…"
                      className="h-9 w-full rounded-[6px] border border-line-strong bg-bg px-3 text-[13px] outline-none focus:border-fg"
                    />
                    <div className="flex flex-wrap gap-2 justify-end">
                      <Button variant="destructive" size="sm" onClick={() => decideReport('rejected')}>
                        <X className="h-3.5 w-3.5" /> Reject
                      </Button>
                      <Button variant="secondary" size="sm" onClick={() => decideReport('returned')}>
                        <CornerUpLeft className="h-3.5 w-3.5" /> Return
                      </Button>
                      <Button size="sm" onClick={() => decideReport('approved')}>
                        <Check className="h-3.5 w-3.5" /> Approve (A)
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )
      )}

      {tab === 'prs' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {pendingPRs.map((pr) => (
            <div key={pr.id} className="rounded-[12px] border border-line bg-bg p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[10px] text-fg-3">{pr.pr_number} · LOCAL ONLY</span>
                  <h4 className="text-[16px] font-bold mt-0.5">{pr.items[0]?.item_name}</h4>
                  <p className="text-[12px] text-fg-2">Level {pr.approval.current_step} of 4 approval required</p>
                </div>
                <Amount value={pr.estimated_total} size="md" />
              </div>
              <div className="flex gap-2 justify-end border-t border-line pt-3">
                <Button variant="secondary" size="sm" onClick={async () => { await rareApi.decidePR(pr.id, 'returned'); pushToast(`Returned ${pr.pr_number}`); }}>
                  Return
                </Button>
                <Button size="sm" onClick={async () => { await rareApi.decidePR(pr.id, 'approved'); pushToast(`Approved L${pr.approval.current_step} of ${pr.pr_number}`); }}>
                  Approve L{pr.approval.current_step}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'history' && (
        <div className="rounded-[12px] border border-line bg-bg divide-y divide-line overflow-hidden">
          {db.auditEvents.filter((a) => ['APPROVE', 'APPROVED', 'REJECT', 'REJECTED', 'RETURNED'].includes(a.action)).slice(0, 20).map((a) => (
            <div key={a.id} className="flex items-center justify-between px-5 py-3 text-[13px]">
              <span>{a.summary}</span>
              <span className="flex items-center gap-3 shrink-0">
                <StatusPill status={a.action.toLowerCase()} />
                <span className="font-mono text-[10px] text-fg-3">{formatMonoDate(a.at)}</span>
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
