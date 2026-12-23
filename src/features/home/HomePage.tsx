import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen, BriefcaseBusiness, ChevronRight, CircleHelp, FileQuestion, Folder,
  Mail, Plus, Rocket, Smartphone, Upload,
} from 'lucide-react';
import { useDb } from '@/src/hooks/useDbData';
import { useSessionStore } from '@/src/store/session';
import { useUIStore } from '@/src/store/ui';
import { toNum } from '@/src/lib/money';
import { formatMonoDate } from '@/src/lib/dates';

const providers = [
  { id: 'workdrive', name: 'Zoho WorkDrive', url: 'https://workdrive.zoho.com' },
  { id: 'evernote', name: 'Evernote', url: 'https://www.evernote.com/client/web' },
  { id: 'google-drive', name: 'Google Drive', url: 'https://drive.google.com' },
  { id: 'dropbox', name: 'Dropbox', url: 'https://www.dropbox.com' },
  { id: 'box', name: 'Box', url: 'https://app.box.com' },
  { id: 'onedrive', name: 'OneDrive', url: 'https://onedrive.live.com' },
];

type CloudProvider = (typeof providers)[number];

export function HomePage() {
  const db = useDb();
  const navigate = useNavigate();
  const { userId, activeRole } = useSessionStore();
  const pushToast = useUIStore((state) => state.pushToast);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadMenuOpen, setUploadMenuOpen] = useState(false);
  const [cloudProvider, setCloudProvider] = useState<CloudProvider | null>(null);

  useEffect(() => {
    if (!cloudProvider) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCloudProvider(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [cloudProvider]);

  const user = db.employees.find((employee) => employee.id === userId) ?? db.employees[0];
  const userName = `${user.last_name} ${user.first_name}`.toLocaleUpperCase();
  const reports = useMemo(() => db.reports
    .filter((report) => activeRole !== 'employee' || report.employee_id === user.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at)), [activeRole, db.reports, user.id]);
  const unsubmittedReports = reports.filter((report) => report.status === 'draft');
  const awaitingApproval = reports.filter((report) => report.status === 'submitted' || report.status === 'in_approval');
  const awaitingReimbursement = reports.filter((report) => report.status === 'approved');
  const recentTrips = db.trips
    .filter((trip) => activeRole !== 'employee' || trip.employee_id === user.id)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));

  const chooseFiles = (files: FileList | null) => {
    if (!files?.length) return;
    const selected = Array.from(files);
    if (selected.length > 20) {
      pushToast('Select no more than 20 receipt files at a time.');
      return;
    }
    const oversized = selected.find((file) => file.size > 10 * 1024 * 1024);
    if (oversized) {
      pushToast(`${oversized.name} exceeds the 10 MB file limit.`);
      return;
    }
    navigate('/expenses/scan', { state: { fileNames: selected.map((file) => file.name) } });
  };

  const newExpense = () => navigate('/expenses?new=1');
  const newReport = () => navigate('/reports?new=1');
  const newTrip = () => navigate('/trips?new=1');

  return (
    <div className="min-h-screen bg-white text-[#172033]">
      <div className="mx-auto max-w-[1320px] px-7 max-[767px]:px-4">
        <header className="flex min-h-[76px] items-center justify-between gap-4 border-b border-[#e9ebf4]">
          <div className="flex min-w-0 items-center gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[10px] border border-[#edf0f7] bg-white shadow-[0_3px_12px_rgba(27,45,91,0.06)]">
              <span className="text-[11px] font-black tracking-[-0.06em] text-[#ae1f27] underline decoration-[#ae1f27] decoration-1 underline-offset-2">RARE</span>
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-[18px] font-medium leading-6 text-[#172033]">Hello, {userName}</h1>
              <p className="text-[13px] text-[#59657d]">Rare Global Food Trading Corp.</p>
            </div>
          </div>
          <button type="button" onClick={() => navigate('/expenses')} className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#f0f1f8] px-3 text-[12px] font-medium text-[#27334a] hover:bg-[#e8ebf6]">
            <Rocket className="h-4 w-4 text-[#2878ec]" /> Getting Started
          </button>
        </header>

        <main className="grid grid-cols-1 items-stretch gap-5 py-5 lg:grid-cols-[minmax(0,2.1fr)_minmax(300px,0.9fr)]">
          <div className="min-w-0 space-y-5">
            <section className="rounded-[10px] border border-[#e8ebf4] bg-white p-5 shadow-[0_4px_12px_rgba(27,45,91,0.045)]">
              <h2 className="mb-3 text-[16px] font-medium text-[#28344b]">Quick Add</h2>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-[minmax(0,3.5fr)_repeat(3,minmax(88px,1fr))]">
                <div
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => { event.preventDefault(); chooseFiles(event.dataTransfer.files); }}
                  className="relative col-span-2 min-h-[150px] sm:col-span-1"
                >
                  <button type="button" aria-expanded={uploadMenuOpen} onClick={() => setUploadMenuOpen((open) => !open)}
                    className="flex h-full min-h-[150px] w-full flex-col items-center justify-center rounded-[7px] border border-dashed border-[#70a4ff] bg-white text-center transition-colors hover:bg-[#fafdff]">
                    <span className="mb-2 flex h-6 w-6 items-center justify-center rounded-full bg-[#5593f1] text-white"><Upload className="h-3.5 w-3.5" /></span>
                    <span className="text-[14px] font-medium text-[#28344b]">Drag Receipts</span>
                    <span className="text-[12px] text-[#40516f]">or <span className="text-[#2878ec]">click here</span> to attach</span>
                  </button>
                  {uploadMenuOpen && <div className="absolute left-1/2 top-[58%] z-10 w-[204px] -translate-x-1/2 rounded-[5px] border border-[#e8eaf1] bg-white p-3 text-left shadow-[0_8px_24px_rgba(16,24,40,0.16)]" onClick={(event) => event.stopPropagation()}>
                    <span className="block text-[12px] leading-5 text-[#77839a]">You can upload a maximum of 20 files, 10MB each.</span>
                    <button type="button" onClick={() => fileInputRef.current?.click()} className="mt-2 block w-full rounded border border-[#edf0f7] bg-[#fbfcff] py-2 text-center text-[12px] text-[#2878ec] hover:bg-[#f4f7ff]">Select file from desktop</button>
                    <span className="mt-2 grid grid-cols-4 gap-2">
                      {providers.map((provider) => <button
                        key={provider.id}
                        type="button"
                        aria-label={`Attach from ${provider.name}`}
                        title={provider.name}
                        onClick={() => {
                          setCloudProvider(provider);
                          setUploadMenuOpen(false);
                        }}
                        className="group flex h-7 items-center justify-center rounded-[3px] text-[#151515] hover:bg-[#f5f7fb] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#3b82f6]"
                      >
                        <CloudProviderMark provider={provider.id} />
                      </button>)}
                    </span>
                  </div>}
                </div>
                <QuickAddButton label="New Expense" icon={<ReceiptQuickIcon />} color="blue" onClick={newExpense} />
                <QuickAddButton label="New Report" icon={<Folder className="h-5 w-5" />} color="green" onClick={newReport} />
                <QuickAddButton label="New Trip" icon={<BriefcaseBusiness className="h-5 w-5" />} color="orange" onClick={newTrip} />
              </div>
              <input ref={fileInputRef} type="file" accept="image/*,.pdf" multiple className="hidden" onChange={(event) => chooseFiles(event.target.files)} />
            </section>

            <section className="rounded-[10px] border border-[#e8ebf4] bg-white p-5 shadow-[0_4px_12px_rgba(27,45,91,0.045)]">
              <h2 className="text-[16px] font-medium text-[#28344b]">Reports Summary</h2>
              <div className="mt-4 flex flex-wrap gap-x-7 gap-y-3 text-[13px]">
                <SummaryCount label="Unsubmitted Reports" value={`${unsubmittedReports.length} Reports`} onClick={() => navigate('/reports')} />
                <SummaryCount label="Awaiting Approval" value={`${awaitingApproval.length} Report${awaitingApproval.length === 1 ? '' : 's'}`} onClick={() => navigate('/reports')} />
                <SummaryCount label="Awaiting Reimbursement" value={`${awaitingReimbursement.length} Reports (${awaitingReimbursement.reduce((sum, report) => sum + toNum(report.amount_to_reimburse), 0).toFixed(2)})`} onClick={() => navigate('/reports')} />
              </div>
              <div className="mt-6 flex items-center justify-between">
                <h3 className="text-[14px] font-medium text-[#28344b]">Recent Reports</h3>
                <button type="button" onClick={() => navigate('/reports')} className="text-[12px] font-medium text-[#2878ec] hover:underline">View All ›</button>
              </div>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full min-w-[560px] border-collapse text-left">
                  <thead><tr className="h-8 border-y border-[#eceef5] bg-[#fafbfe] text-[10px] font-medium text-[#69758a]">
                    <th className="px-2">REPORT DETAILS</th><th className="px-2 text-right">TOTAL</th><th className="px-2 text-right">TO BE REIMBURSED</th><th className="px-2">STATUS</th>
                  </tr></thead>
                  <tbody>{reports.slice(0, 3).map((report) => {
                    const status = report.status === 'approved' ? 'APPROVED' : report.status === 'reimbursed' ? 'REIMBURSED' : report.status === 'draft' ? 'DRAFT' : 'AWAITING APPROVAL';
                    const statusStyle = report.status === 'approved' || report.status === 'reimbursed' ? 'bg-[#e4f7f0] text-[#169a70]' : report.status === 'draft' ? 'bg-[#edf1f8] text-[#66748c]' : 'bg-[#fff2e4] text-[#d17b22]';
                    return <tr key={report.id} onClick={() => navigate(`/reports/${report.id}`)} className="h-[62px] cursor-pointer border-b border-[#eceef5] hover:bg-[#fafbfe]">
                      <td className="px-2"><div className="max-w-[270px] truncate text-[13px] font-medium text-[#26334a]"><Folder className="mr-2 inline h-4 w-4 text-[#627393]" />{report.report_name} - {report.report_number}</div><div className="mt-1 text-[10px] text-[#69758a]">{report.report_number} · {formatMonoDate(report.period_start)} - {formatMonoDate(report.period_end)}</div></td>
                      <td className="whitespace-nowrap px-2 text-right text-[12px]">{report.currency}{toNum(report.total_expense_amount).toFixed(2)}<div className="text-[10px] text-[#69758a]">({report.expense_ids.length} expenses)</div></td>
                      <td className="whitespace-nowrap px-2 text-right text-[12px]">{report.currency}{toNum(report.amount_to_reimburse).toFixed(2)}</td>
                      <td className="px-2"><span className={`inline-block max-w-[115px] truncate rounded-[2px] px-1.5 py-1 text-[9px] font-semibold tracking-[0.07em] ${statusStyle}`}>{status}</span>{report.status === 'in_approval' && <div className="mt-1 text-[10px] text-[#69758a]">From {formatMonoDate(report.period_end)}</div>}</td>
                    </tr>;
                  })}</tbody>
                </table>
                {!reports.length && <div className="py-6 text-center text-[12px] text-[#758199]">No reports yet. Create a new report to get started.</div>}
              </div>
            </section>

            <section className="rounded-[10px] border border-[#e8ebf4] bg-white p-5 shadow-[0_4px_12px_rgba(27,45,91,0.045)]">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-medium text-[#28344b]">Recent Trip</h2>
                <button type="button" onClick={() => navigate('/trips')} className="text-[12px] font-medium text-[#2878ec] hover:underline">View All ›</button>
              </div>
              {recentTrips.length ? <button type="button" onClick={() => navigate('/trips')} className="mt-3 flex w-full items-center justify-between rounded-[7px] bg-[#fafbfe] px-4 py-4 text-left hover:bg-[#f5f7fc]">
                <span><span className="block text-[14px] font-medium">{recentTrips[0].trip_name}</span><span className="mt-1 block text-[12px] text-[#69758a]">{recentTrips[0].destination_city}, {recentTrips[0].destination_country} · {formatMonoDate(recentTrips[0].start_date)}</span></span><ChevronRight className="h-4 w-4 text-[#7b879a]" />
              </button> : <div className="mt-3 flex min-h-[126px] flex-col items-center justify-center rounded-[7px] bg-[#fafbfe] text-center">
                <p className="text-[12px] text-[#77839a]">You've not created any trips yet. Create a new trip.</p>
                <button type="button" onClick={newTrip} className="mt-2 inline-flex h-8 items-center gap-1 rounded-[4px] border border-[#dce1ed] bg-white px-3 text-[12px] text-[#33415c] hover:bg-[#f5f7fb]"><Plus className="h-3.5 w-3.5" />New Trip</button>
              </div>}
            </section>
          </div>

          <aside className="min-h-full rounded-[10px] border border-[#e8ebf4] bg-white p-5 shadow-[0_4px_12px_rgba(27,45,91,0.045)]">
            <h2 className="text-[16px] font-medium text-[#28344b]">Pending Tasks</h2>
            <div className="flex min-h-[460px] flex-col items-center justify-center px-3 text-center">
              <EmptyTasksIllustration />
              <p className="mt-6 max-w-[270px] text-[12px] leading-[1.45] text-[#68758e]">You have no pending tasks now. I will remind you if something needs your attention.</p>
            </div>
          </aside>
        </main>
      </div>

      <HomeFooter onHelp={() => pushToast('Help documentation is not configured in this demo.')} />
      {cloudProvider && <CloudAttachDialog provider={cloudProvider} onClose={() => setCloudProvider(null)} />}
    </div>
  );
}

