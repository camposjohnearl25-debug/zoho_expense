import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Check, Plus, Sparkles } from 'lucide-react';
import { useDb } from '@/src/hooks/useDbData';
import { useSessionStore } from '@/src/store/session';
import { useUIStore } from '@/src/store/ui';
import { rareApi } from '@/src/api';
import { aiApi } from '@/src/api/ai';
import { formatMonoDate } from '@/src/lib/dates';
import { formatAmount, toNum } from '@/src/lib/money';
import { PageHeader, Button, Amount, Modal, AITag } from '@/src/components/ui/Primitives';
import { StatusPill } from '@/src/components/status/StatusPill';
import { SyncChip } from '@/src/components/status/SyncChip';

export function ReportsPage() {
  const db = useDb();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { userId, activeRole, zohoOrgScope } = useSessionStore();
  const pushToast = useUIStore((s) => s.pushToast);

  const [tab, setTab] = useState('all');
  const [aiOpen, setAiOpen] = useState(params.get('build_ai') === '1');
  const [newOpen, setNewOpen] = useState(params.get('new') === '1');
  useEffect(() => {
    if (params.get('new') === '1') setNewOpen(true);
  }, [params]);
  const closeNewReport = () => {
    setNewOpen(false);
    if (params.has('new')) setParams((current) => {
      const next = new URLSearchParams(current);
      next.delete('new');
      return next;
    });
  };
  const [newPurpose, setNewPurpose] = useState('');
  const [periodStart, setPeriodStart] = useState('2026-12-01');
  const [periodEnd, setPeriodEnd] = useState('2026-12-20');
  const [projectId, setProjectId] = useState('');
  const [checkIssuedFile, setCheckIssuedFile] = useState('');
  const [checkNumber, setCheckNumber] = useState('');
  const [apvNumber, setApvNumber] = useState('');
  const [creatingReport, setCreatingReport] = useState(false);
  const nextReportNumber = `ER-${String(58 + db.reports.length + 1).padStart(5, '0')}`;
  const reportCreator = db.employees.find((employee) => employee.id === userId);
  const newReportName = `${reportCreator ? `${reportCreator.last_name} ${reportCreator.first_name}`.toLocaleUpperCase() : 'EMPLOYEE'} - ${nextReportNumber}`;

  const filtered = db.reports.filter((r) => {
    if (zohoOrgScope !== 'all' && r.sync.zoho_org_id !== zohoOrgScope) return false;
    if (activeRole === 'employee' && r.employee_id !== userId) return false;
    if (tab === 'draft' && r.status !== 'draft') return false;
    if (tab === 'awaiting' && r.status !== 'in_approval' && r.status !== 'submitted') return false;
    if (tab === 'approved' && r.status !== 'approved') return false;
    if (tab === 'reimbursed' && r.status !== 'reimbursed') return false;
    return true;
  });

  const aiGroups = aiApi.buildReportsFromUnreported(db.expenses);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports."
        count={filtered.length}
        subtitle="Consolidated expense reports with settlement math, cash advance deductions, and 2-level approval routing."
        actions={
          <>
            <Button variant="secondary" onClick={() => setAiOpen(true)}>
              <Sparkles className="h-4 w-4" /> Build with AI
            </Button>
            <Button onClick={() => setNewOpen(true)}>
              <Plus className="h-4 w-4" /> New report
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap gap-5 border-b border-line pb-3">
        {[
          ['all', 'All'],
          ['draft', 'Draft'],
          ['awaiting', 'Awaiting approval'],
          ['approved', 'Approved'],
          ['reimbursed', 'Reimbursed'],
        ].map(([k, l]) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            className={`pb-1 text-[13px] font-medium cursor-pointer ${tab === k ? 'text-fg border-b border-fg' : 'text-fg-3 hover:text-fg'}`}
          >
            {l}
          </button>
        ))}
      </div>

      <div className="rounded-[12px] border border-line bg-bg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="h-9 border-b border-line bg-panel mono-meta text-fg-3">
                <th className="px-4">Report</th>
                <th className="px-3 hidden md:table-cell">Submitter</th>
                <th className="px-3 hidden sm:table-cell">Items</th>
                <th className="px-3 text-right">Total</th>
                <th className="px-3 text-right hidden lg:table-cell">To Reimburse</th>
                <th className="px-3">Status</th>
                <th className="px-3 hidden lg:table-cell">Sync</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {filtered.map((rep) => {
                const emp = db.employees.find((e) => e.id === rep.employee_id);
                const org = db.zohoOrgs.find((z) => z.id === rep.sync.zoho_org_id);
                return (
                  <tr
                    key={rep.id}
                    onClick={() => navigate(`/reports/${rep.id}`)}
                    className="h-14 cursor-pointer hover:bg-hover transition-colors"
                  >
                    <td className="px-4">
                      <div className="text-[14px] font-semibold text-fg">{rep.report_name}</div>
                      <div className="font-mono text-[10px] text-fg-3 uppercase mt-0.5">
                        {rep.report_number} · {formatMonoDate(rep.period_start)} – {formatMonoDate(rep.period_end)}
                      </div>
                    </td>
                    <td className="px-3 hidden md:table-cell text-[13px] text-fg-2">
                      {emp ? `${emp.first_name} ${emp.last_name}` : '—'}
                    </td>
                    <td className="px-3 hidden sm:table-cell font-mono text-[11px] tabular-nums">
                      {rep.expense_ids.length}
                    </td>
                    <td className="px-3 text-right">
                      <Amount value={rep.total_expense_amount} size="sm" />
                    </td>
                    <td className="px-3 text-right hidden lg:table-cell">
                      <Amount value={rep.amount_to_reimburse} size="sm" />
                    </td>
                    <td className="px-3">
                      <StatusPill status={rep.status} />
                    </td>
                    <td className="px-3 hidden lg:table-cell">
                      <SyncChip sync={rep.sync} orgCode={org?.code} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Build with AI Modal */}
      <Modal
        open={aiOpen}
        onClose={() => setAiOpen(false)}
        title="Build reports with AI."
        subtitle="Suggested groupings from your unreported expenses clustered by branch and date window."
      >
        <div className="space-y-3">
          {aiGroups.length === 0 ? (
            <p className="text-[13px] text-fg-2">No unreported expenses left to group.</p>
          ) : (
            aiGroups.map((g) => (
              <div key={g.name} className="rounded-[8px] border border-line p-4 flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[14px] font-bold">{g.name}</span>
                    <AITag />
                  </div>
                  <div className="font-mono text-[10px] uppercase text-fg-3">
                    {g.expense_ids.length} expenses · {formatMonoDate(g.period_start)} – {formatMonoDate(g.period_end)}
                  </div>
                </div>
                <div className="text-right space-y-1.5 shrink-0">
                  <Amount value={g.total} size="sm" />
                  <div>
                    <Button
                      size="sm"
                      onClick={async () => {
                        const created = await rareApi.createReport({
                          report_name: g.name,
                          employee_id: userId,
                          branch_id: 'br-rare',
                          period_start: g.period_start,
                          period_end: g.period_end,
                          expense_ids: g.expense_ids,
                          zoho_org_id: 'zo-01',
                        });
                        setAiOpen(false);
                        pushToast(`Created draft report ${created.report_number}`);
                        navigate(`/reports/${created.id}`);
                      }}
                    >
                      Create draft
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>

      {/* New Report Modal */}
      <Modal open={newOpen} onClose={closeNewReport} title="New Report" maxWidth="max-w-[460px]">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!newPurpose.trim() || !periodStart || !periodEnd || periodStart > periodEnd) return;
            setCreatingReport(true);
            try {
              const created = await rareApi.createReport({
                report_name: newReportName,
                description: newPurpose.trim(),
                employee_id: userId,
                branch_id: db.employees.find((employee) => employee.id === userId)?.branch_id ?? 'br-rare',
                period_start: periodStart,
                period_end: periodEnd,
                expense_ids: [],
                zoho_org_id: db.employees.find((employee) => employee.id === userId)?.default_zoho_org_id ?? 'zo-01',
                project_id: projectId || undefined,
                check_issued_file_name: checkIssuedFile || undefined,
                check_number: checkNumber.trim() || undefined,
                apv_number: apvNumber.trim() || undefined,
              });
              closeNewReport();
              pushToast(`Created draft report ${created.report_number}.`);
              navigate(`/reports/${created.id}`);
            } catch {
              pushToast('Could not create the report. Please try again.');
            } finally {
              setCreatingReport(false);
            }
          }}
          className="space-y-4"
        >
          <label className="block text-[12px] text-[#d92d20]">Report Name *
            <input required readOnly value={newReportName} className="mt-1 h-9 w-full rounded-[3px] border border-[#d8dced] bg-[#f7f7ff] px-3 text-[12px] text-[#354052]" />
          </label>
          <label className="block text-[12px] text-[#d92d20]">Business Purpose *
            <textarea required maxLength={500} value={newPurpose} onChange={(event) => setNewPurpose(event.target.value)} placeholder="Max 500 characters" className="mt-1 h-[54px] w-full resize-y rounded-[3px] border border-[#d8dced] px-3 py-2 text-[12px] placeholder:text-[#9aa4bc]" />
          </label>
          <div>
            <p className="mb-1 text-[12px] text-[#354052]">Duration</p>
            <div className="grid grid-cols-2 gap-3">
              <input aria-label="Report start date" type="date" value={periodStart} onChange={(event) => setPeriodStart(event.target.value)} required className="h-9 min-w-0 rounded-[3px] border border-[#d8dced] px-2 text-[12px]" />
              <input aria-label="Report end date" type="date" value={periodEnd} min={periodStart} onChange={(event) => setPeriodEnd(event.target.value)} required className="h-9 min-w-0 rounded-[3px] border border-[#d8dced] px-2 text-[12px]" />
            </div>
          </div>
          <label className="block text-[12px] text-[#354052]">Project
            <select value={projectId} onChange={(event) => setProjectId(event.target.value)} className="mt-1 h-9 w-full rounded-[3px] border border-[#d8dced] bg-white px-3 text-[12px]">
              <option value="">Select</option>{db.projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
            </select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-[12px] text-[#354052]">Check issued
              <span className="mt-1 flex h-9 items-center overflow-hidden rounded-[3px] border border-dashed border-[#d8dced]">
                <input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;
                  if (!/\.(pdf|png|jpe?g)$/i.test(file.name) || file.size > 10 * 1024 * 1024) {
                    setCheckIssuedFile('');
                    event.currentTarget.value = '';
                    pushToast('Choose a PDF or image file up to 10 MB.');
                    return;
                  }
                  setCheckIssuedFile(file.name);
                }} className="w-full text-[11px] file:mr-2 file:h-8 file:border-0 file:bg-white file:px-2 file:text-[#2878ec]" />
              </span>
            </label>
            <label className="block text-[12px] text-[#354052]">Check number
              <input value={checkNumber} onChange={(event) => setCheckNumber(event.target.value)} className="mt-1 h-9 w-full rounded-[3px] border border-[#d8dced] px-3 text-[12px]" />
            </label>
          </div>
          {checkIssuedFile && <p className="-mt-3 truncate text-[10px] text-[#69758a]">Attached: {checkIssuedFile}</p>}
          <label className="block text-[12px] text-[#354052]">APV number
            <input value={apvNumber} onChange={(event) => setApvNumber(event.target.value)} className="mt-1 h-9 w-full rounded-[3px] border border-[#d8dced] px-3 text-[12px]" />
          </label>
          <div className="flex justify-end gap-2 border-t border-[#edf0f5] pt-3">
            <Button type="submit" disabled={creatingReport || !newPurpose.trim() || !periodStart || !periodEnd || periodStart > periodEnd}>{creatingReport ? 'Saving…' : 'Save'}</Button>
            <Button variant="secondary" type="button" onClick={closeNewReport}>Cancel</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ReportDetailPage() {
  const { id } = useParams();
  const db = useDb();
  const navigate = useNavigate();
  const { userId, activeRole } = useSessionStore();
  const pushToast = useUIStore((s) => s.pushToast);

  const report = db.reports.find((r) => r.id === id);
  if (!report) {
    return (
      <div className="space-y-4">
        <Button variant="secondary" onClick={() => navigate('/reports')}>
          <ArrowLeft className="h-4 w-4" /> Back to reports
        </Button>
        <p className="text-fg-2">Report not found.</p>
      </div>
    );
  }

  const expenses = db.expenses.filter((e) => report.expense_ids.includes(e.id));
  const review = aiApi.reviewReportForApproval(report);
  const org = db.zohoOrgs.find((z) => z.id === report.sync.zoho_org_id);
  const isAdm = activeRole === 'admin';
  const isApp = activeRole === 'admin' || activeRole === 'approver';

  return (
    <div className="space-y-6">
      <button onClick={() => navigate('/reports')} className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.08em] text-fg-3 hover:text-fg cursor-pointer">
        <ArrowLeft className="h-3.5 w-3.5" /> Reports
      </button>

      <PageHeader
        title={`${report.report_name}.`}
        badge={report.report_number}
        subtitle={`${formatMonoDate(report.period_start)} – ${formatMonoDate(report.period_end)} · ${expenses.length} expenses`}
        actions={
          <>
            <StatusPill status={report.status} />
            <SyncChip sync={report.sync} orgCode={org?.code} />
            {report.status === 'draft' && (
              <Button onClick={async () => { await rareApi.submitReport(report.id); pushToast(`Submitted ${report.report_number}`); }}>
                Submit for approval
              </Button>
            )}
            {(report.status === 'in_approval' || report.status === 'submitted') && (
              <>
                <Button variant="secondary" onClick={async () => { await rareApi.recallReport(report.id); pushToast(`Recalled ${report.report_number}`); }}>
                  Recall
                </Button>
                {isApp && (
                  <Button onClick={async () => { await rareApi.decideReport(report.id, userId, 'approved', 'Approved via report detail.'); pushToast(`Approved step on ${report.report_number}`); }}>
                    <Check className="h-4 w-4" /> Approve
                  </Button>
                )}
              </>
            )}
            {report.status === 'approved' && isAdm && (
              <Button onClick={async () => { await rareApi.createReimbursement(report.id, userId, 'bank_transfer', `ENBD-${Date.now().toString().slice(-4)}`); pushToast(`Marked ${report.report_number} reimbursed.`); }}>
                Reimburse full
              </Button>
            )}
          </>
        }
      />

      {/* Settlement Summary Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-[12px] border border-line bg-bg p-6">
          <div className="mono-meta text-fg-3 mb-4">Settlement Summary</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pb-5 border-b border-line">
            <div>
              <div className="text-[12px] text-fg-3">Total Expenses</div>
              <Amount value={report.total_expense_amount} size="md" className="mt-1" />
            </div>
            <div>
              <div className="text-[12px] text-fg-3">Non-reimbursable</div>
              <Amount value={report.non_reimbursable_total} size="md" className="mt-1" />
            </div>
            <div>
              <div className="text-[12px] text-fg-3">Advances Applied</div>
              <Amount value={report.total_advance_applied} size="md" className="mt-1" />
            </div>
            <div>
              <div className="text-[12px] text-fg-3">
                {toNum(report.amount_to_return) > 0 ? 'Amount To Return' : 'To Reimburse'}
              </div>
              <Amount
                value={toNum(report.amount_to_return) > 0 ? report.amount_to_return : report.amount_to_reimburse}
                size="lg"
                className="mt-1"
              />
            </div>
          </div>
          <div className="mt-3 font-mono text-[11px] text-fg-3">
            FORMULA: {formatAmount(report.reimbursable_total)} − {formatAmount(report.total_advance_applied)} = {formatAmount(toNum(report.reimbursable_total) - toNum(report.total_advance_applied))} AED
          </div>
        </div>

        {/* AI Pre-check */}
        <div className="rounded-[12px] border border-line bg-panel p-5 space-y-3">
          <div className="flex items-center justify-between">
            <AITag label={`AI REVIEW · ${review.risk} RISK`} />
          </div>
          <ul className="space-y-1.5 text-[13px] text-fg-2">
            {review.summary.map((s) => (
              <li key={s}>• {s}</li>
            ))}
          </ul>
          {review.flags.length > 0 && (
            <div className="border-t border-line pt-2.5 space-y-1 text-[12px] text-signal">
              {review.flags.map((f) => (
                <div key={f}>! {f}</div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Approval Stepper */}
      <div className="rounded-[12px] border border-line bg-bg p-5">
        <div className="mono-meta text-fg-3 mb-4">Approval Workflow</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {report.approval.steps.map((s) => {
            const approver = db.employees.find((e) => e.id === s.approver_employee_id);
            return (
              <div key={s.step_number} className="rounded-[8px] border border-line p-4 flex items-center justify-between gap-3">
                <div>
                  <div className="font-mono text-[10px] uppercase text-fg-3">
                    Level {s.step_number} · {s.required_level ?? 'Approver'}
                  </div>
                  <div className="text-[14px] font-semibold mt-0.5">
                    {approver ? `${approver.first_name} ${approver.last_name}` : 'Assigned Approver'}
                  </div>
                  {s.comment && <p className="text-[12px] text-fg-2 mt-1">“{s.comment}”</p>}
                </div>
                <StatusPill status={s.decision} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Included Expenses */}
      <div className="rounded-[12px] border border-line bg-bg overflow-hidden">
        <div className="border-b border-line bg-panel px-5 py-3 mono-meta text-fg-2">
          Included Expenses ( {expenses.length} )
        </div>
        <div className="divide-y divide-line">
          {expenses.map((exp) => (
            <div key={exp.id} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-hover">
              <div>
                <div className="text-[13px] font-semibold">{exp.merchant_name}</div>
                <div className="font-mono text-[10px] text-fg-3">
                  {exp.expense_number} · {formatMonoDate(exp.expense_date)}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <StatusPill status={exp.policy_status} />
                <Amount value={exp.base_amount} size="sm" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