function CloudProviderMark({ provider }: { provider: CloudProvider['id'] }) {
  const common = 'h-[19px] w-[21px]';
  if (provider === 'workdrive') return <svg viewBox="0 0 24 20" aria-hidden="true" className={`${common} group-hover:text-[#2878ec]`}>
    <path d="M2.5 5.5h7l1.8 2H21a1 1 0 0 1 1 1v7.8a1.2 1.2 0 0 1-1.2 1.2H3.2A1.2 1.2 0 0 1 2 16.3V6a.5.5 0 0 1 .5-.5Z" fill="none" stroke="currentColor" strokeWidth="1.6" />
    <path d="M6 10v5m3-5v5m3-5v5m3-5v5" stroke="currentColor" strokeWidth="1.2" className="group-hover:stroke-[#2878ec]" />
  </svg>;
  if (provider === 'evernote') return <svg viewBox="0 0 24 24" aria-hidden="true" className={`${common} group-hover:text-[#20a83a]`}>
    <path fill="currentColor" d="M6.2 3.2c.5-.7 1.4-1.1 2.4-1.1h6.7c.8 0 1.4.6 1.4 1.4v2.1c1.2.2 2.3.5 3.1.9.9.5 1.4 1.2 1.6 2.2l.7 4.8c.2 1.2-.7 2.3-1.9 2.3h-2.6v3.6a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-3.1c-1.4-.2-2.6-.6-3.4-1.2-.8-.6-1.1-1.4-.8-2.3.3-.9 1.2-1.4 2.4-1.4h2V5.2c0-.7 0-1.4 0-2Zm8.5 2.2V4h-5v1.4h5Zm3 4.8c-.7-.2-1.5-.3-2.2-.3-.8 0-1.3.2-1.5.6-.2.5.1.9.8 1.1.8.2 1.7.2 2.9.1v-1.5Zm-9.2 3.1H5.4c-.5 0-.8.2-.8.5s.5.6 1.4.8c.8.2 1.7.2 2.5.2v-1.5Z" />
  </svg>;
  if (provider === 'google-drive') return <svg viewBox="0 0 24 22" aria-hidden="true" className={`${common} group-hover:text-[#4285f4]`}>
    <path d="M8.1 2.2h5.3L5.8 15.4H.6L8.1 2.2Z" fill="currentColor" className="group-hover:fill-[#00832d]" />
    <path d="M13.4 2.2 23.4 19.5h-5.3L8.1 2.2h5.3Z" fill="currentColor" className="group-hover:fill-[#ffba00]" />
    <path d="M5.8 15.4h15l2.6 4.1H3.4l2.4-4.1Z" fill="currentColor" className="group-hover:fill-[#2684fc]" />
    <path d="m8.1 2.2 2.6 4.5-4.9 8.7H.6L8.1 2.2Z" fill="currentColor" className="group-hover:fill-[#ea4335]" />
  </svg>;
  if (provider === 'dropbox') return <svg viewBox="0 0 24 22" aria-hidden="true" className={`${common} group-hover:text-[#0061ff]`}>
    <path fill="currentColor" d="m6.1 2 5.5 3.6-5.5 3.6L.6 5.6 6.1 2Zm11.8 0 5.5 3.6-5.5 3.6-5.5-3.6L17.9 2ZM6.1 9.2l5.5 3.6-5.5 3.6L.6 12.8l5.5-3.6Zm11.8 0 5.5 3.6-5.5 3.6-5.5-3.6 5.5-3.6ZM12 13.8l5.5 3.6-5.5 3.6-5.5-3.6 5.5-3.6Z" />
  </svg>;
  if (provider === 'box') return <svg viewBox="0 0 26 20" aria-hidden="true" className={`${common} group-hover:text-[#0061d5]`}>
    <path fill="currentColor" d="M1 4.1h24v11.8H1z" />
    <text x="13" y="13" textAnchor="middle" fill="white" fontFamily="Arial, sans-serif" fontSize="10" fontWeight="700">box</text>
  </svg>;
  return <svg viewBox="0 0 24 22" aria-hidden="true" className={`${common} group-hover:text-[#0078d4]`}>
    <path fill="currentColor" d="M8.7 18.7H5.1a4.1 4.1 0 0 1-.5-8.2A7.3 7.3 0 0 1 18 7.8a5.5 5.5 0 0 1 .8 10.9h-3.1v-2.2h3.1a3.3 3.3 0 0 0-.3-6.6h-1.2l-.2-1.2a5.1 5.1 0 0 0-10-1l-.3 1.3-1.3-.1a1.9 1.9 0 0 0-.4 3.8h3.6v6Z" />
    <path fill="currentColor" d="M8.7 17.4 12 20l3.3-2.6v1.8L12 21.8l-3.3-2.6v-1.8Z" />
  </svg>;
}

function CloudAttachDialog({ provider, onClose }: { provider: CloudProvider; onClose: () => void }) {
  return <div
    className="fixed inset-0 z-[70] flex items-center justify-center bg-[#161922]/70 p-4 sm:p-8"
    role="dialog"
    aria-modal="true"
    aria-labelledby="cloud-attach-title"
    onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}
  >
    <section className="flex h-[82vh] max-h-[760px] w-full max-w-[1110px] flex-col overflow-hidden rounded-[6px] bg-white shadow-[0_16px_50px_rgba(0,0,0,0.28)]">
      <header className="flex h-[46px] shrink-0 items-center justify-between border-b border-[#e4e6ed] bg-[#f7f8ff] px-4">
        <h2 id="cloud-attach-title" className="text-[15px] font-medium text-[#1f2937]">Attach from Cloud</h2>
        <button type="button" onClick={onClose} aria-label="Close cloud attachment" className="flex h-6 w-6 items-center justify-center rounded-full border border-[#e6e8ed] bg-white text-[#4b5563] hover:bg-[#f1f3f8]">
          <span aria-hidden="true" className="text-[17px] leading-none">×</span>
        </button>
      </header>
      <div className="flex flex-1 items-center justify-center overflow-y-auto bg-[#eeeeee] p-6">
        <div className="flex max-w-[360px] flex-col items-center text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-sm">
            <CloudProviderMark provider={provider.id} />
          </span>
          <h3 className="mt-4 text-[16px] font-medium text-[#303746]">Connect to {provider.name}</h3>
          <p className="mt-2 text-[13px] leading-5 text-[#6b7280]">Sign in to {provider.name} to browse and attach your receipt files.</p>
          <a
            href={provider.url}
            target="_blank"
            rel="noreferrer"
            className="mt-5 inline-flex h-9 items-center rounded-[4px] bg-[#3b82f6] px-4 text-[13px] font-medium text-white hover:bg-[#2563eb]"
          >
            Continue to {provider.name}
          </a>
        </div>
      </div>
    </section>
  </div>;
}

function QuickAddButton({ label, icon, color, onClick }: { label: string; icon: ReactNode; color: 'blue' | 'green' | 'orange'; onClick: () => void }) {
  const colors = {
    blue: 'bg-[#e9f2ff] text-[#5594f6]',
    green: 'bg-[#e5faf3] text-[#28c18a]',
    orange: 'bg-[#fff0e5] text-[#ff8735]',
  };
  return <button type="button" onClick={onClick} className="flex min-h-[150px] flex-col items-center justify-center gap-2 rounded-[7px] border border-[#e8ebf4] bg-white text-[13px] text-[#26334a] transition-colors hover:border-[#cbd5e7] hover:bg-[#fcfdff]">
    <span className={`flex h-11 w-11 items-center justify-center rounded-full ${colors[color]}`}>{icon}</span>{label}
  </button>;
}

function ReceiptQuickIcon() {
  return <span className="flex h-5 w-4 items-center justify-center rounded-[2px] border border-current text-[11px] leading-none">▤</span>;
}

function SummaryCount({ label, value, onClick }: { label: string; value: string; onClick: () => void }) {
  return <button type="button" onClick={onClick} className="min-w-[130px] text-left text-[#65728b] hover:text-[#2878ec]"><span className="block">{label}</span><span className="mt-0.5 block text-[#28344b]"><span className="text-[#2878ec]">{value.split(' ')[0]}</span>{` ${value.split(' ').slice(1).join(' ')}`}</span></button>;
}

function EmptyTasksIllustration() {
  return <svg aria-hidden="true" viewBox="0 0 220 140" className="h-[130px] w-[210px]">
    <path d="M37 89 55 42h111l18 47-15 17H52Z" fill="#f3f4f7" />
    <path d="m75 71 16-39h39l17 39" fill="none" stroke="#e4e6ed" strokeLinecap="round" strokeLinejoin="round" strokeWidth="13" />
    <path d="M55 70h113v35a7 7 0 0 1-7 7H62a7 7 0 0 1-7-7Z" fill="#4a88f5" />
    <path d="M55 70h57l-4 9H55Z" fill="#a8c8ff" />
    <path d="M91 82h31v4H91z" fill="#dbe8ff" />
    <path d="M137 15a17 17 0 0 1 17 17" fill="none" stroke="#d7dce7" strokeDasharray="2 3" />
    <path d="m151 13 10 5-9 5Z" fill="#9ca6b7" />
    <path d="m176 27 9-5v11Z" fill="#ffbd3e" />
  </svg>;
}

function HomeFooter({ onHelp }: { onHelp: () => void }) {
  return <footer className="mt-1 bg-[#f8f9fd] px-7 py-7 max-[767px]:px-4">
    <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-5 md:grid-cols-3">
      <div><h2 className="mb-2 text-[13px] text-[#77839a]">Contact Us</h2><div className="flex min-h-[140px] items-center gap-6 rounded-[4px] bg-white px-6"><Mail className="h-6 w-6 shrink-0 text-[#26334a]" /><p className="text-[13px]">Need help? <a href="mailto:support@rare.example" className="text-[#2878ec]">Drop us an email</a> and we'll get back to you.</p></div></div>
      <div><h2 className="mb-2 text-[13px] text-[#77839a]">Expense on the go!</h2><div className="flex min-h-[140px] items-center justify-center gap-5 rounded-[4px] bg-white px-4">
        <div className="flex h-[124px] w-[76px] flex-col overflow-hidden rounded-[12px] border-[5px] border-[#f1f3f7] bg-[#fff] p-1 shadow-sm"><div className="mx-auto mb-2 h-1 w-6 rounded bg-[#e6e9f0]" /><div className="grid grid-cols-3 gap-1"><span className="h-6 rounded bg-[#ff7878]" /><span className="h-6 rounded bg-[#52c89a]" /><span className="h-6 rounded bg-[#ffb24c]" /></div><div className="mt-2 h-1 rounded bg-[#e7eaf0]" /><div className="mt-1 h-1 w-4/5 rounded bg-[#e7eaf0]" /><div className="mt-3 h-1 rounded bg-[#e7eaf0]" /><div className="mt-1 h-1 w-3/4 rounded bg-[#e7eaf0]" /></div>
        <div className="text-[13px] leading-5">Download the mobile app for<br />Android or iOS<div className="mt-3 flex gap-3"><button type="button" onClick={onHelp} aria-label="iOS app" className="text-[19px] text-[#202939]">●</button><button type="button" onClick={onHelp} aria-label="Android app" className="text-[19px] text-[#202939]"><Smartphone className="h-5 w-5" /></button></div></div>
      </div></div>
      <div><h2 className="mb-2 text-[13px] text-[#77839a]">Resources</h2><div className="min-h-[140px] rounded-[4px] bg-white px-6 py-5">
        <button type="button" onClick={onHelp} className="flex items-center gap-3 py-1.5 text-[13px] hover:text-[#2878ec]"><FileQuestion className="h-4 w-4 text-[#ff6484]" />Help Documentation</button>
        <button type="button" onClick={onHelp} className="flex items-center gap-3 py-1.5 text-[13px] hover:text-[#2878ec]"><CircleHelp className="h-4 w-4 text-[#36c894]" />FAQ</button>
        <button type="button" onClick={onHelp} className="flex items-center gap-3 py-1.5 text-[13px] hover:text-[#2878ec]"><BookOpen className="h-4 w-4 text-[#9a63ff]" />Essential Business Guides</button>
      </div></div>
    </div>
    <div className="mx-auto mt-7 max-w-[1320px] border-t border-[#e8ebf4] pt-8">
      <div className="grid grid-cols-1 gap-7 md:grid-cols-3 md:pl-[23%]">
        <FooterLinks title="OTHER ZOHO APPS" links={['Accounting Software', 'Ecommerce Software', 'End-to-end Billing Solution', 'Invoice Software', 'Inventory Management', 'HR Software', 'CRM & Other Apps']} />
        <FooterLinks title="HELP & SUPPORT" links={['Contact Support', 'Request a Feature', 'Help Documentation', 'Register for Webinar', 'FAQ']} />
        <FooterLinks title="QUICK LINKS" links={['Features', 'Integrations', 'Mobile Apps', 'Resources', 'Essential Business Guides', "What's New?"]} />
      </div>
    </div>
    <div className="mx-auto mt-7 max-w-[1320px] border-t border-[#e8ebf4] pt-4 text-center text-[12px] text-[#33415c]">© 2026, Rare Global Food Trading Corp. All Rights Reserved.</div>
  </footer>;
}

function FooterLinks({ title, links }: { title: string; links: string[] }) {
  return <div><h3 className="text-[12px] font-medium text-[#28344b]">{title}</h3><div className="mt-1 h-[2px] w-6 bg-[#28344b]" />{links.map((link) => <a key={link} href="#top" onClick={(event) => event.preventDefault()} className="mt-3 block text-[13px] text-[#33415c] hover:text-[#2878ec]">{link}</a>)}</div>;
}
