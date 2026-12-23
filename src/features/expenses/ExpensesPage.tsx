import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowDown, ArrowDownToLine, ArrowLeft, ArrowLeftRight, ArrowRight, ArrowUp, ArrowUpFromLine, CalendarDays, Check, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, ClipboardCheck, Cloud, Copy, CreditCard, Download, ExternalLink, FileText, Filter,
  Expand, Folder, Info, List, Mail, MapPin, MessageSquare, MoreHorizontal, Plane, Plus, ReceiptText, RefreshCw, Settings,
  Search, Send, Star, Table2, Trash2, TriangleAlert, Upload, UserRound, X,
} from 'lucide-react';
import { useDb } from '@/src/hooks/useDbData';
import { useSessionStore } from '@/src/store/session';
import { useUIStore } from '@/src/store/ui';
import { useExpenseSortStore, type ExpenseSortField, type SortDirection } from '@/src/store/expenseSort';
import { RevealText } from '@/src/components/motion/RevealText';
import type { ExpenseExportRow } from '@/src/features/expenses/ExpenseImportExport';
import { rareApi } from '@/src/api';
import { formatAmount } from '@/src/lib/money';
import type { Currency, Expense } from '@/src/types';

type TabId = 'unreported' | 'all' | 'expired' | 'uncategorized' | 'archived' | 'policy';
type ModalTab = 'expense' | 'per-diem' | 'bulk' | 'cards';
type ViewMode = 'list' | 'receipt' | 'calendar';
type SearchScope = 'Expenses' | 'Trips' | 'Reports' | 'Advances' | 'Purchase Requests';

interface AdvancedSearchValues {
  scope: SearchScope;
  fields: Record<string, string>;
}

interface ExpenseForm {
  report: string; expenseDate: string; merchant: string; category: string;
  amount: string; currency: string; claim: boolean; tax: string;
  location: string; paymentMode: string; description: string; customer: string;
  billable: boolean; project: string; expenseLocation: string; reference: string;
  accountingTags: string; segment: string; supplier: string; purchaseRequest: string;
}

interface BulkRow {
  expenseDate: string; merchant: string; category: string; amount: string; currency: string;
  tax: string; taxInclusive: boolean; location: string; reimbursable: boolean;
  paymentMode: string; reference: string;
  accountingTags: string; segment: string; supplier: string;
  description: string; customer: string; project: string;
}

interface ModalPayload {
  perDiem: { travelLocation: string; location: string; start: string; end: string };
  rows: BulkRow[];
}

const emptyForm = (): ExpenseForm => ({
  report: '', expenseDate: '', merchant: '', category: '', amount: '',
  currency: 'PHP', claim: true, tax: '', location: '[Company Name]',
  paymentMode: 'Cash', description: '', customer: '', billable: false,
  project: '', expenseLocation: '[Company Name]', reference: '',
  accountingTags: '', segment: '', supplier: '', purchaseRequest: '',
});

const emptyBulkRow = (): BulkRow => ({
  expenseDate: '', merchant: '', category: '', amount: '', currency: 'PHP', tax: '',
  taxInclusive: false, location: '[Company Name]', reimbursable: true,
  paymentMode: 'Cash', reference: '', accountingTags: '',
  segment: '', supplier: '', description: '', customer: '', project: '',
});

function parseDate(value: string) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function displayDate(value: string) {
  const date = parseDate(value);
  return date
    ? date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
    : value;
}

function statusLabel(status: Expense['status']) {
  if (status === 'reimbursed') return 'REIMBURSED';
  if (status === 'approved') return 'APPROVED';
  if (status === 'submitted') return 'AWAITING APPROVAL';
  if (status === 'rejected') return 'REJECTED';
  if (status === 'unsubmitted') return 'UNSUBMITTED';
  return 'UNREPORTED';
}

function statusClass(status: Expense['status']) {
  if (status === 'reimbursed') return 'bg-[#20b47b] text-white';
  if (status === 'approved') return 'bg-[#e2f6ef] text-[#18a576]';
  if (status === 'submitted') return 'bg-[#fff1e7] text-[#f07824]';
  if (status === 'rejected') return 'bg-[#fff0f0] text-[#dc4c4c]';
  return 'bg-[#fff1e7] text-[#f07824]';
}

function isImageDocument(document: Expense['documents'][number]) {
  if (document.media_type) return document.media_type.startsWith('image/');
  return /\.(png|jpe?g|gif|webp|svg)$/i.test(document.file_name);
}

function Required({ children }: { children: ReactNode }) {
  return <span className="text-[#d92d20]">{children} *</span>;
}

function Field({ label, required, children }: { label: string; required?: boolean; children: ReactNode }) {
  return <label className="block"><span className="mb-1 block text-[12px] font-medium text-[#303030]">{required ? <Required>{label}</Required> : label}</span>{children}</label>;
}

function SelectControl({
  value, onChange, options, placeholder = 'Select', required,
}: {
  value: string; onChange: (value: string) => void; options: string[];
  placeholder?: string; required?: boolean;
}) {
  return (
    <select value={value} required={required} onChange={(event) => onChange(event.target.value)}
      className="h-9 w-full rounded-[4px] border border-[#d8d8d8] bg-white px-3 text-[13px] outline-none focus:border-[#2f78e9]">
      <option value="">{placeholder}</option>
      {options.map((option) => <option key={option} value={option}>{option}</option>)}
    </select>
  );
}

function SearchSelect({ id, value, options, placeholder, onChange }: {
  id: string; value: string; options: string[]; placeholder: string;
  onChange: (value: string) => void;
}) {
  const canAdd = value.trim() && !options.some((option) => option.toLowerCase() === value.trim().toLowerCase());
  return (
    <div>
      <input id={id} list={`${id}-options`} value={value} placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className="h-9 w-full rounded-[4px] border border-[#d8d8d8] px-3 text-[13px] outline-none focus:border-[#2f78e9]" />
      <datalist id={`${id}-options`}>{options.map((option) => <option key={option} value={option} />)}</datalist>
      {canAdd && <button type="button" onClick={() => onChange(value.trim())} className="mt-1 text-[11px] font-medium text-[#2f78e9]">+ Add "{value.trim()}"</button>}
    </div>
  );
}

function DropZone({
  onFile, onCloud, compact = false,
}: {
  onFile: (file: File) => void; onCloud?: () => void; compact?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  return (
    <div onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => { event.preventDefault(); setDragging(false); const file = event.dataTransfer.files[0]; if (file) onFile(file); }}
      onClick={() => inputRef.current?.click()}
      className={`cursor-pointer border-2 border-dashed text-center transition-colors ${dragging ? 'border-[#2f78e9] bg-[#edf5ff]' : 'border-[#d5dce2] bg-[#f8fafb]'} ${compact ? 'h-full min-h-0 flex flex-col items-center justify-center' : 'h-[340px] flex flex-col items-center justify-center'}`}>
      <input ref={inputRef} type="file" className="hidden" onChange={(event) => { const file = event.target.files?.[0]; if (file) onFile(file); }} />
      <div className={`mb-5 flex h-14 w-14 items-center justify-center rounded-full ${compact ? 'border border-[#f1f3f5] bg-white shadow-sm' : 'bg-[#eef1f4]'}`}><Upload className="h-7 w-7 text-[#637381]" /></div>
      {compact ? (
        <p className="text-[15px] text-black">
          Attach receipts from <button type="button" onClick={(event) => { event.stopPropagation(); inputRef.current?.click(); }} className="text-[#2f78e9] underline">computer</button> or <button type="button" onClick={(event) => { event.stopPropagation(); onCloud?.(); }} className="text-[#2f78e9] underline">cloud</button>
        </p>
      ) : <p className="text-[21px] text-[#2f78e9]">Drag & Drop Receipts</p>}
      {!compact && <p className="mt-1 text-[14px] text-[#637381]">or click here to upload</p>}
    </div>
  );
}

function EmptyIllustration({ message }: { message: string }) {
  return (
    <div className="flex min-h-[520px] flex-col items-center justify-center text-center">
      <div className="relative mb-7 h-24 w-52">
        <div className="absolute left-5 top-7 flex h-14 w-14 items-center justify-center rounded-full bg-[#f1f6fb]"><Plane className="h-7 w-7 text-[#f0a01f]" /></div>
        <div className="absolute right-5 top-7 flex h-14 w-14 items-center justify-center rounded-full bg-[#f1f6fb]"><CreditCard className="h-7 w-7 text-[#4268ad]" /></div>
        <div className="absolute bottom-0 left-1/2 h-12 w-52 -translate-x-1/2 rounded-[50%] border-b-2 border-[#dde5ed]" />
      </div>
      <p className="text-[19px] text-[#303030]">{message}</p>
    </div>
  );
}

function ExpenseFields({
  form, update, db, perDiem = false, itemizeOpen, setItemizeOpen,
}: {
  form: ExpenseForm; update: <K extends keyof ExpenseForm>(key: K, value: ExpenseForm[K]) => void;
  db: ReturnType<typeof useDb>; perDiem?: boolean; itemizeOpen: boolean;
  setItemizeOpen: (open: boolean) => void;
}) {
  const common = (
    <>
      <Field label="Payment Mode" required><SelectControl value={form.paymentMode} onChange={(value) => update('paymentMode', value)} options={['Cash', 'Corporate Card', 'Personal']} required /></Field>
      <Field label="Description"><textarea value={form.description} onChange={(event) => update('description', event.target.value)} rows={3} className="w-full rounded-[4px] border border-[#d8d8d8] p-3 text-[13px]" /></Field>
      <Field label="Customer"><SelectControl value={form.customer} onChange={(value) => update('customer', value)} options={db.customers.map((item) => item.name)} /></Field>
      <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={form.billable} onChange={(event) => update('billable', event.target.checked)} /> Billable</label>
      <Field label="Project"><SelectControl value={form.project} onChange={(value) => update('project', value)} options={db.projects.map((item) => item.name)} /></Field>
      <Field label="Expense Location"><SelectControl value={form.expenseLocation} onChange={(value) => update('expenseLocation', value)} options={['[Company Name]', 'Manila', 'Dubai']} /></Field>
      <Field label="Reference#"><input value={form.reference} onChange={(event) => update('reference', event.target.value)} className="h-9 w-full rounded-[4px] border border-[#d8d8d8] px-3 text-[13px]" /></Field>
      <Field label="Accounting Tags" required><SelectControl value={form.accountingTags} onChange={(value) => update('accountingTags', value)} options={['None', 'Tag A']} required /></Field>
      <Field label="Segment" required><SelectControl value={form.segment} onChange={(value) => update('segment', value)} options={['None', 'Segment A']} required /></Field>
      <Field label="Supplier classification" required><SelectControl value={form.supplier} onChange={(value) => update('supplier', value)} options={['None', 'Supplier A']} required /></Field>
    </>
  );
  if (perDiem) return <div className="space-y-4">{common}</div>;
  return (
    <div className="space-y-4">
      <Field label="Report"><SelectControl value={form.report} onChange={(value) => update('report', value)} options={db.reports.map((item) => item.report_name)} /></Field>
      <Field label="Expense Date" required><input type="text" placeholder="eg: 31 Jan 2025" value={form.expenseDate} onChange={(event) => update('expenseDate', event.target.value)} required className="h-9 w-full rounded-[4px] border border-[#d8d8d8] px-3 text-[13px]" /></Field>
      <Field label="Merchant"><SearchSelect id="merchant" value={form.merchant} options={db.merchants.map((item) => item.name)} placeholder="Select or type to add" onChange={(value) => update('merchant', value)} /></Field>
      <Field label="Category" required><SelectControl value={form.category} onChange={(value) => update('category', value)} options={db.categories.map((item) => item.name)} required /></Field>
      <div>
        <div className="mb-1 flex items-center justify-between"><span className="text-[12px] font-medium text-[#d92d20]">Amount *</span><button type="button" onClick={() => setItemizeOpen(!itemizeOpen)} className="text-[12px] text-[#2f78e9]">Itemize</button></div>
        <div className="flex"><select value={form.currency} onChange={(event) => update('currency', event.target.value)} className="h-9 rounded-l-[4px] border border-r-0 border-[#d8d8d8] bg-[#f7f7f7] px-2 text-[12px]"><option>PHP</option><option>AED</option><option>USD</option></select><input type="number" step="0.01" value={form.amount} onChange={(event) => update('amount', event.target.value)} required placeholder="0.00" className="h-9 min-w-0 flex-1 rounded-r-[4px] border border-[#d8d8d8] px-3 text-right text-[13px]" /></div>
        {itemizeOpen && <div className="mt-2 grid grid-cols-2 gap-2 rounded border p-2"><input placeholder="Line description" className="h-8 border px-2 text-[12px]" /><input type="number" step="0.01" placeholder="0.00" className="h-8 border px-2 text-[12px]" /></div>}
      </div>
      <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={form.claim} onChange={(event) => update('claim', event.target.checked)} /> Claim reimbursement <CircleHelp className="h-3.5 w-3.5 text-[#637381]" /></label>
      <Field label="Tax"><SelectControl value={form.tax} onChange={(value) => update('tax', value)} options={['VAT 12%', 'VAT 5%', 'No tax']} /></Field>
      <Field label="Location"><SelectControl value={form.location} onChange={(value) => update('location', value)} options={['[Company Name]', 'Manila', 'Dubai']} /></Field>
      {common}
      <Field label="Purchase Request"><SelectControl value={form.purchaseRequest} onChange={(value) => update('purchaseRequest', value)} options={['PR-00000', 'PR-00001']} /></Field>
    </div>
  );
}

function BulkRowView({
  row, index, update, onAttach, onRemove, categories,
}: {
  row: BulkRow; index: number; update: (row: BulkRow) => void;
  onAttach: () => void; onRemove: () => void; categories: string[];
}) {
  const set = (key: keyof BulkRow, value: string | boolean) => update({ ...row, [key]: value });
  return (
    <>
      <tr className="h-[58px] border-b border-[#e4e6f3]">
        <td className="w-7 text-center font-mono text-[12px] text-[#536183]">{index + 1}</td>
        <td className="w-20 px-2 text-center">
          <button type="button" onClick={onAttach} title="Attach receipt" aria-label={`Attach receipt to row ${index + 1}`} className="flex h-11 w-11 items-center justify-center rounded border border-dashed border-[#b8c2dd] text-[#2f78e9] hover:bg-[#f4f7ff]"><Plus className="h-5 w-5" /></button>
        </td>
        <td className="min-w-[198px] border-l border-[#eceef6] px-3"><input value={row.expenseDate} onChange={(event) => set('expenseDate', event.target.value)} placeholder="eg: 31 Jan 2025" className="h-10 w-full min-w-0 border-0 bg-transparent text-[13px] outline-none" /></td>
        <td className="min-w-[198px] border-l border-[#eceef6] px-3"><input value={row.merchant} onChange={(event) => set('merchant', event.target.value)} placeholder="Select or type to add" className="h-10 w-full min-w-0 border-0 bg-transparent text-[13px] outline-none" /></td>
        <td className="min-w-[198px] border-l border-[#eceef6] px-3"><select value={row.category} onChange={(event) => set('category', event.target.value)} className="h-10 w-full bg-transparent text-[13px] outline-none"><option value="">Select</option>{categories.map((category) => <option key={category}>{category}</option>)}</select></td>
        <td className="min-w-[230px] border-l border-[#eceef6] px-3">
          <div className="flex items-center gap-1">
            <select aria-label={`Currency for row ${index + 1}`} value={row.currency} onChange={(event) => set('currency', event.target.value as Currency)} className="h-10 w-16 bg-transparent text-[13px] outline-none"><option>PHP</option><option>AED</option><option>USD</option><option>INR</option><option>EUR</option><option>GBP</option><option>SAR</option><option>SGD</option></select>
            <input aria-label={`Amount for row ${index + 1}`} type="number" min="0" step="0.01" value={row.amount} onChange={(event) => set('amount', event.target.value)} placeholder="0.00" className="h-10 w-full min-w-0 border-0 bg-transparent text-[13px] outline-none" />
          </div>
        </td>
        <td className="min-w-[198px] border-l border-[#eceef6] px-3"><select value={row.tax} onChange={(event) => set('tax', event.target.value)} className="h-10 w-full bg-transparent text-[13px] outline-none"><option value="">Select</option><option>VAT 12%</option><option>VAT 5%</option><option>No tax</option></select></td>
        <td className="w-[150px] border-l border-[#eceef6] text-center"><input aria-label={`Tax inclusive for row ${index + 1}`} type="checkbox" checked={row.taxInclusive} onChange={(event) => set('taxInclusive', event.target.checked)} /></td>
        <td className="min-w-[150px] border-l border-[#eceef6] px-3"><select value={row.location} onChange={(event) => set('location', event.target.value)} className="h-10 w-full bg-transparent text-[13px] outline-none"><option>[Company Name]</option><option>Manila</option><option>Dubai</option></select></td>
        <td className="w-[150px] border-l border-[#eceef6] text-center"><input aria-label={`Reimbursable for row ${index + 1}`} type="checkbox" checked={row.reimbursable} onChange={(event) => set('reimbursable', event.target.checked)} /></td>
        <td className="min-w-[185px] border-l border-[#eceef6] px-3"><select value={row.paymentMode} onChange={(event) => set('paymentMode', event.target.value)} className="h-10 w-full bg-transparent text-[13px] outline-none"><option>Cash</option><option>Corporate Card</option><option>Personal</option></select></td>
        <td className="min-w-[185px] border-l border-[#eceef6] px-3"><input value={row.reference} onChange={(event) => set('reference', event.target.value)} className="h-10 w-full min-w-0 border-0 bg-transparent text-[13px] outline-none" /></td>
        <td className="w-12 border-l border-[#eceef6] text-center"><button type="button" onClick={onRemove} aria-label={`Remove row ${index + 1}`} title="Remove row" className="text-[#d92d20] hover:text-[#a61b1b]"><Trash2 className="h-4 w-4" /></button></td>
      </tr>
      <tr className="h-6 border-b border-[#e4e6f3] bg-[#f8f8f9]">
        <td colSpan={13} className="px-3">
          <div className="flex h-6 items-center gap-5 whitespace-nowrap text-[12px]">
            <label className="text-[#d92d20]">ACCOUNTING TAGS * <select value={row.accountingTags} onChange={(event) => set('accountingTags', event.target.value)} className="ml-1 h-6 min-w-16 bg-transparent text-[#536183] outline-none"><option value="">None</option><option>Tag A</option></select></label>
            <label className="text-[#d92d20]">SEGMENT * <select value={row.segment} onChange={(event) => set('segment', event.target.value)} className="ml-1 h-6 min-w-16 bg-transparent text-[#536183] outline-none"><option value="">None</option><option>Segment A</option></select></label>
            <label className="text-[#d92d20]">SUPPLIER CLASSIFICATION * <select value={row.supplier} onChange={(event) => set('supplier', event.target.value)} className="ml-1 h-6 min-w-16 bg-transparent text-[#536183] outline-none"><option value="">None</option><option>Supplier A</option></select></label>
          </div>
        </td>
      </tr>
    </>
  );
}

function ExpenseModal({
  open, tab, setTab, onClose, form, update, db, saving, onSave, onSaveAndNew, onDirty,
  onFile, onToast, onHelp,
}: {
  open: boolean; tab: ModalTab; setTab: (tab: ModalTab) => void; onClose: () => void;
  form: ExpenseForm; update: <K extends keyof ExpenseForm>(key: K, value: ExpenseForm[K]) => void;
  db: ReturnType<typeof useDb>; saving: boolean;
  onSave: (tab: ModalTab, payload: ModalPayload) => void;
  onSaveAndNew: () => void; onDirty: () => void;
  onFile: () => void; onToast: (message: string) => void; onHelp: () => void;
}) {
  const [receiptName, setReceiptName] = useState('');
  const [bulkReport, setBulkReport] = useState('');
  const [bulkRows, setBulkRows] = useState<BulkRow[]>(Array.from({ length: 5 }, emptyBulkRow));
  const [itemizeOpen, setItemizeOpen] = useState(false);
  const [perDiem, setPerDiem] = useState({ travelLocation: '', location: '[Company Name]', start: '', end: '' });
  const [cardProvider, setCardProvider] = useState('Corporate Card');
  const [cardMenuOpen, setCardMenuOpen] = useState(false);
  const cardMenuRef = useRef<HTMLDivElement>(null);
  const formValid = Boolean(form.expenseDate && form.category && Number(form.amount) > 0 && form.paymentMode && form.accountingTags && form.segment && form.supplier);
  const perDiemValid = Boolean(perDiem.travelLocation && perDiem.start && perDiem.end && form.paymentMode && form.accountingTags && form.segment && form.supplier);
  const bulkValid = bulkRows.length > 0 && bulkRows.every((row) => row.expenseDate && row.category && Number(row.amount) > 0 && row.paymentMode && row.accountingTags && row.segment && row.supplier);
  const dates = useMemo(() => {
    const start = parseDate(perDiem.start);
    const end = parseDate(perDiem.end);
    if (!start || !end || start > end) return [];
    const values: string[] = [];
    const cursor = new Date(start);
    while (cursor <= end && values.length < 31) { values.push(cursor.toISOString().slice(0, 10)); cursor.setDate(cursor.getDate() + 1); }
    return values;
  }, [perDiem.start, perDiem.end]);
  useEffect(() => {
    if (!cardMenuOpen) return;
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!cardMenuRef.current?.contains(event.target as Node)) setCardMenuOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    return () => document.removeEventListener('pointerdown', closeOnOutsidePointer);
  }, [cardMenuOpen]);
  if (!open) return null;
  const modalTabs: { id: ModalTab; label: string; icon: ReactNode }[] = [
    { id: 'expense', label: 'Add Expense', icon: <ReceiptText className="h-4 w-4" /> },
    { id: 'per-diem', label: 'Add Per Diem', icon: <CalendarDays className="h-4 w-4" /> },
    { id: 'bulk', label: 'Bulk Add Expenses', icon: <Table2 className="h-4 w-4" /> },
    { id: 'cards', label: 'From Cards', icon: <CreditCard className="h-4 w-4" /> },
  ];
  const payload = { perDiem, rows: bulkRows };
  const compactModalTab = tab === 'bulk' || tab === 'cards';
  const bulkModalTab = tab === 'bulk';
  return (
    <div className="fixed inset-0 z-50 animate-fade-rise bg-white text-[#303030]" role="dialog" aria-modal="true">
      <div className={`flex items-center border-b border-[#e5e5e5] ${bulkModalTab ? 'h-14 bg-[#f4f4fa]' : compactModalTab ? 'h-9 bg-[#f4f4fa]' : 'h-12 bg-[#f4f4fa]'}`}>
        <div className="flex h-full">{modalTabs.map((item) => <button key={item.id} onClick={() => { setCardMenuOpen(false); setTab(item.id); }} className={`flex items-center gap-2 px-5 text-[13px] ${compactModalTab ? 'gap-1.5 px-3 text-[10px] [&_svg]:h-3 [&_svg]:w-3' : ''} ${bulkModalTab ? 'px-4 text-[13px] [&_svg]:h-4 [&_svg]:w-4' : ''} ${tab === item.id ? 'border-b-2 border-[#2f78e9] text-[#2f78e9]' : ''}`}>{item.icon}{item.label}</button>)}</div>
        {compactModalTab && <button onClick={onHelp} aria-label="Help" title="Help" className="ml-auto mr-2 flex h-4 w-4 items-center justify-center rounded-[2px] bg-[#f0a01f] text-white"><CircleHelp className="h-3 w-3" /></button>}
        <button onClick={onClose} aria-label="Close" title="Close" className={`mr-4 flex items-center justify-center rounded border ${compactModalTab ? 'h-5 w-5' : 'ml-auto h-9 w-9'} ${bulkModalTab ? 'h-9 w-9' : ''}`}><X className={bulkModalTab ? 'h-5 w-5' : compactModalTab ? 'h-3 w-3' : 'h-5 w-5'} /></button>
      </div>
      {tab === 'expense' && (
        <div className="flex h-[calc(100vh-48px)] min-h-0 flex-col">
          <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(380px,460px)] max-[760px]:grid-cols-1 max-[760px]:grid-rows-[minmax(220px,38vh)_minmax(0,1fr)]">
            <div className="min-h-0 border-r p-7 max-[760px]:border-r-0 max-[760px]:border-b max-[760px]:p-3"><DropZone compact onFile={(file) => { setReceiptName(file.name); onDirty(); }} onCloud={() => onToast('Cloud picker opened.')} />{receiptName && <p className="mt-2 text-[12px]">Attached: {receiptName}</p>}</div>
            <div className="min-h-0 overflow-y-auto p-6 max-[760px]:p-4"><ExpenseFields form={form} update={update} db={db} itemizeOpen={itemizeOpen} setItemizeOpen={setItemizeOpen} /></div>
          </div>
          <div className="flex min-h-[56px] shrink-0 items-center justify-between gap-4 border-t border-[#e4e6f3] px-7 max-[760px]:px-3">
            <div className="min-w-0 text-[12px] text-[#536183]"><Info className="mr-1 inline h-3.5 w-3.5" />Why add expenses manually when you can get those receipts autoscanned. <button onClick={onHelp} className="text-[#2f78e9]">Learn More!</button></div>
            <div className="flex shrink-0 justify-end gap-2"><button disabled={!formValid || saving} title={!formValid ? 'Complete all required fields' : undefined} onClick={() => onSave(tab, payload)} className="h-9 rounded bg-[#2f78e9] px-4 text-[13px] text-white disabled:cursor-not-allowed disabled:opacity-40">{saving ? 'Saving...' : 'Save and Close'}</button><button disabled={!formValid || saving} title={!formValid ? 'Complete all required fields' : undefined} onClick={onSaveAndNew} className="h-9 rounded border px-4 text-[13px] disabled:cursor-not-allowed disabled:opacity-40">Save and New</button><button onClick={onClose} className="h-9 rounded border px-4 text-[13px]">Cancel</button></div>
          </div>
        </div>
      )}
      {tab === 'per-diem' && (
        <div className="flex h-[calc(100vh-56px)] flex-col">
          <div className="flex-1 overflow-y-auto p-6">
            <div className="grid max-w-5xl grid-cols-2 gap-4">
              <Field label="Report"><SelectControl value={form.report} onChange={(value) => update('report', value)} options={db.reports.map((item) => item.report_name)} /></Field>
              <Field label="Travel Location" required><SelectControl value={perDiem.travelLocation} onChange={(value) => { setPerDiem({ ...perDiem, travelLocation: value }); onDirty(); }} options={['Manila', 'Dubai', 'Singapore']} required /></Field>
              <Field label="Location"><SelectControl value={perDiem.location} onChange={(value) => { setPerDiem({ ...perDiem, location: value }); onDirty(); }} options={['[Company Name]', 'Manila', 'Dubai']} /></Field>
              <div className="grid grid-cols-2 gap-3"><Field label="Date" required><input type="text" placeholder="eg: 31 Jan 2025" value={perDiem.start} onChange={(event) => { setPerDiem({ ...perDiem, start: event.target.value }); onDirty(); }} className="h-9 w-full border px-2" /></Field><Field label="End Date" required><input type="text" placeholder="eg: 31 Jan 2025" value={perDiem.end} onChange={(event) => { setPerDiem({ ...perDiem, end: event.target.value }); onDirty(); }} className="h-9 w-full border px-2" /></Field></div>
            </div>
            <div className={`mt-6 ${!perDiem.travelLocation || !dates.length ? 'opacity-50' : ''}`}>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-[16px] font-semibold">Total Expenses <span className="ml-2 rounded-full bg-[#edf5ff] px-2 text-[12px] text-[#2f78e9]">{dates.length}</span></h3>
                <p className="flex items-center gap-1 text-[12px] text-[#637381]"><Info className="h-3.5 w-3.5" /> Separate Per diem expense will be created for each day.</p>
              </div>
              <div className="overflow-x-auto rounded border border-[#e4e6f3]">
                <table className="w-full min-w-[560px] text-left text-[12px]">
                  <thead><tr className="h-9 border-b border-[#e4e6f3] bg-[#fafafa] text-[11px] font-medium text-[#536183]">
                    <th className="w-10 p-2"><input type="checkbox" defaultChecked={dates.length > 0} /></th>
                    <th className="p-2">DATE</th>
                    <th className="p-2">REIMBURSABLE</th>
                    <th className="p-2 text-right">AMOUNT</th>
                  </tr></thead>
                  <tbody>
                    {dates.length ? dates.map((date) => <tr key={date} className="h-10 border-b border-[#e4e6f3] last:border-0">
                      <td className="p-2"><input type="checkbox" defaultChecked /></td>
                      <td className="p-2">{displayDate(date)}</td>
                      <td className="p-2"><input type="checkbox" defaultChecked /></td>
                      <td className="p-2 text-right">0.00</td>
                    </tr>) : <tr><td colSpan={4} className="h-16 p-4 text-center text-[13px] text-[#637381]">Enter all the mandatory details to create per diem expenses.</td></tr>}
                  </tbody>
                </table>
              </div>
            </div>
            <div className={`mt-6 max-w-2xl ${!perDiem.travelLocation || !dates.length ? 'opacity-50 pointer-events-none' : ''}`}><ExpenseFields form={form} update={update} db={db} perDiem itemizeOpen={itemizeOpen} setItemizeOpen={setItemizeOpen} /></div>
          </div>
          <div className="flex justify-end gap-2 border-t p-3"><button disabled={!perDiemValid} title={!perDiemValid ? 'Complete all required fields' : undefined} onClick={() => onSave(tab, payload)} className="h-9 rounded bg-[#2f78e9] px-4 text-[13px] text-white disabled:cursor-not-allowed disabled:opacity-40">Save and Close</button><button onClick={onClose} className="h-9 rounded border px-4 text-[13px]">Cancel</button></div>
        </div>
      )}
      {tab === 'bulk' && (
        <div className="flex h-[calc(100vh-56px)] flex-col overflow-hidden">
          <div className="min-h-0 flex-1 overflow-auto">
          <div className="w-max min-w-full">
          <div className="px-4 pb-5 pt-6">
            <label className="block w-full max-w-[340px]">
              <span className="mb-1 block text-[12px] text-[#536183]">Report</span>
              <select value={bulkReport} onChange={(event) => { setBulkReport(event.target.value); onDirty(); }} className="h-9 w-full rounded-[2px] border border-[#d7d9e8] bg-white px-3 text-[12px] text-[#536183] outline-none focus:border-[#2f78e9]">
                <option value="">Select</option>{db.reports.map((item) => <option key={item.id} value={item.report_name}>{item.report_name}</option>)}
              </select>
            </label>
          </div>
          <div className="border-y border-[#e4e6f3]">
            <table className="w-full min-w-[2020px] border-collapse text-left">
              <thead>
                <tr className="h-11 border-b border-[#e4e6f3] bg-white font-mono text-[12px] tracking-[0.04em] text-[#536183]">
                  <th className="w-7 text-center"><Table2 className="mx-auto h-4 w-4 text-[#2f78e9]" /></th>
                  <th className="w-20 border-l border-[#eceef6] text-center"></th>
                  {[
                    ['EXPENSE DATE *', true], ['MERCHANT', false], ['CATEGORY *', true],
                    ['AMOUNT *', true], ['TAX', false], ['TAX INCLUSIVE', false],
                    ['LOCATION', false], ['REIMBURSABLE', false], ['PAYMENT MODE *', true], ['REFERENCE#', false],
                  ].map(([label, required], index) => (
                    <th key={String(label)} className={`border-l border-[#eceef6] px-3 text-left font-medium ${required ? 'text-[#d92d20]' : ''}`}>
                      {label}
                    </th>
                  ))}
                  <th className="w-12 border-l border-[#eceef6]"></th>
                </tr>
              </thead>
              <tbody>
                {bulkRows.map((row, index) => (
                  <BulkRowView
                    key={index}
                    row={row}
                    index={index}
                    categories={db.categories.map((item) => item.name)}
                    update={(next) => { setBulkRows((rows) => rows.map((item, i) => i === index ? next : item)); onDirty(); }}
                    onAttach={() => onFile()}
                    onRemove={() => { setBulkRows((rows) => rows.filter((_, i) => i !== index)); onDirty(); }}
                  />
                ))}
              </tbody>
            </table>
          </div>
          <button onClick={() => { setBulkRows((rows) => [...rows, emptyBulkRow()]); onDirty(); }} className="mx-6 my-5 flex items-center gap-2 text-[13px] text-[#2f78e9]"><span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#2f78e9] text-white"><Plus className="h-3 w-3" /></span> Add More Expenses</button>
          </div>
          </div>
          <div className="flex h-[60px] shrink-0 items-center justify-start gap-2 border-t border-[#e4e6f3] px-7">
            <button disabled={!bulkValid} title={!bulkValid ? 'Complete all required fields' : undefined} onClick={() => onSave(tab, payload)} className="h-9 rounded-[3px] bg-[#2f78e9] px-4 text-[12px] text-white disabled:cursor-not-allowed disabled:opacity-40">Save</button>
            <button onClick={onClose} className="h-9 rounded-[3px] border border-[#d7d9e8] px-4 text-[12px]">Cancel</button>
          </div>
        </div>
      )}
      {tab === 'cards' && (
        <div className="flex h-[calc(100vh-36px)] flex-col items-center justify-center">
          <div className="relative h-8 w-10" aria-hidden="true">
            <CreditCard className="absolute right-0 top-0 h-6 w-6 rotate-[12deg] text-[#1f285d]" />
            <CreditCard className="absolute bottom-0 left-0 h-6 w-6 -rotate-[4deg] fill-[#f5b52e] text-[#1f285d]" />
          </div>
          <p className="mt-3 text-[11px] text-[#172554]">Access corporate and personal cards</p>
          <div className="mt-2 flex items-center gap-1">
            <div ref={cardMenuRef} className="relative flex h-6 rounded-[3px] bg-[#2f78e9] text-white">
              <button onClick={() => onToast(`${cardProvider} connection flow opened.`)} className="px-2 text-[9px]"><Plus className="mr-1 inline h-2.5 w-2.5" />Connect Card</button>
              <button aria-label="Connect Card options" aria-expanded={cardMenuOpen} onClick={() => setCardMenuOpen((open) => !open)} className="border-l border-white/30 px-1.5"><ChevronDown className="h-3 w-3" /></button>
              {cardMenuOpen && <div className="absolute left-0 top-7 z-20 w-32 rounded-[3px] border border-[#e4e6f3] bg-white p-1 text-[#536183] shadow-[0_3px_8px_rgba(0,0,0,0.12)]">
                {['Corporate Card', 'Personal Card'].map((provider) => <button key={provider} onClick={() => { setCardProvider(provider); setCardMenuOpen(false); onDirty(); onToast(`${provider} connection flow opened.`); }} className="block w-full whitespace-nowrap rounded px-2 py-1.5 text-left text-[9px] hover:bg-[#f4f6fb]">Connect {provider}</button>)}
              </div>}
            </div>
            <button onClick={onFile} className="h-6 rounded-[3px] border border-[#d7d9e8] px-2 text-[9px] text-[#536183]">Import Statement</button>
          </div>
        </div>
      )}
    </div>
  );
}

function ExpenseTable({
  expenses, db, selected, onToggle, onToggleAll, onDuplicate, onWarning,
  warningId, onOpenExpense, onOpenReport, onOpenAdvancedSearch, sortBy, sortDirection,
}: {
  expenses: Expense[]; db: ReturnType<typeof useDb>; selected: string[];
  onToggle: (id: string) => void; onToggleAll: () => void;
  onDuplicate: (expense: Expense) => void; onWarning: (id: string) => void;
  warningId: string | null; onOpenExpense: (id: string) => void;
  onOpenReport: (id: string) => void; onOpenAdvancedSearch: () => void;
  sortBy: ExpenseSortField; sortDirection: SortDirection;
}) {
  const sortHeader = (field: ExpenseSortField | ExpenseSortField[], label: string) => (
    <span className="inline-flex items-center gap-1">
      {label}
      {(Array.isArray(field) ? field.includes(sortBy) : sortBy === field) && (sortDirection === 'asc'
        ? <ArrowUp className="h-3 w-3" aria-label="Sorted ascending" />
        : <ArrowDown className="h-3 w-3" aria-label="Sorted descending" />)}
    </span>
  );
  return (
    <div className="max-h-[calc(100vh-330px)] min-h-[280px] overflow-auto rounded-[4px] border border-[#e5e5e5]">
      <table className="w-full min-w-[1200px] border-collapse text-left text-[13px]">
        <thead className="sticky top-0 z-10 bg-white">
          <tr className="h-12 border-b border-[#e5e5e5] text-[12px] font-medium tracking-[0.08em] text-[#737373]">
            <th className="w-12 px-2"><input aria-label="Select all expenses" type="checkbox" checked={selected.length === expenses.length && expenses.length > 0} onChange={onToggleAll} /></th>
            <th className="min-w-[300px] px-3">{sortHeader(['Created Time', 'Date', 'Category'], 'EXPENSE DETAILS')}</th>
            <th className="min-w-[220px] px-3">{sortHeader('Merchant', 'MERCHANT')}</th>
            <th className="w-32 px-3 text-right">{sortHeader('Amount', 'AMOUNT')}</th>
            <th className="min-w-[320px] px-3">{sortHeader('Report Name', 'REPORT NAME')}</th>
            <th className="min-w-[140px] px-3">{sortHeader('Status', 'STATUS')}</th>
            <th className="w-20 px-2"></th>
            <th className="w-10 px-2 text-center">
              <button aria-label="Advanced expense search" title="Advanced search" onClick={onOpenAdvancedSearch} className="text-[#2f78e9]"><Search className="h-4 w-4" /></button>
            </th>
          </tr>
        </thead>
        <tbody>{expenses.map((expense) => {
          const report = db.reports.find((item) => item.id === expense.report_id);
          const category = db.categories.find((item) => item.id === expense.category_id)?.name ?? 'Uncategorized';
          const selectedRow = selected.includes(expense.id);
          const document = expense.documents[0];
          const approved = expense.status === 'approved' || expense.status === 'reimbursed';
          return (
            <tr
              key={expense.id}
              tabIndex={0}
              aria-label={`Open expense ${expense.expense_number}`}
              onClick={(event) => {
                if ((event.target as HTMLElement).closest('button, input, a, select')) return;
                onOpenExpense(expense.id);
              }}
              onKeyDown={(event) => {
                if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return;
                event.preventDefault();
                onOpenExpense(expense.id);
              }}
              className={`group h-20 cursor-pointer border-b border-[#ededed] last:border-b-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#3b82f6] ${selectedRow ? 'bg-[#f1f2ff]' : 'hover:bg-[#fafbff]'}`}
            >
              <td className="px-2 text-center"><input aria-label={`Select ${expense.expense_number}`} type="checkbox" checked={selectedRow} onChange={() => onToggle(expense.id)} /></td>
              <td className="px-3">
                <div className="flex items-center gap-3">
                  {document && isImageDocument(document)
                    ? <img src={document.url} alt="" className="h-12 w-12 shrink-0 rounded-[4px] border border-[#e5e5e5] object-cover" />
                    : <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[4px] border border-dashed border-[#d8d8d8] bg-[#fff8f8]"><FileText className="h-6 w-6 text-[#f04438]" /></div>}
                  <div className="min-w-0">
                    <div className="font-medium text-[#303030]">{displayDate(expense.expense_date)}</div>
                    <button onClick={() => onOpenExpense(expense.id)} className="block truncate text-left text-[#2f78e9] hover:underline">{category}</button>
                  </div>
                </div>
              </td>
              <td className="max-w-[260px] px-3 text-[#303030]">{expense.merchant_name}</td>
              <td className="whitespace-nowrap px-3 text-right font-medium tabular-nums text-[#171717]">PHP{formatAmount(expense.amount)}</td>
              <td className="px-3">
                {report
                  ? <button title={`Open report ${report.report_number}`} onClick={() => onOpenReport(report.id)} className="block max-w-full text-left">
                      <span className="block">{report.report_name} - {report.report_number} {displayDate(expense.expense_date)}</span>
                      <span className="mt-0.5 block text-[12px] text-[#737373]">{report.report_number}<ExternalLink className={`ml-1 inline h-3 w-3 text-[#2f78e9] ${selectedRow ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`} /></span>
                    </button>
                  : <span className="text-[#737373]">Unreported</span>}
              </td>
              <td className="px-3">
                <span className={`inline-block whitespace-nowrap rounded-[3px] px-2 py-1 text-[10px] font-medium tracking-[0.08em] ${approved ? 'bg-[#e6f7ee] text-[#07845b]' : 'bg-[#fff1d6] text-[#c47a00]'}`}>{approved ? 'APPROVED' : 'AWAITING APPROVAL'}</span>
              </td>
              <td className="px-2">
                <div className="relative flex items-center gap-2">
                  <button aria-label="Duplicate expense" title="Duplicate expense" onClick={() => onDuplicate(expense)}><Copy className={`h-4 w-4 ${expense.duplicate_of_expense_id ? 'text-[#f0a01f]' : 'text-[#c3cbe0]'}`} /></button>
                  <button aria-label="Policy warning" title="Policy warning" onClick={() => onWarning(expense.id)}><TriangleAlert className={`h-4 w-4 ${expense.policy_status !== 'ok' ? 'text-[#c3cbe0]' : 'text-[#d9deeb]'}`} /></button>
                  {warningId === expense.id && <div className="absolute right-0 top-6 z-20 w-52 rounded border bg-white p-2 text-[11px] shadow">{expense.violations[0]?.message ?? 'No policy issue.'}</div>}
                </div>
              </td>
              <td />
            </tr>
          );
        })}</tbody>
      </table>
    </div>
  );
}

function SortMenuItem({
  field, active, direction, onClick,
}: {
  field: ExpenseSortField;
  active: boolean;
  direction: SortDirection;
  onClick: () => void;
}) {
  const DirectionIcon = direction === 'asc' ? ArrowUp : ArrowDown;
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex h-9 w-full items-center justify-between rounded-[4px] px-3 text-left text-[14px] text-[#374151] ${active ? 'bg-[#f3f4f6] text-[#1f2937]' : 'hover:bg-[#f3f4f6]'}`}
    >
      {field}
      {active && <DirectionIcon className="h-3.5 w-3.5 text-[#374151]" aria-label={direction === 'asc' ? 'Ascending' : 'Descending'} />}
    </button>
  );
}

function SortDropdown({
  open, onToggle, field, direction, onSort, onRefresh, onImport, onExport,
}: {
  open: boolean;
  onToggle: () => void;
  field: ExpenseSortField;
  direction: SortDirection;
  onSort: (field: ExpenseSortField) => void;
  onRefresh: () => void;
  onImport: () => void;
  onExport: () => void;
}) {
  const fields: ExpenseSortField[] = ['Created Time', 'Date', 'Category', 'Merchant', 'Amount', 'Report Name', 'Status'];
  return (
    <div className="relative" data-expense-menu>
      <button aria-label="More" title="More" onClick={onToggle} className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-[#d8dce7] bg-white hover:bg-[#f9fafb]">
        <MoreHorizontal className="h-4 w-4" />
      </button>
      {open && (
        <div className="absolute right-0 top-10 z-30 w-[200px] rounded-[6px] border border-[#e5e7eb] bg-white p-1.5 shadow-[0_4px_14px_rgba(15,23,42,0.12)]">
          <p className="px-2 py-1 text-[12px] font-medium tracking-[0.08em] text-[#718096]">SORT BY</p>
          {fields.map((item) => (
            <SortMenuItem key={item} field={item} active={item === field} direction={direction} onClick={() => onSort(item)} />
          ))}
          <div className="my-1 border-t border-[#edf0f5]" />
          <button onClick={onRefresh} className="flex h-9 w-full items-center gap-2 rounded-[4px] px-2.5 text-left text-[14px] text-[#374151] hover:bg-[#f3f4f6]"><RefreshCw className="h-4 w-4 text-[#a3adc2]" />Refresh List</button>
          <div className="my-1 border-t border-[#edf0f5]" />
          <button onClick={onImport} className="flex h-9 w-full items-center gap-2 rounded-[4px] px-2.5 text-left text-[14px] text-[#374151] hover:bg-[#f3f4f6]"><ArrowDownToLine className="h-4 w-4 text-[#a3adc2]" />Import Expenses</button>
          <button onClick={onExport} className="flex h-9 w-full items-center gap-2 rounded-[4px] px-2.5 text-left text-[14px] text-[#374151] hover:bg-[#f3f4f6]"><ArrowUpFromLine className="h-4 w-4 text-[#a3adc2]" />Export Expenses</button>
        </div>
      )}
    </div>
  );
}

function SearchSelectField({
  label, value, options, onChange,
}: {
  label: string; value: string; options: string[]; onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const rootRef = useRef<HTMLDivElement>(null);
  const filteredOptions = options.filter((option) => option.toLowerCase().includes(search.toLowerCase()));
  useEffect(() => {
    if (!open) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [open]);
  return (
    <div ref={rootRef} className="relative min-w-0">
      <label className="mb-1 block text-[12px] font-medium text-[#515b69]">{label}</label>
      <button type="button" aria-expanded={open} onClick={() => { setOpen(!open); setSearch(''); }}
        className="flex h-9 w-full items-center justify-between rounded border border-[#d8dce2] bg-white px-3 text-left text-[12px] text-[#303846] hover:border-[#9aa4b2]">
        <span className={value ? 'truncate' : 'text-[#9aa1ab]'}>{value || 'Select'}</span>
        <ChevronDown className={`ml-2 h-3.5 w-3.5 shrink-0 text-[#77808b] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="absolute left-0 top-full z-[90] mt-1 w-full min-w-[220px] rounded border border-[#d8dce2] bg-white p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.16)]">
        <div className="relative mb-1.5">
          <Search className="absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#89919c]" />
          <input autoFocus value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search"
            className="h-8 w-full rounded border border-[#e1e4e9] pl-8 pr-2 text-[12px] outline-none focus:border-[#2f78e9]" />
        </div>
        <div className="max-h-48 overflow-y-auto">
          <button type="button" onClick={() => { onChange(''); setOpen(false); }}
            className="block w-full rounded px-2.5 py-2 text-left text-[12px] text-[#737b86] hover:bg-[#f3f6fa]">Select</button>
          {filteredOptions.map((option) => <button key={option} type="button" onClick={() => { onChange(option); setOpen(false); }}
            className={`flex w-full items-center justify-between rounded px-2.5 py-2 text-left text-[12px] hover:bg-[#f3f6fa] ${value === option ? 'bg-[#edf4ff] text-[#286bd1]' : 'text-[#303846]'}`}>
            <span className="truncate">{option}</span>{value === option && <Check className="ml-2 h-3.5 w-3.5 shrink-0" />}
          </button>)}
          {!filteredOptions.length && <p className="px-2.5 py-3 text-[12px] text-[#8a929d]">No options found</p>}
        </div>
      </div>}
    </div>
  );
}

function SearchDateRangeField({
  label, value, onChange,
}: {
  label: string; value: string; onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(value);
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1));
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);
  const [startValue, endValue] = (open ? pending : value).split('|');
  const presets = ['Today', 'Yesterday', 'This Week', 'This Month', 'This Quarter', 'This Year', 'Previous Week', 'Previous Month', 'Previous Quarter', 'Previous Year'];
  const dateToString = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const displayRange = (range: string) => {
    const [start, end] = range.split('|');
    if (!start && !end) return 'Select';
    const format = (date: string) => parseDate(date)?.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) ?? date;
    return start && end ? `${format(start)} - ${format(end)}` : format(start || end);
  };
  const choosePreset = (preset: string) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const start = new Date(today);
    const end = new Date(today);
    if (preset === 'Yesterday') start.setDate(start.getDate() - 1);
    else if (preset.startsWith('This ')) {
      if (preset === 'This Week') start.setDate(start.getDate() - start.getDay());
      if (preset === 'This Month') start.setDate(1);
      if (preset === 'This Quarter') start.setMonth(Math.floor(start.getMonth() / 3) * 3, 1);
      if (preset === 'This Year') start.setMonth(0, 1);
    } else if (preset.startsWith('Previous ')) {
      if (preset === 'Previous Week') {
        start.setDate(start.getDate() - start.getDay() - 7);
        end.setDate(end.getDate() - end.getDay() - 1);
      } else if (preset === 'Previous Month') {
        start.setDate(1); start.setMonth(start.getMonth() - 1);
        end.setDate(0);
      } else if (preset === 'Previous Quarter') {
        const quarterStart = Math.floor(start.getMonth() / 3) * 3;
        start.setMonth(quarterStart - 3, 1);
        end.setMonth(quarterStart, 0);
      } else {
        start.setMonth(0, 1); start.setFullYear(start.getFullYear() - 1);
        end.setMonth(0, 0);
      }
    }
    setPending(`${dateToString(start)}|${dateToString(end)}`);
  };
  const chooseDay = (date: string) => {
    if (!startValue || endValue) setPending(`${date}|`);
    else if (date < startValue) setPending(`${date}|${startValue}`);
    else setPending(`${startValue}|${date}`);
  };
  useEffect(() => {
    if (!open) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      const target = event.target as Node;
      if (!rootRef.current?.contains(target) && !popoverRef.current?.contains(target)) setOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeOnOutsideClick);
  }, [open]);
  const renderCalendar = (offset: number) => {
    const shown = new Date(month.getFullYear(), month.getMonth() + offset, 1);
    const year = shown.getFullYear();
    const monthIndex = shown.getMonth();
    const firstDay = new Date(year, monthIndex, 1).getDay();
    const dayCount = new Date(year, monthIndex + 1, 0).getDate();
    return <div className="w-full min-w-0 md:w-[220px]">
      <div className="mb-2 text-center text-[12px] font-semibold text-[#354052]">{shown.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</div>
      <div className="grid grid-cols-7 text-center text-[10px] text-[#8b929c]">{['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((day) => <span key={day} className="py-1">{day}</span>)}</div>
      <div className="grid grid-cols-7 text-center">
        {Array.from({ length: 42 }, (_, index) => {
          const day = index - firstDay + 1;
          if (day < 1 || day > dayCount) return <span key={index} className="h-7" />;
          const date = dateToString(new Date(year, monthIndex, day));
          const selectedDay = date === startValue || date === endValue;
          const inRange = startValue && endValue && date > startValue && date < endValue;
          return <button key={index} type="button" onClick={() => chooseDay(date)}
            className={`h-7 rounded text-[11px] ${selectedDay ? 'bg-[#2f78e9] text-white' : inRange ? 'bg-[#edf4ff] text-[#286bd1]' : 'text-[#303846] hover:bg-[#f0f3f7]'}`}>{day}</button>;
        })}
      </div>
    </div>;
  };
  const toggleDatePicker = () => {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = triggerRef.current?.getBoundingClientRect();
    const popupWidth = Math.min(700, window.innerWidth - 24);
    const popupHeight = Math.min(470, window.innerHeight - 24);
    const left = Math.max(12, Math.min(rect?.left ?? 12, window.innerWidth - popupWidth - 12));
    const below = (rect?.bottom ?? 0) + 8;
    const top = Math.max(12, Math.min(below + popupHeight <= window.innerHeight - 12 ? below : (rect?.top ?? 12) - popupHeight - 8, window.innerHeight - popupHeight - 12));
    setPosition({ left, top });
    setPending(value);
    setOpen(true);
  };
  return (
    <div ref={rootRef} className="relative min-w-0">
      <label className="mb-1 block text-[12px] font-medium text-[#515b69]">{label}</label>
      <button ref={triggerRef} type="button" aria-expanded={open} onClick={toggleDatePicker}
        className="flex h-9 w-full items-center justify-between rounded border border-[#d8dce2] bg-white px-3 text-left text-[12px] hover:border-[#9aa4b2]">
        <span className={value ? 'truncate text-[#303846]' : 'text-[#9aa1ab]'}>{displayRange(value)}</span>
        <CalendarDays className="ml-2 h-4 w-4 shrink-0 text-[#77808b]" />
      </button>
      {open && position && createPortal(
        <div ref={popoverRef} className="fixed z-[100] max-h-[calc(100vh-24px)] overflow-y-auto overflow-x-hidden rounded border border-[#d8dce2] bg-white shadow-[0_8px_24px_rgba(0,0,0,0.16)]"
          style={{ left: position.left, top: position.top, width: 'min(700px, calc(100vw - 24px))' }}>
          <div className="flex min-w-0 flex-col md:flex-row">
            <div className="grid shrink-0 grid-cols-2 gap-x-2 border-b border-[#e5e8ed] p-2 md:block md:w-36 md:border-b-0 md:border-r">
              {presets.map((preset) => <button key={preset} type="button" onClick={() => choosePreset(preset)}
                className="w-full rounded px-2 py-1.5 text-left text-[11px] text-[#48515e] hover:bg-[#f2f5f9]">{preset}</button>)}
            </div>
            <div className="min-w-0 flex-1 p-3">
              <div className="mb-2 flex items-center justify-between gap-1">
                <button type="button" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="shrink-0 rounded p-1 hover:bg-[#f2f5f9]"><ChevronLeft className="h-4 w-4" /></button>
                <div className="grid min-w-0 flex-1 grid-cols-2 gap-2 md:flex md:gap-4">{renderCalendar(0)}{renderCalendar(1)}</div>
                <button type="button" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="shrink-0 rounded p-1 hover:bg-[#f2f5f9]"><ChevronRight className="h-4 w-4" /></button>
              </div>
              <div className="flex items-center justify-end gap-2 border-t border-[#edf0f3] pt-2">
                <button type="button" onClick={() => setOpen(false)} className="h-8 rounded border px-3 text-[11px] text-[#515b69]">Cancel</button>
                <button type="button" onClick={() => { onChange(pending); setOpen(false); }} className="h-8 rounded bg-[#2f78e9] px-3 text-[11px] text-white">Apply</button>
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

function AdvancedSearchModal({
  open, db, initialValues, onClose, onSearch,
}: {
  open: boolean; db: ReturnType<typeof useDb>; initialValues: AdvancedSearchValues;
  onClose: () => void; onSearch: (values: AdvancedSearchValues) => void;
}) {
  const [scope, setScope] = useState<SearchScope>('Expenses');
  const [scopeMenuOpen, setScopeMenuOpen] = useState(false);
  const [moreFieldsOpen, setMoreFieldsOpen] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const scopeRef = useRef<HTMLDivElement>(null);
  const scopes: SearchScope[] = ['Expenses', 'Trips', 'Reports', 'Advances', 'Purchase Requests'];
  useEffect(() => {
    if (open) {
      setScope(initialValues.scope);
      setFields(initialValues.fields);
      setScopeMenuOpen(false);
      setMoreFieldsOpen(false);
    }
  }, [open, initialValues]);
  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [open, onClose]);
  useEffect(() => {
    if (!scopeMenuOpen) return;
    const closeScopeOnOutsideClick = (event: PointerEvent) => {
      if (!scopeRef.current?.contains(event.target as Node)) setScopeMenuOpen(false);
    };
    document.addEventListener('pointerdown', closeScopeOnOutsideClick);
    return () => document.removeEventListener('pointerdown', closeScopeOnOutsideClick);
  }, [scopeMenuOpen]);
  if (!open) return null;
  const setField = (key: string, value: string) => setFields((current) => ({ ...current, [key]: value }));
  const select = (label: string, key: string, options: string[]) => <SearchSelectField key={key} label={label} value={fields[key] ?? ''} options={options} onChange={(value) => setField(key, value)} />;
  const dateRange = (label: string, key: string) => <SearchDateRangeField key={key} label={label} value={fields[key] ?? ''} onChange={(value) => setField(key, value)} />;
  const text = (label: string, key: string, placeholder = '') => <label key={key} className="block min-w-0"><span className="mb-1 block text-[12px] font-medium text-[#515b69]">{label}</span><input value={fields[key] ?? ''} onChange={(event) => setField(key, event.target.value)} placeholder={placeholder} className="h-9 w-full rounded border border-[#d8dce2] px-3 text-[12px] outline-none focus:border-[#2f78e9]" /></label>;
  const amountRange = (label: string, key: string) => <div key={key}><label className="mb-1 block text-[12px] font-medium text-[#515b69]">{label}</label><div className="flex items-center gap-2"><input type="number" min="0" step="0.01" value={fields[`${key}Min`] ?? ''} onChange={(event) => setField(`${key}Min`, event.target.value)} placeholder="Min" className="h-9 min-w-0 flex-1 rounded border border-[#d8dce2] px-3 text-[12px] outline-none focus:border-[#2f78e9]" /><span className="text-[11px] text-[#8b929c]">to</span><input type="number" min="0" step="0.01" value={fields[`${key}Max`] ?? ''} onChange={(event) => setField(`${key}Max`, event.target.value)} placeholder="Max" className="h-9 min-w-0 flex-1 rounded border border-[#d8dce2] px-3 text-[12px] outline-none focus:border-[#2f78e9]" /></div></div>;
  const currencies = Array.from(new Set([...db.currencies.map((item) => item.code), 'PHP'])).sort();
  const categories = db.categories.map((item) => item.name);
  const merchants = db.merchants.map((item) => item.name);
  const customers = db.customers.map((item) => item.name);
  const projects = db.projects.map((item) => item.name);
  const branches = db.branches.map((item) => item.name);
  const reports = db.reports.map((item) => item.report_name);
  const trips = db.trips.map((item) => item.trip_name);
  const paymentAccounts = db.paymentAccounts.map((item) => item.name);
  const tagOptions = db.tags.flatMap((tag) => tag.options.map((option) => option.name));
  const updateScope = (next: SearchScope) => {
    setScope(next);
    setScopeMenuOpen(false);
    setMoreFieldsOpen(false);
    setFields({});
  };
  const content = scope === 'Expenses' ? <>
    {select('Category', 'category', categories)}
    {dateRange('Date Range', 'dateRange')}
    {select('Filter By', 'filterBy', ['Unreported Expenses', 'Unsubmitted Expenses', 'Awaiting Approval', 'Approved Expenses', 'Rejected Expenses', 'Reimbursed Expenses', 'With Receipts', 'Without Receipts'])}
    {select('Currency', 'currency', currencies)}
    {amountRange('Total Range', 'totalRange')}
    {select('Violation Type', 'violationType', ['Policy Violations', 'Blocking Violations', 'Warning Violations', 'No Violations'])}
    {select('Merchant', 'merchant', merchants)}
    {text('Description', 'description')}
    {select('Customer', 'customer', customers)}
    {select('Project', 'project', projects)}
    {text('Expense Location', 'expenseLocation')}
    {select('Location', 'location', branches)}
    {select('Report Name', 'reportName', reports)}
    {select('Associated to Trip', 'tripName', trips)}
    {select('Paid Through', 'paidThrough', paymentAccounts)}
  </> : scope === 'Trips' ? <>
    {text('Trip#', 'tripNumber')}
    {text('Trip Name', 'tripName')}
    {select('Travel Type', 'travelType', ['All', 'Domestic', 'International'])}
    {dateRange('Start Date Range', 'startDateRange')}
    {dateRange('End Date Range', 'endDateRange')}
    {select('Destination City', 'destinationCity', Array.from(new Set(db.trips.map((item) => item.destination_city))))}
    {select('Filter By', 'filterBy', ['All', 'Draft', 'Submitted', 'Approved', 'Rejected', 'Closed', 'Cancelled'])}
    {text('Business Purpose', 'businessPurpose')}
    {select('Customer', 'customer', customers)}
  </> : scope === 'Reports' ? <>
    {text('Report#', 'reportNumber')}
    {text('Report Name', 'reportName')}
    {dateRange('Start Date Range', 'startDateRange')}
    {dateRange('End Date Range', 'endDateRange')}
    {amountRange('Total Range', 'totalRange')}
    {select('Filter By', 'filterBy', ['All', 'Draft', 'Submitted', 'Awaiting Approval', 'Approved', 'Rejected', 'Reimbursed'])}
    {text('Business Purpose', 'businessPurpose')}
    {select('Project', 'project', projects)}
    {select('Policy', 'policy', ['All Policies', 'Compliant', 'Policy Violations'])}
    <label className="flex items-center gap-2 self-end pb-2 text-[12px] text-[#515b69]"><input type="checkbox" checked={fields.sharedReports === 'true'} onChange={(event) => setField('sharedReports', event.target.checked ? 'true' : '')} /> Search among shared reports</label>
  </> : scope === 'Advances' ? <>
    {dateRange('Date Range', 'dateRange')}
    {amountRange('Amount Range', 'amountRange')}
    {select('Filter By', 'filterBy', ['All', 'Draft', 'Submitted', 'Awaiting Approval', 'Approved', 'Rejected', 'Paid', 'Settled'])}
    {text('Reference#', 'reference')}
    {text('Notes', 'notes')}
    {select('Report Name', 'reportName', reports)}
    {select('Associated to Trip', 'tripName', trips)}
  </> : <>
    {text('Request#', 'requestNumber')}
    {select('Filter By', 'filterBy', ['All', 'Draft', 'Submitted', 'Awaiting Approval', 'Approved', 'Rejected', 'Ordered', 'Received', 'Closed', 'Cancelled'])}
    {text('Reason', 'reason')}
    {text('Notes', 'notes')}
    {text('Reference#', 'reference')}
    {dateRange('Expected Date', 'expectedDate')}
    {select('Location', 'location', branches)}
    {select('Vendor', 'vendor', merchants)}
  </>;
  const moreFieldsContent = scope === 'Expenses' ? <>
    <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#697381]">Tag Search</p>
    <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
      {select('Accounting Tags', 'accountingTag', tagOptions)}
      {select('Company Tags', 'companyTag', tagOptions)}
      {select('Segment', 'segment', tagOptions)}
      {select('Supplier classification', 'supplierClassification', tagOptions)}
    </div>
  </> : scope === 'Reports' ? <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
    {text('Check number', 'checkNumber')}
    {text('APV number', 'apvNumber')}
  </div> : scope === 'Advances' ? <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
    {text('RCA No.', 'rcaNumber')}
  </div> : scope === 'Purchase Requests' ? <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
    {select('Mode of payment', 'paymentMode', paymentAccounts)}
  </div> : null;
  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#17212f]/35 p-4" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-label="Advanced search" className="flex max-h-[92vh] w-full max-w-[1050px] flex-col overflow-hidden rounded-md border border-[#dfe3e9] bg-white shadow-[0_20px_70px_rgba(0,0,0,0.22)]">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#e6e9ed] px-6">
          <h2 className="text-[16px] font-semibold text-[#293241]">Search</h2>
          <div className="flex items-center gap-3">
            <div ref={scopeRef} className="relative">
              <button type="button" aria-expanded={scopeMenuOpen} onClick={() => setScopeMenuOpen(!scopeMenuOpen)} className="flex h-8 min-w-[170px] items-center justify-between rounded border border-[#d9dee5] px-3 text-[12px] text-[#354052]">
                <span>{scope}</span><ChevronDown className="h-3.5 w-3.5 text-[#77808b]" />
              </button>
              {scopeMenuOpen && <div className="absolute right-0 top-full z-[100] mt-1 w-48 rounded border border-[#d9dee5] bg-white p-1 shadow-lg">
                {scopes.map((item) => <button key={item} type="button" onClick={() => updateScope(item)} className={`block w-full rounded px-3 py-2 text-left text-[12px] hover:bg-[#f2f5f9] ${scope === item ? 'bg-[#edf4ff] text-[#286bd1]' : 'text-[#354052]'}`}>{item}</button>)}
              </div>}
            </div>
            <button type="button" aria-label="Close search" onClick={onClose} className="rounded p-1 text-[#737b86] hover:bg-[#f2f5f9]"><X className="h-5 w-5" /></button>
          </div>
        </header>
        <main className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">{content}</div>
          {moreFieldsContent && <div className="mt-5 border-t border-[#edf0f3] pt-4">
            <button type="button" aria-expanded={moreFieldsOpen} onClick={() => setMoreFieldsOpen(!moreFieldsOpen)} className="flex items-center gap-2 text-[12px] font-medium text-[#2f78e9]">
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${moreFieldsOpen ? 'rotate-180' : ''}`} />More fields
            </button>
            {moreFieldsOpen && <div className="mt-4">{moreFieldsContent}</div>}
          </div>}
        </main>
        <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-[#e6e9ed] px-6 py-3">
          <button type="button" onClick={onClose} className="h-9 rounded border border-[#d4d9e0] px-4 text-[12px] text-[#515b69] hover:bg-[#f7f8fa]">Cancel</button>
          <button type="button" onClick={() => onSearch({ scope, fields })} className="h-9 rounded bg-[#2f78e9] px-5 text-[12px] font-medium text-white hover:bg-[#246bd7]">Search</button>
        </footer>
      </section>
    </div>,
    document.body,
  );
}

function ReceiptUploadTile({ onFile }: { onFile: (file: File) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  return (
    <div
      onClick={() => inputRef.current?.click()}
      onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        const file = event.dataTransfer.files[0];
        if (file) onFile(file);
      }}
      className={`flex min-h-[378px] cursor-pointer flex-col items-center justify-center rounded-[4px] border-2 border-dashed text-center transition-colors ${dragging ? 'border-[#3b82f6] bg-[#f1f6ff]' : 'border-[#e5e9f7] bg-white hover:bg-[#fbfcff]'}`}
    >
      <input ref={inputRef} type="file" className="hidden" onChange={(event) => {
        const file = event.target.files?.[0];
        if (file) onFile(file);
        event.target.value = '';
      }} />
      <div className="flex h-[72px] w-[72px] items-center justify-center rounded-full bg-white text-[#3b82f6] shadow-[0_1px_6px_rgba(30,64,175,0.12)]">
        <Upload className="h-6 w-6" />
      </div>
      <p className="mt-3 text-[14px] leading-5 text-[#526581]">Drag &amp; drop receipts</p>
      <p className="text-[14px] leading-5 text-[#526581]">or <span className="text-[#3b82f6]">click here</span> to upload</p>
    </div>
  );
}

function ReceiptView({
  expenses, db, selected, onToggle, onOpenExpense, onOpenReport, onFile,
}: {
  expenses: Expense[];
  db: ReturnType<typeof useDb>;
  selected: string[];
  onToggle: (id: string) => void;
  onOpenExpense: (id: string) => void;
  onOpenReport: (id: string) => void;
  onFile: (file: File) => void;
}) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);
  const [showTotalCount, setShowTotalCount] = useState(false);
  useEffect(() => {
    setPage(1);
  }, [expenses]);
  useEffect(() => {
    if (!previewUrl) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPreviewUrl(null);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [previewUrl]);

  const pageCount = Math.max(1, Math.ceil(expenses.length / pageSize));
  const visibleExpenses = expenses.slice((page - 1) * pageSize, page * pageSize);
  const rangeStart = expenses.length ? (page - 1) * pageSize + 1 : 0;
  const rangeEnd = Math.min(page * pageSize, expenses.length);

  return (
    <>
      <div className="grid grid-cols-1 gap-6 px-6 pb-8 pt-8 sm:grid-cols-2 lg:grid-cols-4">
        {page === 1 && <ReceiptUploadTile onFile={onFile} />}
        {visibleExpenses.map((expense) => {
          const document = expense.documents[0];
          const report = db.reports.find((item) => item.id === expense.report_id);
          const category = db.categories.find((item) => item.id === expense.category_id)?.name ?? 'Uncategorized';
          const isSelected = selected.includes(expense.id);
          const isImage = document?.media_type.startsWith('image/');
          const amount = `${expense.currency === 'INR' ? 'Rs.' : expense.currency}${formatAmount(expense.amount)}`;
          return (
            <article
              key={expense.id}
              className={`group flex min-h-[378px] flex-col overflow-hidden rounded-[4px] border border-[#e5e9f7] bg-white transition-shadow hover:shadow-sm ${isSelected ? 'ring-1 ring-[#3b82f6]' : ''}`}
            >
              <div className="relative h-[252px] shrink-0 bg-[#fafbff]">
                <button
                  type="button"
                  aria-label={`View ${expense.merchant_name} expense`}
                  onClick={() => onOpenExpense(expense.id)}
                  className="absolute inset-0 flex h-full w-full items-center justify-center overflow-hidden"
                >
                  {document && isImage ? (
                    <img src={document.url} alt={`Receipt for ${expense.merchant_name}`} className="h-full w-full object-contain" />
                  ) : (
                    <span className="flex h-12 w-12 items-center justify-center rounded-[5px] bg-[#ff5158] text-white">
                      <FileText className="h-6 w-6" strokeWidth={1.7} />
                    </span>
                  )}
                </button>
                <label onClick={(event) => event.stopPropagation()} className={`absolute left-3 top-3 z-10 flex h-5 w-5 cursor-pointer items-center justify-center rounded-[2px] bg-white/80 ${isSelected ? 'opacity-100' : 'opacity-0 transition-opacity group-hover:opacity-100'}`}>
                  <input aria-label={`Select ${expense.expense_number}`} type="checkbox" checked={isSelected} onChange={() => onToggle(expense.id)} className="h-4 w-4 accent-[#3b82f6]" />
                </label>
                {document && isImage && (
                  <button
                    type="button"
                    aria-label={`Expand receipt for ${expense.merchant_name}`}
                    title="Expand receipt"
                    onClick={() => setPreviewUrl(document.url)}
                    className="absolute right-3 top-3 z-10 flex h-5 w-5 items-center justify-center rounded-[2px] bg-[#4b5563]/40 text-white opacity-0 transition-opacity group-hover:opacity-100"
                  >
                    <Expand className="h-3.5 w-3.5" />
                  </button>
                )}
                {expense.duplicate_of_expense_id && (
                  <div className="absolute inset-x-0 bottom-0 flex items-center gap-2 bg-[#fff1e8]/95 px-3 py-1.5 text-[12px] italic text-[#b65b32]">
                    <Copy className="h-3.5 w-3.5 shrink-0" />
                    <span>Possible Duplicates.</span>
                    <button onClick={() => onOpenExpense(expense.id)} className="font-medium not-italic text-[#3b82f6] hover:underline">View</button>
                  </div>
                )}
              </div>
              <div className="flex min-h-[126px] flex-1 flex-col px-3 pt-3">
                <div className="flex items-start justify-between gap-1">
                  <span className="whitespace-nowrap text-[14px] leading-5 text-[#60708e]">{displayDate(expense.expense_date)}</span>
                  <span className={`max-w-[78px] truncate rounded-[2px] px-1.5 py-1 text-[9px] font-semibold tracking-[0.08em] ${statusClass(expense.status)}`} title={statusLabel(expense.status)}>{statusLabel(expense.status)}</span>
                </div>
                <button onClick={() => onOpenExpense(expense.id)} className="mt-0.5 truncate text-left text-[14px] leading-5 text-[#2878e8] hover:underline">{category}</button>
                <button onClick={() => onOpenExpense(expense.id)} className="mt-1 truncate text-left text-[18px] leading-6 text-[#4b5563]">{amount}</button>
                <div className={`mt-auto flex h-9 items-center border-t border-[#e8ebf3] text-[#9aa0ad] transition-colors ${isSelected ? 'bg-[#3b82f6] text-white' : 'group-hover:bg-[#3b82f6] group-hover:text-white'}`}>
                  <button
                    onClick={() => report && onOpenReport(report.id)}
                    disabled={!report}
                    title={report?.report_name ?? 'No report assigned'}
                    className="min-w-0 flex-1 truncate px-0 text-left text-[13px] disabled:cursor-default"
                  >
                    {report?.report_name ?? 'Unreported'}
                  </button>
                  <span className="mx-2 h-5 w-px bg-current opacity-20" />
                  <svg aria-label="Locked report" role="img" viewBox="0 0 16 16" className={`mr-1 h-4 w-4 shrink-0 ${isSelected ? 'text-white' : 'text-[#252a34] group-hover:text-white'}`}>
                    <path d="M5 7V5.25a3 3 0 0 1 6 0V7" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.7" />
                    <rect x="3" y="6.5" width="10" height="8.5" rx="1.5" fill="currentColor" />
                    <circle cx="8" cy="10" r="1" className={isSelected ? 'fill-[#3b82f6]' : 'fill-white group-hover:fill-[#3b82f6]'} />
                    <path d="M8 10.8v1.5" className={isSelected ? 'stroke-[#3b82f6]' : 'stroke-white group-hover:stroke-[#3b82f6]'} strokeLinecap="round" strokeWidth="1.2" />
                  </svg>
                </div>
              </div>
            </article>
          );
        })}
      </div>
      <footer className="mx-6 mb-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e9f7] px-0 pt-4 text-[13px] text-[#526581]">
        <div>Total Count: <button onClick={() => setShowTotalCount((shown) => !shown)} className="text-[#3b82f6] hover:underline">{showTotalCount ? expenses.length : 'View'}</button></div>
        <div className="flex items-center">
          <label className="flex h-9 items-center gap-2 rounded-l-[5px] border border-[#d9dced] bg-[#fafaff] px-3">
            <Settings className="h-4 w-4 text-[#8995ad]" />
            <select aria-label="Expenses per page" value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPage(1); }} className="bg-transparent text-[13px] text-[#526581] outline-none">
              <option value={20}>20 per page</option>
              <option value={50}>50 per page</option>
              <option value={100}>100 per page</option>
            </select>
          </label>
          <div className="flex h-9 items-center gap-3 rounded-r-[5px] border border-l-0 border-[#d9dced] bg-white px-3">
            <button aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((current) => Math.max(1, current - 1))} className="text-[#77a7f4] disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
            <span className="whitespace-nowrap text-[13px] text-[#374151]">{rangeStart} - {rangeEnd}</span>
            <button aria-label="Next page" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))} className="text-[#77a7f4] disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
          </div>
        </div>
      </footer>
      {previewUrl && (
        <div onClick={() => setPreviewUrl(null)} className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-6">
          <button onClick={() => setPreviewUrl(null)} aria-label="Close receipt preview" className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#374151]"><X className="h-5 w-5" /></button>
          <img onClick={(event) => event.stopPropagation()} src={previewUrl} alt="Expanded expense receipt" className="max-h-full max-w-full rounded-[4px] bg-white object-contain shadow-xl" />
        </div>
      )}
    </>
  );
}

function CalendarView({
  expenses, month, setMonth, onAddExpense, phpRateToBase,
}: {
  expenses: Expense[]; month: Date; setMonth: (date: Date) => void;
  onAddExpense: (date: string) => void;
  phpRateToBase: number;
}) {
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const offset = new Date(year, monthIndex, 1).getDay();
  const days = new Date(year, monthIndex + 1, 0).getDate();
  const weekCount = Math.ceil((offset + days) / 7);
  const [pickerYear, setPickerYear] = useState(year);
  const today = new Date();
  const todayString = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const expensesByDate = useMemo(() => {
    const groups = new Map<string, Expense[]>();
    expenses.forEach((expense) => {
      const date = expense.expense_date.slice(0, 10);
      groups.set(date, [...(groups.get(date) ?? []), expense]);
    });
    return groups;
  }, [expenses]);
  const phpConversionAvailable = Number.isFinite(phpRateToBase) && phpRateToBase > 0;
  let monthBaseTotal = 0;
  expenses.forEach((expense) => {
    if (expense.expense_date.slice(0, 7) === `${year}-${String(monthIndex + 1).padStart(2, '0')}`) {
      monthBaseTotal += Number(expense.base_amount);
    }
  });
  const monthPhpTotal = phpConversionAvailable ? monthBaseTotal / phpRateToBase : null;
  const monthNames = Array.from({ length: 12 }, (_, index) => new Date(2000, index, 1).toLocaleDateString('en-US', { month: 'short' }));

  useEffect(() => {
    if (!monthPickerOpen) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!pickerRef.current?.contains(event.target as Node)) setMonthPickerOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMonthPickerOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsideClick);
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsideClick);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, [monthPickerOpen]);

  return (
    <div className="animate-fade-rise px-3 pb-5">
      <div className="mb-2 flex items-center justify-between gap-4">
        <div ref={pickerRef} className="relative">
          <button type="button" aria-expanded={monthPickerOpen} onClick={() => { setPickerYear(year); setMonthPickerOpen((open) => !open); }}
            className="flex h-8 items-center gap-1.5 rounded-[3px] bg-[#e8f0ff] px-4 text-[12px] font-medium text-[#3779ec] hover:bg-[#dce9ff]">
            {month.toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}<ChevronDown className="h-3 w-3" />
          </button>
          {monthPickerOpen && <div className="absolute left-0 top-9 z-30 w-[232px] rounded-[5px] border border-[#e5e7eb] bg-white p-3 shadow-[0_5px_18px_rgba(15,23,42,0.14)]">
            <div className="mb-2 flex h-8 items-center justify-between px-1 text-[13px] font-semibold text-[#303846]">
              <button type="button" aria-label="Previous year" onClick={() => setPickerYear((current) => current - 1)} className="px-1 text-[#6b7280] hover:text-[#2f78e9]">‹</button>
              <span>{pickerYear}</span>
              <button type="button" aria-label="Next year" onClick={() => setPickerYear((current) => current + 1)} className="px-1 text-[#6b7280] hover:text-[#2f78e9]">›</button>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {monthNames.map((name, index) => <button key={name} type="button" onClick={() => { setMonth(new Date(pickerYear, index, 1)); setMonthPickerOpen(false); }}
                className={`h-11 rounded-[3px] text-[12px] text-[#374151] hover:bg-[#f3f4f6] ${pickerYear === year && index === monthIndex ? 'bg-[#f0f0f0]' : ''}`}>{name}</button>)}
            </div>
          </div>}
        </div>
        <p className="whitespace-nowrap text-[12px] text-[#6b7280]">Total Expense Amount: <span className="font-medium text-[#303846]">{monthPhpTotal === null ? 'PHP conversion rate unavailable' : `PHP${formatAmount(monthPhpTotal)}`}</span></p>
      </div>
      <div className="min-w-[700px]">
        <div className="grid grid-cols-7 border-y border-[#e7eaf4] text-center text-[12px] text-[#303846]">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <div key={day} className="flex h-9 items-center justify-center">{day}</div>)}
        </div>
        {Array.from({ length: weekCount }, (_, week) => (
          <div key={week} className="grid grid-cols-7">
            {Array.from({ length: 7 }, (_, weekday) => {
              const day = week * 7 + weekday - offset + 1;
              if (day < 1 || day > days) return <div key={weekday} aria-hidden="true" className="min-h-[136px] border-b border-r border-[#e7eaf4]" />;
              const date = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const dayExpenses = expensesByDate.get(date) ?? [];
              const dayBaseTotal = dayExpenses.reduce((total, expense) => total + Number(expense.base_amount), 0);
              const dayPhpTotal = phpConversionAvailable ? dayBaseTotal / phpRateToBase : null;
              const dateLabel = dayExpenses.length || date === todayString
                ? `${day} ${month.toLocaleDateString('en-US', { month: 'short' })}`
                : String(day);
              return (
                <div key={weekday} className={`group relative min-h-[136px] overflow-hidden border-b border-r border-[#e7eaf4] p-5 ${date === todayString ? 'bg-[#f8f8fc]' : 'bg-white'}`}>
                  <p className={`relative z-[1] text-[13px] ${dayExpenses.length || date === todayString ? 'font-medium text-[#303846]' : 'text-[#c6cce0]'}`}>{dateLabel}</p>
                  {dayExpenses.length > 0 ? (
                    <div className="relative z-[1] mt-2 space-y-0.5 px-1 text-[12px] text-[#273347]">
                      <p className="whitespace-nowrap text-[#52647e]">Expenses ({dayExpenses.length})</p>
                      <p className="whitespace-nowrap">{dayPhpTotal === null ? 'PHP rate unavailable' : `PHP${formatAmount(dayPhpTotal)}`}</p>
                    </div>
                  ) : (
                    <button type="button" onClick={() => onAddExpense(date)} aria-label={`Add expense for ${new Date(year, monthIndex, day).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })}`}
                      className="absolute inset-0 z-[2] text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#3b82f6]">
                      <span className="absolute bottom-0 right-0 h-16 w-16 origin-bottom-right scale-0 rounded-tl-[64px] bg-[#4385ff] opacity-0 transition-[transform,opacity] duration-300 ease-out group-hover:scale-100 group-hover:opacity-100 group-focus-within:scale-100 group-focus-within:opacity-100 motion-reduce:transition-none" />
                      <span className="absolute left-5 top-12 whitespace-nowrap text-[12px] text-[#536183] opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-within:opacity-100 motion-reduce:transition-none">Add your expenses here</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function HeroCarousel({ onFile }: { onFile: () => void }) {
  const [slide, setSlide] = useState(0);
  return (
    <div tabIndex={0} onKeyDown={(event) => { if (event.key === 'ArrowLeft') setSlide(0); if (event.key === 'ArrowRight') setSlide(1); }} className="h-[300px] rounded border border-[#e7e8f4] bg-white p-3.5 outline-none">
      {slide === 0 ? <div className="grid h-[216px] grid-cols-[158px_1fr] gap-4">
        <div className="flex items-center justify-center rounded bg-[#f8f8fb]">
          <div className="h-[140px] w-[100px] border border-[#e4e6f3] bg-white px-2.5 py-1.5 text-center shadow-sm">
            <p className="text-[10px] font-semibold tracking-wide text-[#536183]">RECEIPT</p>
            <div className="my-1 space-y-1"><div className="h-px bg-[#d8dce6]" /><div className="h-px w-4/5 bg-[#d8dce6]" /><div className="h-px w-3/5 bg-[#d8dce6]" /></div>
            <div className="mt-2 space-y-1"><div className="h-px bg-[#e7e8ee]" /><div className="h-px w-4/5 bg-[#e7e8ee]" /><div className="h-px bg-[#e7e8ee]" /></div>
            <div className="mt-3 flex h-4 items-end justify-center gap-px">{Array.from({ length: 19 }, (_, index) => <span key={index} className={`${index % 3 === 0 ? 'h-4' : 'h-3'} w-px bg-[#293241]`} />)}</div>
          </div>
        </div>
        <div className="min-w-0 overflow-hidden text-[13px] leading-[1.4]">
          <p className="text-[12px] text-[#637381]">1/2/2025</p>
          <p className="mt-1 truncate text-[15px] font-semibold"><span className="mr-1 text-[#d92d20]">🍽️</span>Meals &amp; Entertainment</p>
          <p className="mt-1 text-[12px] text-[#637381]">Merchant: Starbucks</p>
          <span className="mt-1 inline-block rounded bg-[#f0f1f5] px-2 py-0.5 text-[10px] font-semibold tracking-wide text-[#536183]">REIMBURSABLE</span>
          <p className="mt-1 text-[26px] font-semibold leading-none">$5.26</p>
          <p className="mt-1 truncate text-[11px] text-[#637381]">Amount in CNY: ¥34.00 (1 USD = 6.47 CNY)</p>
          <p className="mt-1 text-[11px] text-[#637381]">Description</p>
          <p className="truncate text-[11px]">Client meeting regarding ongoing project</p>
        </div>
      </div> : <div className="grid h-[216px] grid-cols-[158px_1fr] gap-4">
        <div className="flex items-center justify-center rounded bg-[#f8f8fb]"><CreditCard className="h-16 w-16 text-[#637381]" /></div>
        <div className="min-w-0 overflow-hidden text-[13px] leading-[1.4]">
          <p className="text-[12px] text-[#637381]">1/3/2025</p>
          <p className="mt-1 truncate text-[15px] font-semibold">Card transaction</p>
          <p className="mt-1 text-[12px] text-[#637381]">Merchant: Starbucks</p>
          <p className="mt-4 text-[26px] font-semibold leading-none">$5.26</p>
          <p className="mt-3 truncate text-[11px] text-[#637381]">Description</p>
          <p className="truncate text-[11px]">Client meeting regarding ongoing project</p>
        </div>
      </div>}
      <div className="mt-3 flex h-10 items-center justify-between border-t border-[#e7e8f4] pt-2">
        <p className="text-[12px]">Get started with Expenses</p>
        <div className="flex items-center gap-1">
          <button disabled={slide === 0} title={slide === 0 ? 'First slide' : 'Previous slide'} aria-label="Previous slide" onClick={() => setSlide(0)} className="disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
          <span className="text-[11px]">{slide + 1} of 2</span>
          <button disabled={slide === 1} title={slide === 1 ? 'Last slide' : 'Next slide'} aria-label="Next slide" onClick={() => setSlide(1)} className="disabled:cursor-not-allowed disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>
    </div>
  );
}

function SendDownloadModal({ open, onClose, onToast }: { open: boolean; onClose: () => void; onToast: (message: string) => void }) {
  const [value, setValue] = useState('');
  if (!open) return null;
  return <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/20"><div className="w-[360px] rounded border bg-white p-5"><h3 className="font-semibold">Send download link</h3><input value={value} onChange={(event) => setValue(event.target.value)} placeholder="Phone or email" className="mt-4 h-9 w-full border px-3" /><div className="mt-4 flex justify-end gap-2"><button onClick={onClose} className="h-9 rounded border px-3 text-[12px]">Cancel</button><button disabled={!value.trim()} title={!value.trim() ? 'Enter phone or email' : undefined} onClick={() => { onToast('Download link sent.'); onClose(); }} className="h-9 rounded bg-[#2f78e9] px-3 text-[12px] text-white disabled:cursor-not-allowed disabled:opacity-40">Send</button></div></div></div>;
}

function AutomateTabs({ onOpenModal, onFile, onToast, onGPS, gpsActive }: {
  onOpenModal: (tab: ModalTab) => void; onFile: () => void;
  onToast: (message: string) => void; onGPS: () => void; gpsActive: boolean;
}) {
  const tabs = ['Autoscan Receipts', 'Auto-forward Email Receipts', 'Convert Card Statements', 'Use the Mobile App', 'Use GPS'];
  const descriptions = [
    'Autoscan automatically scans receipts in over 14 languages, extracts information, and creates itemized expenses.',
    'Forward receipts from your inbox and they will be created as expenses automatically.',
    'Import card transactions and convert them into expenses.',
    'Capture receipts and track expenses from your phone.',
    'Record mileage automatically using your device location.',
  ];
  const [active, setActive] = useState(0);
  const [sendOpen, setSendOpen] = useState(false);
  const [autoscanMenuOpen, setAutoscanMenuOpen] = useState(false);
  const copyAddress = async () => { await navigator.clipboard.writeText('[yourname]@expenses.example.com'); onToast('Copied'); };
  const openAddOn = (name: string) => window.open(`https://example.com/${name}`, '_blank', 'noopener,noreferrer');
  const integrations = [
    ['Google Drive', 'G', 'text-[#4285f4]'],
    ['Dropbox', 'D', 'text-[#0061ff]'],
    ['OneDrive', '1', 'text-[#0078d4]'],
    ['Box', 'B', 'text-[#0061d5]'],
    ['Evernote', 'e', 'text-[#168b48]'],
    ['Gmail', 'M', 'text-[#d93025]'],
    ['Outlook', 'O', 'text-[#0078d4]'],
    ['Zoho', 'Z', 'text-[#e42527]'],
    ['Other', '•', 'text-[#536183]'],
  ];
  return (
    <div className="overflow-hidden rounded border border-[#e7e8f4] bg-white">
      <h3 className="flex h-16 items-center justify-center border-b border-[#e7e8f4] text-[20px] font-medium">Automate expense creation</h3>
      <div className="grid min-h-[220px] grid-cols-1 min-[600px]:grid-cols-[208px_minmax(0,1fr)_155px]">
        <div className="border-b border-[#e7e8f4] min-[600px]:border-b-0 min-[600px]:border-r">
          {tabs.map((tab, index) => <button key={tab} onKeyDown={(event) => { if (event.key === 'ArrowRight') setActive((index + 1) % tabs.length); if (event.key === 'ArrowLeft') setActive((index - 1 + tabs.length) % tabs.length); }} onClick={() => setActive(index)} className={`flex h-[42px] w-full items-center gap-2 px-3 text-left text-[11px] ${active === index ? 'bg-[#f7f8fc] font-semibold text-[#303030]' : 'text-[#536183] hover:bg-[#f7f8fc]'}`}>
            {index === 0 ? <ReceiptText className="h-4 w-4 shrink-0" /> : index === 1 ? <Mail className="h-4 w-4 shrink-0" /> : index === 2 ? <CreditCard className="h-4 w-4 shrink-0" /> : index === 3 ? <UserRound className="h-4 w-4 shrink-0" /> : <MapPin className="h-4 w-4 shrink-0" />}
            <span className="truncate">{tab}</span>
          </button>)}
        </div>
        <div className="min-w-0 p-3">
          <h4 className="text-[14px] font-semibold">{tabs[active]}</h4>
          <p className="mt-1 text-[11px] leading-[1.4] text-[#637381]">{descriptions[active]}</p>
          {active === 0 && <div className="relative mt-2 flex">
            <button onClick={onFile} className="h-8 rounded-l bg-[#2f78e9] px-3 text-[11px] text-white">Autoscan Receipts</button>
            <button onClick={() => setAutoscanMenuOpen(!autoscanMenuOpen)} aria-label="Autoscan receipts menu" title="Autoscan receipts menu" className="h-8 rounded-r border-l border-white/30 bg-[#2f78e9] px-1.5 text-white"><ChevronDown className="h-4 w-4" /></button>
            {autoscanMenuOpen && <div className="absolute left-0 top-7 z-20 w-32 rounded border bg-white p-1 shadow"><button onClick={onFile} className="w-full p-1.5 text-left text-[9px] hover:bg-[#f4f4f4]">From Computer</button><button onClick={() => onToast('Cloud picker opened.')} className="w-full p-1.5 text-left text-[9px] hover:bg-[#f4f4f4]">From Cloud</button></div>}
          </div>}
          {active === 1 && <div className="mt-3 flex"><input readOnly value="[yourname]@expenses.example.com" className="h-8 min-w-0 flex-1 border px-2 text-[11px]" /><button onClick={copyAddress} className="h-8 rounded-r bg-[#2f78e9] px-3 text-[11px] text-white">Copy</button></div>}
          {active === 2 && <div className="mt-3 flex gap-2"><button onClick={() => onOpenModal('cards')} className="h-8 rounded bg-[#2f78e9] px-3 text-[11px] text-white">Connect Card</button><button onClick={onFile} className="h-8 rounded border px-3 text-[11px]">Import Statement</button></div>}
          {active === 3 && <div className="mt-3 flex gap-2"><button onClick={() => window.open('https://example.com/apps', '_blank', 'noopener,noreferrer')} className="h-8 rounded bg-[#2f78e9] px-3 text-[11px] text-white">Get the App</button><button onClick={() => setSendOpen(true)} className="h-8 rounded border px-3 text-[11px]">Send Link</button></div>}
          {active === 4 && <button onClick={onGPS} className="mt-3 h-8 rounded bg-[#2f78e9] px-3 text-[11px] text-white">{gpsActive ? 'Stop Tracking' : 'Start Tracking'}</button>}
          {active === 0 && <><p className="mt-3 border-t border-[#e7e8f4] pt-2 text-[11px] text-[#637381]">Instantly upload email receipts for autoscan using mail add-ons</p><div className="mt-1 flex items-center gap-1">{['outlook', 'gmail', 'other'].map((name) => <button key={name} title={name} aria-label={`${name} add-on`} onClick={() => openAddOn(name)} className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-[#2f78e9]">{name === 'outlook' ? 'O' : name === 'gmail' ? 'M' : '+'}</button>)}</div></>}
        </div>
        <div className="grid grid-cols-3 content-center justify-items-center gap-2 border-t border-[#f0f1f5] p-2 min-[600px]:border-l min-[600px]:border-t-0">
          {integrations.map(([name, mark, color]) => <button key={name} title={name} aria-label={`${name} integration`} onClick={() => openAddOn(name.toLowerCase().replace(/ /g, '-'))} className="flex h-10 w-10 items-center justify-center rounded-full border border-[#edf0f7] bg-white text-[14px] font-semibold shadow-sm">
            <span className={color}>{mark}</span>
          </button>)}
        </div>
      </div>
      <SendDownloadModal open={sendOpen} onClose={() => setSendOpen(false)} onToast={onToast} />
    </div>
  );
}

function HowItWorksFlow({ onOpenModal, onFile, onGPS, onReportPicker, onSubmitConfirm, reportAssigned }: {
  onOpenModal: (tab: ModalTab) => void; onFile: () => void; onGPS: () => void;
  onReportPicker: () => void; onSubmitConfirm: () => void; reportAssigned: boolean;
}) {
  const sources = [
    { label: 'Autoscan receipts', icon: <ReceiptText className="h-3 w-3" />, onClick: onFile },
    { label: 'Record mileage using GPS', icon: <MapPin className="h-3 w-3" />, onClick: onGPS },
    { label: 'Convert card transactions', icon: <CreditCard className="h-3 w-3" />, onClick: () => onOpenModal('cards') },
    { label: 'Create expenses manually', icon: <FileText className="h-3 w-3" />, onClick: () => onOpenModal('expense') },
  ];
  return (
    <div className="overflow-hidden rounded border border-[#e7e8f4] bg-[#fbfbff]">
      <h3 className="flex h-16 items-center justify-center border-b border-[#e7e8f4] text-[20px] font-medium">How It Works</h3>
      <div className="grid min-h-[190px] items-center gap-3 p-4 min-[600px]:grid-cols-[minmax(0,1.1fr)_20px_minmax(0,1fr)_20px_minmax(0,1fr)]">
        <div className="grid grid-cols-2 gap-2">
          {sources.map((source) => <button key={source.label} onClick={source.onClick} className="flex min-h-14 items-center gap-2 rounded border border-[#e7e8f4] bg-white p-2 text-left hover:border-[#2f78e9]">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded bg-[#6f719e] text-white">{source.icon}</span>
            <span className="text-[11px] leading-tight text-[#536183]">{source.label}</span>
          </button>)}
        </div>
        <div className="hidden justify-center min-[600px]:flex"><ArrowRight className="h-5 w-5 text-[#6f719e]" /></div>
        <button onClick={onReportPicker} className="flex min-h-[100px] flex-col items-center justify-center gap-2 rounded border border-[#e7e8f4] bg-white p-3 text-center hover:border-[#2f78e9]">
          <Folder className="h-6 w-6 text-[#6f719e]" />
          <span className="text-[11px] leading-tight text-[#536183]">Add expenses<br />to a report.</span>
        </button>
        <div className="hidden justify-center min-[600px]:flex"><ArrowRight className="h-5 w-5 text-[#6f719e]" /></div>
        <button disabled={!reportAssigned} title={!reportAssigned ? 'Add expenses to a report first' : undefined} onClick={onSubmitConfirm} className="flex min-h-[100px] flex-col items-center justify-center gap-2 rounded border border-[#e7e8f4] bg-white p-3 text-center hover:border-[#2f78e9] disabled:cursor-not-allowed disabled:opacity-40">
          <Send className="h-6 w-6 text-[#6f719e]" />
          <span className="text-[11px] leading-tight text-[#536183]">Submit for<br />approval.</span>
        </button>
      </div>
    </div>
  );
}

function SeeWhatsMore() {
  const rows: { title: string; description: string; icon: ReactNode }[] = [
    { title: 'Submit expense reports', description: 'Expenses are added to expense reports and then submitted for approval in one go. This makes it easy for your organizations to verify, approve, and reimburse the same.', icon: <Folder className="h-4 w-4" /> },
    { title: 'Itemize expenses', description: 'Some expenses may have multiple line items that have to be categorized individually. Such expenses can be itemized then individually categorized at a line item level.', icon: <ReceiptText className="h-4 w-4" /> },
    { title: 'Add customers/projects', description: 'If you are working on a specific project or customer, you can associate the same with the expenses you create. This way, it is easy for your organization to track costs.', icon: <ClipboardCheck className="h-4 w-4" /> },
    { title: 'Add attendees', description: 'Spend made along with customers or colleagues may breach allowed spend limits. Adding them as attendees to the expense helps your organization understand why.', icon: <UserRound className="h-4 w-4" /> },
    { title: 'Split expenses', description: 'Single expenses created by scanning receipts that contained multiple charges can be split by amount or days or across customers and projects.', icon: <ArrowLeftRight className="h-4 w-4" /> },
    { title: 'Configure default values', description: 'Information common to most expenses can be configured as default values for new expenses. Now, you need not fill them every time and can create expenses faster.', icon: <List className="h-4 w-4" /> },
    { title: 'View expenses by calendar Month', description: 'You can view expenses you created on a calendar. This is particularly useful in identifying missing information related to periodic expenses and per diems.', icon: <CalendarDays className="h-4 w-4" /> },
  ];
  return <div>{rows.map((row) => <div key={row.title} className="flex items-center gap-6 border-b border-[#e7e8f4] py-6">
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-[#e7e8f4] text-[#536183]">{row.icon}</div>
    <div className="min-w-0 flex-1"><p className="text-[16px] font-medium">{row.title}</p><p className="mt-1 text-[13px] leading-[1.4] text-[#637381]">{row.description}</p></div>
    <button onClick={() => window.open('https://example.com/help', '_blank', 'noopener,noreferrer')} className="flex shrink-0 items-center gap-1 text-[13px] text-[#2f78e9]">Learn More <ExternalLink className="h-4 w-4" /></button>
  </div>)}</div>;
}

function GetStartedOverlay({
  open, onClose, onOpenModal, onFile, onToast, onGPS, onReportPicker, onSubmitConfirm, reportAssigned, gpsActive,
}: {
  open: boolean; onClose: () => void; onOpenModal: (tab: ModalTab) => void;
  onFile: () => void; onToast: (message: string) => void; onGPS: () => void;
  onReportPicker: () => void; onSubmitConfirm: () => void; reportAssigned: boolean; gpsActive: boolean;
}) {
  const [heroMenu, setHeroMenu] = useState<'autoscan' | 'add' | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open, onClose]);
  useEffect(() => {
    if (open) overlayRef.current?.focus();
  }, [open]);
  if (!open) return null;
  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      tabIndex={-1}
      onKeyDown={(event) => { if (event.key === 'Escape') onClose(); }}
      className="fixed inset-0 z-[60] overflow-y-auto bg-white px-4 pb-8 pt-12 outline-none min-[900px]:px-8 min-[900px]:pt-28"
    >
      <button onClick={onClose} aria-label="Close Get Started" title="Close" className="fixed right-10 top-2 z-10 flex h-5 w-5 items-center justify-center rounded-full border border-[#dfe2ee] bg-white"><X className="h-3 w-3" /></button>
      <div className="mx-auto max-w-[808px]">
        <div className="grid items-center gap-6 min-[900px]:grid-cols-[340px_444px]">
          <div>
            <div className="flex h-12 w-12 items-center justify-center rounded border border-[#e7e8f4]"><ReceiptText className="h-6 w-6 text-[#536183]" /></div>
            <h1 className="mt-3 text-[24px] font-semibold">Get started with Expenses</h1>
            <p className="mt-3 text-[14px] leading-[1.4] text-[#637381]">Expenses offer you multiple ways to automatically create expenses from receipts and card statements. The expenses created are also automatically itemized and categorized.</p>
            <div className="mt-4 flex gap-2">
              <div className="relative flex">
                <button onClick={onFile} className="h-9 rounded-l bg-[#2f78e9] px-3 text-[13px] text-white">Autoscan Receipts</button>
                <button onClick={() => setHeroMenu(heroMenu === 'autoscan' ? null : 'autoscan')} aria-label="Autoscan receipts menu" title="Autoscan receipts menu" className="h-9 rounded-r border-l border-white/30 bg-[#2f78e9] px-2 text-white"><ChevronDown className="h-4 w-4" /></button>
                {heroMenu === 'autoscan' && <div className="absolute left-0 top-10 z-20 w-40 rounded border bg-white p-1 shadow"><button onClick={onFile} className="w-full p-2 text-left text-[12px] hover:bg-[#f4f4f4]">From Computer</button><button onClick={() => onToast('Cloud picker opened.')} className="w-full p-2 text-left text-[12px] hover:bg-[#f4f4f4]">From Cloud</button></div>}
              </div>
              <div className="relative flex">
                <button onClick={() => onOpenModal('expense')} className="h-9 rounded-l border border-[#d7d9e8] px-3 text-[13px]"><Plus className="mr-1 inline h-4 w-4" />Add Expense</button>
                <button onClick={() => setHeroMenu(heroMenu === 'add' ? null : 'add')} aria-label="Add expense menu" title="Add expense menu" className="h-9 rounded-r border border-l-0 border-[#d7d9e8] px-2"><ChevronDown className="h-4 w-4" /></button>
                {heroMenu === 'add' && <div className="absolute left-0 top-10 z-20 w-44 rounded border bg-white p-1 shadow"><button onClick={() => onOpenModal('per-diem')} className="w-full p-2 text-left text-[12px] hover:bg-[#f4f4f4]">Add Per Diem</button><button onClick={() => onOpenModal('bulk')} className="w-full p-2 text-left text-[12px] hover:bg-[#f4f4f4]">Bulk Add Expenses</button><button onClick={() => onOpenModal('cards')} className="w-full p-2 text-left text-[12px] hover:bg-[#f4f4f4]">From Cards</button></div>}
              </div>
            </div>
          </div>
          <HeroCarousel onFile={onFile} />
        </div>
        <section className="mt-[68px]"><AutomateTabs onOpenModal={onOpenModal} onFile={onFile} onToast={onToast} onGPS={onGPS} gpsActive={gpsActive} /></section>
        <section className="mt-12"><HowItWorksFlow onOpenModal={onOpenModal} onFile={onFile} onGPS={onGPS} onReportPicker={onReportPicker} onSubmitConfirm={onSubmitConfirm} reportAssigned={reportAssigned} /></section>
      </div>
      <section className="mx-auto mt-12 max-w-[1100px] border-t border-[#e7e8f4]">
        <h2 className="py-5 text-center text-[22px] font-medium">See what's more</h2>
        <div className="border-t border-[#e7e8f4]"><SeeWhatsMore /></div>
      </section>
    </div>
  );
}

function RightRail({ collapsed, setCollapsed, onHelp, overlayOpen = false }: { collapsed: boolean; setCollapsed: (collapsed: boolean) => void; onHelp: () => void; overlayOpen?: boolean }) {
  return <>
    {!collapsed && <button onClick={onHelp} aria-label="Get Started" title="Get Started" className={`fixed z-[70] flex items-center justify-center bg-[#f79009] text-white ${overlayOpen ? 'right-2 top-2 h-4 w-4 rounded-sm' : 'right-3 top-16 h-9 w-9 rounded-full'}`}><CircleHelp className={overlayOpen ? 'h-3 w-3' : 'h-5 w-5'} /></button>}
    <button onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'Expand help rail' : 'Collapse help rail'} title={collapsed ? 'Expand rail' : 'Collapse rail'} className={`fixed right-2 z-[70] flex items-center justify-center rounded-full border bg-white ${overlayOpen ? 'bottom-2 h-6 w-6' : 'top-[108px] h-8 w-8'}`}>{collapsed ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}</button>
  </>;
}

function ExpenseSplitView({
  expense, expenses, db, onSelectExpense, onClose, onClone, onOpenReport,
  selected, onToggleSelected, onNewExpense, onAddReceipt, sortOpen, sortBy, sortDirection,
  onToggleSort, onSort, onRefresh, onImport, onExport, onDuplicate, onWarning, warningId,
}: {
  expense: Expense; expenses: Expense[]; db: ReturnType<typeof useDb>;
  onSelectExpense: (id: string) => void; onClose: () => void;
  onClone: (expense: Expense) => void; onOpenReport: (id: string) => void;
  selected: string[]; onToggleSelected: (id: string) => void; onNewExpense: () => void; onAddReceipt: () => void;
  sortOpen: boolean; sortBy: ExpenseSortField; sortDirection: SortDirection;
  onToggleSort: () => void; onSort: (field: ExpenseSortField) => void;
  onRefresh: () => void; onImport: () => void; onExport: () => void;
  onDuplicate: (expense: Expense) => void; onWarning: (id: string) => void;
  warningId: string | null;
}) {
  const [activeTab, setActiveTab] = useState<'details' | 'comments' | 'history'>('details');
  const [selectedReceiptId, setSelectedReceiptId] = useState(expense.documents[0]?.id ?? '');
  const category = db.categories.find((item) => item.id === expense.category_id)?.name ?? 'Uncategorized';
  const categoryCode = db.categories.find((item) => item.id === expense.category_id)?.gl_code;
  const report = db.reports.find((item) => item.id === expense.report_id);
  const branch = db.branches.find((item) => item.id === expense.branch_id);
  const account = db.paymentAccounts.find((item) => item.id === expense.payment_account_id);
  const customer = db.customers.find((item) => item.id === expense.customer_id);
  const project = db.projects.find((item) => item.id === expense.project_id);
  const purchaseRequest = db.purchaseRequests.find((item) => item.id === expense.purchase_request_id);
  const receipt = expense.documents.find((document) => document.id === selectedReceiptId) ?? expense.documents[0];
  const currencyLabel = expense.currency === 'INR' ? 'Rs.' : expense.currency;
  const amountLabel = `${currencyLabel} ${formatAmount(expense.amount)}`;
  const assignedTags = expense.tags?.map((assigned) => {
    const tag = db.tags.find((item) => item.id === assigned.tag_id);
    const option = tag?.options.find((item) => item.id === assigned.option_id);
    return tag ? `${tag.name}: ${option?.name ?? '—'}` : null;
  }).filter((value): value is string => Boolean(value)) ?? [];
  const detailRows = [
    ['Description', expense.description || '—'],
    ['Policy', branch?.name || '—'],
    ['Payment Mode', account?.name || '—'],
    ['Reference#', expense.reference_number || '—'],
    ['Associated Request', purchaseRequest?.pr_number || '—'],
    ['Customer', customer?.name || '—'],
    ['Project', project?.name || '—'],
    ['Expense Location', branch?.name || '—'],
  ];

  return (
    <div className="grid min-w-0 grid-cols-1 gap-0 overflow-hidden rounded-[4px] border border-[#dcdcf4] bg-white lg:grid-cols-[minmax(300px,23vw)_minmax(0,1fr)]">
      <aside className="flex min-h-[300px] min-w-0 flex-col border-b border-[#e5e7eb] bg-[#fbfcfe] lg:max-h-[calc(100vh-150px)] lg:border-b-0 lg:border-r">
        <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-[#e5e7eb] px-5">
          <div className="flex items-center gap-1">
            <button type="button" className="flex items-center gap-1 text-[16px] font-semibold text-[#1f2937]">All Expenses <ChevronDown className="h-3.5 w-3.5" /></button>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" aria-label="New expense" title="New expense" onClick={onNewExpense} className="flex h-9 w-9 items-center justify-center rounded-[4px] bg-[#3b82f6] text-white hover:bg-[#2563eb]"><Plus className="h-5 w-5" /></button>
            <SortDropdown
              open={sortOpen}
              onToggle={onToggleSort}
              field={sortBy}
              direction={sortDirection}
              onSort={onSort}
              onRefresh={onRefresh}
              onImport={onImport}
              onExport={onExport}
            />
          </div>
        </div>
        <div className="min-h-0 divide-y divide-[#e7e8f4] overflow-y-auto">
          {expenses.map((item) => {
            const itemCategory = db.categories.find((entry) => entry.id === item.category_id)?.name ?? 'Uncategorized';
            const itemReceipt = item.documents[0];
            const isCurrent = item.id === expense.id;
            return (
              <div key={item.id} className={`relative border-l-[3px] px-3 py-3 transition-colors ${isCurrent ? 'border-l-[#3b82f6] bg-[#f7f8ff]' : 'border-l-transparent hover:bg-[#fafbff]'}`}>
                <input aria-label={`Select ${item.expense_number}`} type="checkbox" checked={selected.includes(item.id)} onChange={() => onToggleSelected(item.id)} className="absolute left-3 top-4 h-4 w-4" />
                <button
                  type="button"
                  aria-current={isCurrent ? 'true' : undefined}
                  onClick={() => onSelectExpense(item.id)}
                  className="block w-full pl-8 text-left"
                >
                  <span className="flex items-center justify-between gap-2">
                    <span className="text-[13px] text-[#687996]">{displayDate(item.expense_date)}</span>
                    <span className="truncate text-[13px] font-medium tabular-nums text-[#1f2937]">{item.currency === 'INR' ? 'Rs.' : item.currency} {formatAmount(item.amount)}</span>
                  </span>
                  <span className="mt-1 block truncate text-[14px] text-[#2878e8]">{itemCategory}</span>
                  <span className="mt-0.5 block truncate text-[13px] text-[#303846]">{item.merchant_name}</span>
                </button>
                <div className="mt-3 flex items-center justify-between pl-8">
                  <span className={`rounded-[2px] px-2 py-1 text-[9px] font-semibold tracking-[0.08em] ${statusClass(item.status)}`}>{statusLabel(item.status)}</span>
                  <div className="relative flex items-center gap-2">
                    {itemReceipt && <FileText className="h-3.5 w-3.5 text-[#2878e8]" />}
                    <button type="button" aria-label={`Clone ${item.expense_number}`} title="Clone" onClick={() => onDuplicate(item)} className="text-[#c3cbe0] hover:text-[#2878e8]"><Copy className="h-3.5 w-3.5" /></button>
                    <button type="button" aria-label={`Policy warning for ${item.expense_number}`} title="Policy warning" onClick={() => onWarning(item.id)} className="text-[#c3cbe0] hover:text-[#f79009]"><TriangleAlert className="h-3.5 w-3.5" /></button>
                    {warningId === item.id && <span className="absolute right-0 top-5 z-20 w-48 rounded border bg-white p-2 text-[11px] shadow">{item.violations[0]?.message ?? 'No policy issue.'}</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </aside>

      <section className="flex min-h-[560px] min-w-0 flex-col lg:max-h-[calc(100vh-150px)]">
        <header className="flex min-h-[60px] shrink-0 items-center justify-between gap-3 border-b border-[#e5e7eb] px-4 sm:px-6">
          <div className="min-w-0">
            <p className="truncate text-[13px] text-[#60708e]">Location: {branch?.name ?? 'Expenses'}</p>
            <h1 className="truncate text-[18px] font-medium text-[#303846]">{category}</h1>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button type="button" onClick={() => onClone(expense)} className="inline-flex h-8 items-center gap-1.5 rounded-[4px] border border-[#d1d5db] bg-white px-3 text-[12px] font-medium text-[#374151] hover:bg-[#f9fafb]">
              <Copy className="h-3.5 w-3.5" /> Clone
            </button>
            <button type="button" onClick={onClose} aria-label="Close expense details" title="Close" className="flex h-8 w-8 items-center justify-center rounded-[4px] text-[#6b7280] hover:bg-[#f3f4f6] hover:text-[#1f2937]">
              <X className="h-4 w-4" />
            </button>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          {report && <button type="button" onClick={() => onOpenReport(report.id)} className="mx-4 mt-4 flex min-h-[82px] items-center gap-4 rounded-[4px] border border-[#dcdcf4] bg-white px-5 text-left hover:bg-[#fbfbff] sm:mx-6">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#f0f1ff]"><Folder className="h-5 w-5 text-[#60708e]" /></span>
            <span className="min-w-0"><span className="block text-[13px] text-[#60708e]">Associated Report</span><span className="mt-1 block truncate text-[14px] font-medium text-[#2878e8]">{report.report_name} - {report.report_number} {displayDate(expense.expense_date)}</span></span>
          </button>}
          <div className="grid min-w-0 grid-cols-1 xl:grid-cols-[minmax(320px,0.72fr)_minmax(0,1.28fr)]">
            <div className="border-b border-[#e5e7eb] bg-white p-4 sm:p-6 xl:border-b-0 xl:border-r">
              <div className="flex min-h-[300px] items-center justify-center overflow-hidden border border-[#e5e7eb] bg-white sm:min-h-[390px]">
                {receipt && isImageDocument(receipt)
                  ? <img src={receipt.url} alt={receipt.file_name} className="max-h-[560px] w-full object-contain" />
                  : receipt
                    ? <div className="flex h-full flex-col items-center justify-center px-6 text-center"><FileText className="h-14 w-14 text-[#f04454]" /><p className="mt-3 text-[12px] text-[#6b7280]">{receipt.file_name}</p></div>
                    : <div className="text-center text-[12px] text-[#9ca3af]"><FileText className="mx-auto h-12 w-12 text-[#d1d5db]" /><p className="mt-2">No receipt attached</p></div>}
              </div>
              <div className="flex min-h-[50px] items-center justify-between border border-t-0 border-[#e5e7eb] px-3">
                <div className="flex min-w-0 items-center gap-2 overflow-x-auto py-1">
                  {expense.documents.map((document) => (
                    <button type="button" key={document.id} onClick={() => setSelectedReceiptId(document.id)} aria-label={`View ${document.file_name}`} title={document.file_name} className={`flex h-8 w-9 shrink-0 items-center justify-center rounded-[3px] border ${receipt?.id === document.id ? 'border-[#2878e8] bg-[#eef4ff]' : 'border-[#dfe3ef] bg-white'}`}>
                      <FileText className="h-4 w-4 text-[#f04454]" />
                    </button>
                  ))}
                  <button type="button" aria-label="Add receipt" title="Add receipt" onClick={onAddReceipt} className="flex h-8 w-9 shrink-0 items-center justify-center rounded-[3px] border border-dashed border-[#dfe3ef] text-[#2878e8]"><Plus className="h-4 w-4" /></button>
                </div>
                <div className="ml-3 flex shrink-0 items-center gap-2 border-l border-[#edf0f3] pl-3">
                  <Star className={`h-4 w-4 ${receipt?.is_primary ? 'fill-[#fbbf24] text-[#fbbf24]' : 'text-[#fbbf24]'}`} />
                  {receipt && <a href={receipt.url} download={receipt.file_name} aria-label="Download receipt" title="Download receipt" className="text-[#4b5563] hover:text-[#2878e8]"><Download className="h-4 w-4" /></a>}
                  <Trash2 className="h-4 w-4 text-[#ef4444]" />
                </div>
              </div>
            </div>

            <div className="min-w-0">
              <div className="min-h-[300px] border-b border-[#e5e7eb] px-5 py-5 sm:px-8" style={{ backgroundImage: 'radial-gradient(#e7e8f4 1px, transparent 1px), radial-gradient(#eef0f8 1px, transparent 1px)', backgroundPosition: '0 0, 7px 7px', backgroundSize: '14px 14px' }}>
                <div className="flex items-start justify-between gap-3">
                  <p className="flex items-center gap-2 text-[13px] text-[#60708e]"><CalendarDays className="h-4 w-4" />{displayDate(expense.expense_date)}</p>
                  <span className={`rounded-[3px] px-2 py-1 text-[10px] font-semibold tracking-[0.06em] ${statusClass(expense.status)}`}>{statusLabel(expense.status)}</span>
                </div>
                <h2 className="mt-3 text-[17px] font-medium text-[#1f2937]">{category}{categoryCode ? ` - ${categoryCode}` : ''} <span className="font-normal text-[#60708e]">- {expense.expense_number.replace(/^EXP-/, '')}</span></h2>
                <p className="mt-3 border-b border-[#e4e6f0] pb-4 text-[13px] text-[#60708e]">Merchant : <span className="ml-1 text-[#1f2937]">{expense.merchant_name}</span></p>
                <div className="mt-5">
                  {expense.is_reimbursable && <span className="inline-flex items-center gap-1 rounded-[3px] bg-[#f0f2f8] px-2 py-1 text-[10px] font-semibold tracking-[0.08em] text-[#60708e]">Ⓡ REIMBURSABLE</span>}
                  <p className="mt-2 text-[28px] font-normal tracking-tight text-[#1f2937]">{amountLabel}</p>
                  {expense.currency !== 'PHP' && <p className="text-[12px] text-[#60708e]">Amount in PHP: PHP{formatAmount(expense.base_amount)} (1 {expense.currency} = {expense.exchange_rate} PHP)</p>}
                </div>
              </div>

              <div className="mx-5 flex gap-6 border-b border-[#dcdcf4] sm:mx-8">
                {([
                  ['details', 'Details'],
                  ['comments', 'Comments'],
                  ['history', 'History'],
                ] as const).map(([id, label]) => (
                  <button
                    type="button"
                    key={id}
                    onClick={() => setActiveTab(id)}
                    className={`flex items-center gap-1.5 border-b-2 py-3 text-[14px] font-medium ${activeTab === id ? 'border-[#3b82f6] text-[#2878e8]' : 'border-transparent text-[#1f2937] hover:text-[#374151]'}`}
                  >
                    {label}
                    {id === 'comments' && <span className="text-[10px]">({expense.comments.length})</span>}
                  </button>
                ))}
              </div>

              {activeTab === 'details' && (
                <div className="divide-y divide-[#e7e8f4] px-5 sm:px-8">
                  {detailRows.map(([label, value], index) => (
                    <div key={label} className={`grid grid-cols-[minmax(120px,0.55fr)_minmax(0,1fr)] gap-3 py-3 text-[13px] ${index === 0 ? 'pb-4 pt-5' : ''}`}>
                      <span className="text-[#60708e]">{label}</span>
                      <span className="break-words font-medium text-[#1f2937]">{value}</span>
                    </div>
                  ))}
                  <div className="grid grid-cols-[minmax(120px,0.55fr)_minmax(0,1fr)] gap-3 py-3 text-[13px]">
                    <span className="text-[#60708e]">Tags</span>
                    <div className="flex flex-wrap gap-1.5">
                      {assignedTags.length ? assignedTags.map((tag) => <span key={tag} className="rounded border border-[#e3e5f1] bg-[#f8f8fd] px-2 py-1 text-[11px] text-[#374151]">{tag}</span>) : <span className="text-[#1f2937]">—</span>}
                    </div>
                  </div>
                  {expense.violations.length > 0 && (
                    <div className="space-y-2 py-4">
                      {expense.violations.map((violation) => <p key={violation.id} className="rounded border border-[#f5d6a5] bg-[#fff9ed] px-3 py-2 text-[12px] text-[#9a6700]">{violation.message}</p>)}
                    </div>
                  )}
                </div>
              )}
              {activeTab === 'comments' && (
                <div className="px-5 py-5 sm:px-8">
                  {expense.comments.length
                    ? <div className="space-y-4">{expense.comments.map((comment) => <article key={comment.id} className="rounded border border-[#e5e7eb] p-3"><p className="text-[13px] text-[#374151]">{comment.body}</p><p className="mt-2 text-[11px] text-[#9ca3af]">{displayDate(comment.created_at)}</p></article>)}</div>
                    : <div className="py-10 text-center"><MessageSquare className="mx-auto h-7 w-7 text-[#cbd5e1]" /><p className="mt-2 text-[13px] font-medium text-[#374151]">No comments yet</p><p className="mt-1 text-[12px] text-[#6b7280]">Comments for this expense will appear here.</p></div>}
                </div>
              )}
              {activeTab === 'history' && (
                <div className="space-y-4 px-5 py-5 sm:px-8">
                  {[['Created', expense.created_at], ['Last updated', expense.updated_at]].map(([label, date]) => (
                    <div key={label} className="flex gap-3">
                      <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#3b82f6]" />
                      <div><p className="text-[12px] font-medium text-[#374151]">{label}</p><p className="mt-0.5 text-[11px] text-[#6b7280]">{displayDate(date)}</p></div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

function ReportPickerModal({ open, reports, onClose, onSelect }: { open: boolean; reports: ReturnType<typeof useDb>['reports']; onClose: () => void; onSelect: (id: string) => void }) {
  const [report, setReport] = useState('');
  if (!open) return null;
  return <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/20"><div className="w-[360px] rounded border bg-white p-5"><h3 className="font-semibold">Select a report</h3><select value={report} onChange={(event) => setReport(event.target.value)} className="mt-4 h-9 w-full border px-2"><option value="">Select</option>{reports.map((item) => <option key={item.id} value={item.id}>{item.report_name}</option>)}</select><div className="mt-4 flex justify-end gap-2"><button onClick={onClose} className="h-9 rounded border px-3 text-[12px]">Cancel</button><button disabled={!report} title={!report ? 'Select a report' : undefined} onClick={() => onSelect(report)} className="h-9 rounded bg-[#2f78e9] px-3 text-[12px] text-white disabled:cursor-not-allowed disabled:opacity-40">Assign</button></div></div></div>;
}

function SubmitConfirmModal({ open, count, report, onClose, onSubmit }: { open: boolean; count: number; report: string; onClose: () => void; onSubmit: () => void }) {
  if (!open) return null;
  return <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/20"><div className="w-[360px] rounded border bg-white p-5"><h3 className="font-semibold">Submit {count} expenses to {report}?</h3><div className="mt-4 flex justify-end gap-2"><button onClick={onClose} className="h-9 rounded border px-3 text-[12px]">Cancel</button><button onClick={onSubmit} className="h-9 rounded bg-[#2f78e9] px-3 text-[12px] text-white">Submit</button></div></div></div>;
}

export function ExpensesPage() {
  const db = useDb();
  const navigate = useNavigate();
  const { userId } = useSessionStore();
  const { pushToast, sidebarCollapsed } = useUIStore();
  const sortBy = useExpenseSortStore((state) => state.field);
  const sortDirection = useExpenseSortStore((state) => state.direction);
  const setSortBy = useExpenseSortStore((state) => state.setSort);
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState<TabId>('all');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [dateRange, setDateRange] = useState('All');
  const [categoryFilters, setCategoryFilters] = useState<string[]>([]);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [categoryQuery, setCategoryQuery] = useState('');
  const [categoryMenuPosition, setCategoryMenuPosition] = useState({ top: 0, left: 0, width: 560 });
  const categoryMenuRef = useRef<HTMLDivElement>(null);
  const [viewMenuOpen, setViewMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const [autoscanOpen, setAutoscanOpen] = useState(false);
  const [allMenuOpen, setAllMenuOpen] = useState(false);
  const [allMenuPosition, setAllMenuPosition] = useState({ top: 0, left: 0 });
  const allTabRef = useRef<HTMLButtonElement>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [query] = useState(params.get('query') ?? '');
  const [advancedSearchOpen, setAdvancedSearchOpen] = useState(false);
  const [advancedSearch, setAdvancedSearch] = useState<AdvancedSearchValues>({ scope: 'Expenses', fields: {} });
  const [selected, setSelected] = useState<string[]>([]);
  const [warningId, setWarningId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(params.get('new') === '1');
  useEffect(() => {
    if (params.get('new') === '1') setModalOpen(true);
  }, [params]);
  const [modalTab, setModalTab] = useState<ModalTab>('expense');
  const [form, setForm] = useState<ExpenseForm>(emptyForm);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [railCollapsed, setRailCollapsed] = useState(false);
  const [openExpenseId, setOpenExpenseId] = useState<string | null>(null);
  const [month, setMonth] = useState(new Date(2026, 11, 1));
  const [gpsActive, setGpsActive] = useState(false);
  const [reportAssigned, setReportAssigned] = useState(false);
  const [reportPickerOpen, setReportPickerOpen] = useState(false);
  const [submitConfirmOpen, setSubmitConfirmOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const helpTriggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!Array.isArray(db.expenses)) setLoadError(true);
      setLoading(false);
    }, 320);
    return () => window.clearTimeout(timer);
  }, [db.expenses]);

  useEffect(() => {
    const closeMenus = (event: PointerEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('[data-expense-menu]')) {
        setAllMenuOpen(false);
        setNewMenuOpen(false);
        setViewMenuOpen(false);
        setMoreMenuOpen(false);
        setAutoscanOpen(false);
      }
      if (!target.closest('[data-category-menu]')) setCategoryMenuOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAllMenuOpen(false);
        setNewMenuOpen(false);
        setViewMenuOpen(false);
        setMoreMenuOpen(false);
        setAutoscanOpen(false);
        setCategoryMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', closeMenus);
    window.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeMenus);
      window.removeEventListener('keydown', closeOnEscape);
    };
  }, []);

  const filtered = useMemo(() => {
    const result = db.expenses.filter((expense) => {
      const category = db.categories.find((item) => item.id === expense.category_id)?.name ?? '';
      const text = `${expense.merchant_name} ${expense.expense_number} ${category}`.toLowerCase();
      if (query && !text.includes(query.toLowerCase())) return false;
      if (categoryFilters.length && !categoryFilters.includes(category)) return false;
      if (dateRange === 'Last 30 Days') {
        const limit = new Date();
        limit.setDate(limit.getDate() - 30);
        if (new Date(expense.expense_date) < limit) return false;
      }
      const { scope, fields } = advancedSearch;
      const expenseDate = expense.expense_date;
      const matchesDateRange = (range: string | undefined, date: string) => {
        if (!range) return true;
        const [start, end] = range.split('|');
        return (!start || date >= start) && (!end || date <= end);
      };
      const matchesAmount = (key: string, amount: string) => {
        const min = fields[`${key}Min`];
        const max = fields[`${key}Max`];
        const value = Number(amount);
        return (!min || value >= Number(min)) && (!max || value <= Number(max));
      };
      const branchName = db.branches.find((item) => item.id === expense.branch_id)?.name ?? '';
      const report = db.reports.find((item) => item.id === expense.report_id);
      const trip = db.trips.find((item) => item.id === expense.trip_id) ?? db.trips.find((item) => item.id === report?.trip_id);
      const paymentAccount = db.paymentAccounts.find((item) => item.id === expense.payment_account_id);
      const customer = db.customers.find((item) => item.id === expense.customer_id);
      const project = db.projects.find((item) => item.id === expense.project_id);
      const hasTag = (value: string) => expense.tags?.some((assigned) => {
        const tag = db.tags.find((item) => item.id === assigned.tag_id);
        return tag?.name === value || tag?.options.some((option) => option.id === assigned.option_id && option.name === value);
      }) ?? false;
      if (scope === 'Expenses') {
        if (fields.category && fields.category !== category) return false;
        if (!matchesDateRange(fields.dateRange, expenseDate)) return false;
        if (fields.currency && fields.currency !== expense.currency) return false;
        if (!matchesAmount('totalRange', expense.amount)) return false;
        if (fields.merchant && fields.merchant !== expense.merchant_name) return false;
        if (fields.description && !(expense.description ?? '').toLowerCase().includes(fields.description.toLowerCase())) return false;
        if (fields.customer && fields.customer !== customer?.name) return false;
        if (fields.project && fields.project !== project?.name) return false;
        if (fields.expenseLocation && !branchName.toLowerCase().includes(fields.expenseLocation.toLowerCase())) return false;
        if (fields.location && fields.location !== branchName) return false;
        if (fields.reportName && fields.reportName !== report?.report_name) return false;
        if (fields.tripName && fields.tripName !== trip?.trip_name) return false;
        if (fields.paidThrough && fields.paidThrough !== paymentAccount?.name) return false;
        if (fields.filterBy) {
          const statusByLabel: Record<string, string> = {
            'Unreported Expenses': 'unreported',
            'Unsubmitted Expenses': 'unsubmitted',
            'Awaiting Approval': 'submitted',
            'Approved Expenses': 'approved',
            'Rejected Expenses': 'rejected',
            'Reimbursed Expenses': 'reimbursed',
          };
          const expectedStatus = statusByLabel[fields.filterBy];
          if (expectedStatus && expense.status !== expectedStatus) return false;
          if (fields.filterBy === 'With Receipts' && !expense.documents.length) return false;
          if (fields.filterBy === 'Without Receipts' && expense.documents.length) return false;
        }
        if (fields.violationType === 'Policy Violations' && !expense.violations.length) return false;
        if (fields.violationType === 'Blocking Violations' && !expense.violations.some((item) => item.severity === 'blocking')) return false;
        if (fields.violationType === 'Warning Violations' && !expense.violations.some((item) => item.severity === 'warning')) return false;
        if (fields.violationType === 'No Violations' && expense.violations.length) return false;
        if (fields.accountingTag && !hasTag(fields.accountingTag)) return false;
        if (fields.companyTag && !hasTag(fields.companyTag)) return false;
        if (fields.segment && !hasTag(fields.segment)) return false;
        if (fields.supplierClassification && !hasTag(fields.supplierClassification)) return false;
      } else if (scope === 'Trips') {
        if (fields.tripNumber && !(trip?.trip_number ?? '').toLowerCase().includes(fields.tripNumber.toLowerCase())) return false;
        if (fields.tripName && !(trip?.trip_name ?? '').toLowerCase().includes(fields.tripName.toLowerCase())) return false;
        if (fields.travelType && fields.travelType !== 'All' && fields.travelType.toLowerCase() !== trip?.travel_type) return false;
        if (fields.destinationCity && fields.destinationCity !== trip?.destination_city) return false;
        if (fields.businessPurpose && !(trip?.business_purpose ?? '').toLowerCase().includes(fields.businessPurpose.toLowerCase())) return false;
        if (fields.customer && fields.customer !== db.customers.find((item) => item.id === trip?.customer_id)?.name) return false;
        if (fields.filterBy && fields.filterBy !== 'All' && fields.filterBy.toLowerCase() !== trip?.status) return false;
        if (fields.startDateRange) {
          const [start, end] = fields.startDateRange.split('|');
          if (start && (trip?.start_date ?? '') < start) return false;
          if (end && (trip?.start_date ?? '') > end) return false;
        }
        if (fields.endDateRange) {
          const [start, end] = fields.endDateRange.split('|');
          if (start && (trip?.end_date ?? '') < start) return false;
          if (end && (trip?.end_date ?? '') > end) return false;
        }
      } else if (scope === 'Reports') {
        if (fields.reportNumber && !(report?.report_number ?? '').toLowerCase().includes(fields.reportNumber.toLowerCase())) return false;
        if (fields.reportName && !(report?.report_name ?? '').toLowerCase().includes(fields.reportName.toLowerCase())) return false;
        if (fields.filterBy && fields.filterBy !== 'All' && fields.filterBy.toLowerCase().replace(/ /g, '_') !== report?.status) return false;
        if (fields.project && fields.project !== db.projects.find((item) => item.id === report?.project_id)?.name) return false;
        if (!matchesAmount('totalRange', expense.amount)) return false;
        if (fields.startDateRange) {
          const [start, end] = fields.startDateRange.split('|');
          if (start && (report?.period_start ?? '') < start) return false;
          if (end && (report?.period_start ?? '') > end) return false;
        }
        if (fields.endDateRange) {
          const [start, end] = fields.endDateRange.split('|');
          if (start && (report?.period_end ?? '') < start) return false;
          if (end && (report?.period_end ?? '') > end) return false;
        }
      } else if (scope === 'Advances') {
        const advance = db.advances.find((item) => item.id === expense.advance_id);
        if (fields.filterBy && fields.filterBy !== 'All' && fields.filterBy.toLowerCase().replace(/ /g, '_') !== advance?.status) return false;
        if (fields.reference && !advance?.transactions.some((item) => item.reference?.toLowerCase().includes(fields.reference.toLowerCase()))) return false;
        if (fields.notes && !(advance?.purpose ?? '').toLowerCase().includes(fields.notes.toLowerCase())) return false;
        if (fields.reportName && fields.reportName !== report?.report_name) return false;
        if (fields.tripName && fields.tripName !== trip?.trip_name) return false;
        if (!matchesDateRange(fields.dateRange, advance?.advance_date ?? '')) return false;
        if (!matchesAmount('amountRange', advance?.requested_amount ?? '0')) return false;
      } else {
        const request = db.purchaseRequests.find((item) => item.id === expense.purchase_request_id);
        if (fields.requestNumber && !(request?.pr_number ?? '').toLowerCase().includes(fields.requestNumber.toLowerCase())) return false;
        if (fields.filterBy && fields.filterBy !== 'All' && fields.filterBy.toLowerCase().replace(/ /g, '_') !== request?.status) return false;
        if (fields.location && fields.location !== branchName) return false;
        if (!matchesDateRange(fields.expectedDate, request?.expected_date ?? '')) return false;
      }
      return true;
    });
    return [...result].sort((a, b) => {
      let order = 0;
      if (sortBy === 'Created Time') order = a.created_at.localeCompare(b.created_at);
      else if (sortBy === 'Date') order = a.expense_date.localeCompare(b.expense_date);
      else if (sortBy === 'Merchant') order = a.merchant_name.localeCompare(b.merchant_name);
      else if (sortBy === 'Amount') order = Number(a.amount) - Number(b.amount);
      else if (sortBy === 'Status') order = a.status.localeCompare(b.status);
      else if (sortBy === 'Category') order = (db.categories.find((item) => item.id === a.category_id)?.name ?? '').localeCompare(db.categories.find((item) => item.id === b.category_id)?.name ?? '');
      else order = (db.reports.find((item) => item.id === a.report_id)?.report_name ?? '').localeCompare(db.reports.find((item) => item.id === b.report_id)?.report_name ?? '');
      return sortDirection === 'asc' ? order : -order;
    });
  }, [db.expenses, db.categories, db.reports, db.trips, db.branches, db.paymentAccounts, db.customers, db.projects, db.tags, db.advances, db.purchaseRequests, query, categoryFilters, dateRange, advancedSearch, sortBy, sortDirection]);

  const update = <K extends keyof ExpenseForm>(key: K, value: ExpenseForm[K]) => {
    setDirty(true);
    setForm((current) => ({ ...current, [key]: value }));
  };
  const toggleMenu = (menu: 'all' | 'new' | 'view' | 'more' | 'autoscan') => {
    setAllMenuOpen(menu === 'all' ? !allMenuOpen : false);
    setNewMenuOpen(menu === 'new' ? !newMenuOpen : false);
    setViewMenuOpen(menu === 'view' ? !viewMenuOpen : false);
    setMoreMenuOpen(menu === 'more' ? !moreMenuOpen : false);
    setAutoscanOpen(menu === 'autoscan' ? !autoscanOpen : false);
  };
  const openAllMenu = () => {
    const rect = allTabRef.current?.getBoundingClientRect();
    if (rect) setAllMenuPosition({ top: rect.bottom + 4, left: rect.left });
    toggleMenu('all');
  };
  const openCategoryMenu = () => {
    const rect = categoryMenuRef.current?.getBoundingClientRect();
    if (rect) {
      const width = Math.min(560, window.innerWidth - 32);
      setCategoryMenuPosition({
        top: rect.bottom + 4,
        left: Math.max(16, Math.min(rect.left, window.innerWidth - width - 16)),
        width,
      });
    }
    setCategoryMenuOpen(!categoryMenuOpen);
  };
  const openModal = (next: ModalTab = 'expense', expenseDate?: string) => {
    if (expenseDate) {
      setForm({ ...emptyForm(), expenseDate: displayDate(expenseDate) });
      setDirty(false);
    }
    setModalTab(next); setModalOpen(true); setNewMenuOpen(false); setAllMenuOpen(false);
    setViewMenuOpen(false); setMoreMenuOpen(false); setAutoscanOpen(false); setParams({ new: '1' });
  };
  const cloneExpense = (expense: Expense) => {
    const account = db.paymentAccounts.find((item) => item.id === expense.payment_account_id);
    const branchName = db.branches.find((item) => item.id === expense.branch_id)?.name;
    const selectableLocations = ['[Company Name]', 'Manila', 'Dubai'];
    const paymentMode = account?.type === 'corporate_card'
      ? 'Corporate Card'
      : account?.type === 'personal'
        ? 'Personal'
        : 'Cash';
    setForm({
      ...emptyForm(),
      expenseDate: expense.expense_date,
      merchant: expense.merchant_name,
      category: db.categories.find((item) => item.id === expense.category_id)?.name ?? '',
      amount: expense.amount,
      currency: expense.currency,
      claim: expense.is_reimbursable,
      tax: db.taxes.find((item) => item.id === expense.tax_id)?.name ?? '',
      location: branchName && selectableLocations.includes(branchName) ? branchName : '[Company Name]',
      expenseLocation: branchName && selectableLocations.includes(branchName) ? branchName : '[Company Name]',
      paymentMode,
      description: expense.description ?? '',
      customer: db.customers.find((item) => item.id === expense.customer_id)?.name ?? '',
      billable: expense.is_billable,
      project: db.projects.find((item) => item.id === expense.project_id)?.name ?? '',
      reference: expense.reference_number ?? '',
      accountingTags: 'None',
      segment: 'None',
      supplier: 'None',
      purchaseRequest: db.purchaseRequests.find((item) => item.id === expense.purchase_request_id)?.pr_number ?? '',
    });
    setDirty(false);
    setOpenExpenseId(null);
    openModal('expense');
  };
  const closeModal = () => {
    if (dirty && !window.confirm('Discard unsaved changes?')) return;
    setModalOpen(false); setDirty(false); setParams({});
  };
  const save = async (mode: ModalTab, payload: ModalPayload, andNew = false) => {
    setSaving(true);
    try {
      if (mode === 'expense') {
        await rareApi.createExpense({
          merchant_name: form.merchant || '[Sample Merchant]', amount: form.amount,
          currency: form.currency as Currency,
          category_id: db.categories.find((item) => item.name === form.category)?.id,
          employee_id: userId, branch_id: 'br-rare', expense_date: form.expenseDate,
          payment_account_id: form.paymentMode === 'Corporate Card' ? 'pa-card-4421' : 'pa-personal',
          is_reimbursable: form.claim, description: form.description,
          reference_number: form.reference,
          project_id: db.projects.find((item) => item.name === form.project)?.id,
          customer_id: db.customers.find((item) => item.name === form.customer)?.id,
          is_billable: form.billable,
        });
      } else if (mode === 'per-diem') {
        const start = parseDate(payload.perDiem.start);
        const end = parseDate(payload.perDiem.end);
        if (!start || !end) throw new Error('Invalid date range');
        const cursor = new Date(start);
        while (cursor <= end) {
          await rareApi.createExpense({
            merchant_name: '[Employee Name]', amount: '0', currency: 'AED',
            category_id: db.categories[0]?.id, employee_id: userId, branch_id: 'br-rare',
            expense_date: cursor.toISOString().slice(0, 10), expense_type: 'per_diem',
            payment_account_id: 'pa-personal', is_reimbursable: true,
          });
          cursor.setDate(cursor.getDate() + 1);
        }
      } else {
        for (const row of payload.rows) {
          await rareApi.createExpense({
            merchant_name: row.merchant || '[Sample Merchant]', amount: row.amount,
            currency: row.currency as Currency, category_id: db.categories.find((item) => item.name === row.category)?.id,
            employee_id: userId, branch_id: 'br-rare', expense_date: row.expenseDate,
            payment_account_id: row.paymentMode === 'Corporate Card' ? 'pa-card-4421' : 'pa-personal',
            is_reimbursable: row.reimbursable,
            reference_number: row.reference, description: row.description,
          });
        }
      }
      pushToast(`${mode === 'expense' ? 'Expense' : mode === 'per-diem' ? 'Per diem expenses' : 'Bulk expenses'} saved.`);
      setDirty(false);
      if (andNew) {
        setForm(emptyForm());
        setModalOpen(true);
        setParams({ new: '1' });
      } else {
        setModalOpen(false);
        setParams({});
      }
    } catch {
      pushToast('Could not save expenses.');
    } finally {
      setSaving(false);
    }
  };
  const openHelp = () => {
    helpTriggerRef.current = document.activeElement as HTMLElement;
    setHelpOpen(true);
  };
  const closeHelp = () => {
    setHelpOpen(false);
    window.requestAnimationFrame(() => helpTriggerRef.current?.focus());
  };
  const handleFile = (file?: File) => {
    if (file) pushToast(`Receipt ready: ${file.name}`);
    else fileInputRef.current?.click();
  };
  const handleGPS = () => {
    if (gpsActive) {
      setGpsActive(false);
      setForm((current) => ({ ...current, category: 'Mileage', reference: '12 km' }));
      openModal('expense');
      pushToast('Mileage recorded.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      () => { setGpsActive(true); pushToast('GPS tracking started.'); },
      () => pushToast('Location permission denied.')
    );
  };
  const handleDuplicate = async (expense: Expense) => {
    await rareApi.createExpense({
      merchant_name: expense.merchant_name, amount: expense.amount, currency: expense.currency,
      category_id: expense.category_id ?? undefined, employee_id: userId, branch_id: expense.branch_id,
      expense_date: expense.expense_date, payment_account_id: expense.payment_account_id,
      is_reimbursable: expense.is_reimbursable,
    });
    pushToast('Expense duplicated.');
  };
  const openReport = (id: string) => window.open(`/reports/${id}`, '_blank', 'noopener,noreferrer');
  const toggleAll = () => setSelected(selected.length === filtered.length ? [] : filtered.map((item) => item.id));
  const toggleSelected = (id: string) => setSelected((items) => items.includes(id) ? items.filter((item) => item !== id) : [...items, id]);
  const emptyMessage: Record<Exclude<TabId, 'all' | 'unreported'>, string> = {
    expired: "You don't have any expired expenses",
    uncategorized: "You don't have any uncategorized expenses",
    archived: "You don't have any archived expenses",
    policy: "You don't have any expenses with policy violations.",
  };
  const openExpense = db.expenses.find((item) => item.id === openExpenseId) ?? null;
  const expenseTabs: { id: Exclude<TabId, 'unreported'>; label: string }[] = [
    { id: 'all', label: 'All Expenses' },
    { id: 'expired', label: 'Expired Expenses' },
    { id: 'uncategorized', label: 'Uncategorized Expenses' },
    { id: 'archived', label: 'Archived Expenses' },
    { id: 'policy', label: 'Policy Violated Expenses' },
  ];
  const activeExpenseTabLabel = expenseTabs.find((item) => item.id === tab)?.label ?? 'All Expenses';
  const exportRows: ExpenseExportRow[] = filtered.map((expense) => ({
    expenseDetails: `${displayDate(expense.expense_date)} · ${db.categories.find((item) => item.id === expense.category_id)?.name ?? 'Uncategorized'}`,
    merchant: expense.merchant_name,
    amount: `${expense.currency} ${formatAmount(expense.amount)}`,
    reportName: db.reports.find((item) => item.id === expense.report_id)?.report_name ?? 'Unreported',
    status: expense.status.toUpperCase(),
  }));
  const openExportPage = () => {
    setMoreMenuOpen(false);
    navigate('/expenses/export', { state: { rows: exportRows } });
  };

  return (
    <div
      className={`min-h-[calc(100vh-80px)] bg-white text-[#303030] ${openExpense ? '-mt-8 min-h-[calc(100vh-56px)]' : ''}`}
      style={openExpense ? {
        width: `calc(100vw - ${sidebarCollapsed ? '68px' : '244px'})`,
        maxWidth: 'none',
        position: 'relative',
        left: '50%',
        transform: 'translateX(-50%)',
      } : undefined}
    >
      <input ref={fileInputRef} type="file" className="hidden" onChange={(event) => handleFile(event.target.files?.[0])} />
      {viewMode === 'list' && !openExpense && <div className="mb-5 flex flex-wrap items-end justify-between gap-4 border-b border-[#e5e5e5] pb-4">
        <div>
          <div className="flex items-baseline gap-3">
            <h1 className="text-[52px] font-bold leading-none tracking-[-0.06em] text-black"><RevealText text="Expenses." mode="word" stagger={40} /></h1>
            <span className="font-mono text-[11px] tracking-[0.12em] text-[#737373]">({db.expenses.length})</span>
          </div>
          <p className="mt-2 text-[13px] text-[#737373]">Track receipts, mileage, per diem, and itemized claims synced across Zoho Expense organizations.</p>
        </div>
      </div>}
      {!openExpense && <div className="flex min-h-12 flex-wrap items-center justify-between gap-2 border-b border-[#e5e5e5]">
        <div className="flex min-w-0 flex-1 overflow-x-auto">
          <button onClick={() => { setTab('unreported'); setAllMenuOpen(false); setNewMenuOpen(false); setViewMenuOpen(false); setMoreMenuOpen(false); setAutoscanOpen(false); }} className={`relative flex shrink-0 items-center px-3 text-[13px] ${tab === 'unreported' ? 'border-b-2 border-[#2f78e9] text-[#2f78e9]' : ''}`}>Unreported Expenses</button>
          <div className={`relative flex h-full items-center ${tab !== 'unreported' ? 'border-b-2 border-[#2f78e9] text-[#2f78e9]' : ''}`} data-expense-menu>
            <button ref={allTabRef} onClick={openAllMenu} aria-label={`${activeExpenseTabLabel} dropdown`} title={`${activeExpenseTabLabel} dropdown`} className="mr-3 flex h-full items-center gap-1 px-3 text-[13px]">{activeExpenseTabLabel}<ChevronDown className="h-3.5 w-3.5 shrink-0" /></button>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 px-3">
          {viewMode !== 'calendar' && <button style={{ order: viewMode === 'receipt' ? 2 : 1 }} aria-label="Filter" title="Filter" onClick={() => { setFilterOpen(!filterOpen); setAllMenuOpen(false); setNewMenuOpen(false); setViewMenuOpen(false); setMoreMenuOpen(false); }} className="flex h-9 w-9 items-center justify-center rounded-[4px] border border-[#d8dce7] bg-white hover:bg-[#f9fafb]"><Filter className="h-4 w-4" /></button>}
          <div style={{ order: viewMode === 'receipt' ? 3 : viewMode === 'calendar' ? 2 : 2 }} className="relative" data-expense-menu>
            <button aria-label="View options" title="View options" onClick={() => toggleMenu('view')} className="flex h-9 items-center gap-1 rounded-[4px] border border-[#d8dce7] bg-white px-2 hover:bg-[#f9fafb]">{viewMode === 'receipt' ? <ReceiptText className="h-4 w-4 text-[#3b82f6]" /> : viewMode === 'calendar' ? <CalendarDays className="h-4 w-4 text-[#303846]" /> : <List className="h-4 w-4 text-[#303846]" />}<ChevronDown className="h-3 w-3" /></button>
            {viewMenuOpen && <div className="absolute right-0 top-10 z-20 w-40 rounded border bg-white p-1 shadow">
              {(['list', 'receipt', 'calendar'] as ViewMode[]).map((mode) => <button key={mode} onClick={() => { setViewMode(mode); setViewMenuOpen(false); }} className={`flex w-full items-center gap-2 rounded p-2 text-left text-[12px] ${viewMode === mode ? 'bg-[#f0f1f5]' : 'hover:bg-[#f4f4f4]'}`}>
                {mode === 'list' ? <List className={`h-4 w-4 ${viewMode === mode ? 'text-[#3b82f6]' : 'text-[#8290a5]'}`} /> : mode === 'receipt' ? <ReceiptText className={`h-4 w-4 ${viewMode === mode ? 'text-[#3b82f6]' : 'text-[#8290a5]'}`} /> : <CalendarDays className={`h-4 w-4 ${viewMode === mode ? 'text-[#3b82f6]' : 'text-[#8290a5]'}`} />}
                {mode === 'list' ? 'List View' : mode === 'receipt' ? 'Receipt View' : 'Calendar View'}
              </button>)}
            </div>}
          </div>
          <div style={{ order: viewMode === 'receipt' ? 4 : viewMode === 'calendar' ? 3 : 3 }}>
            <SortDropdown
              open={moreMenuOpen}
              onToggle={() => toggleMenu('more')}
              field={sortBy}
              direction={sortDirection}
              onSort={(field) => { setSortBy(field); setMoreMenuOpen(false); }}
              onRefresh={() => { setMoreMenuOpen(false); setLoading(true); window.setTimeout(() => setLoading(false), 320); pushToast('List refreshed.'); }}
              onImport={() => { setMoreMenuOpen(false); navigate('/expenses/import'); }}
              onExport={openExportPage}
            />
          </div>
          <div style={{ order: viewMode === 'receipt' || viewMode === 'calendar' ? 1 : 4 }} className="relative flex" data-expense-menu>
            <button onClick={() => openModal('expense')} className="h-9 rounded-l-[4px] bg-[#3b82f6] px-4 text-[13px] font-medium text-white hover:bg-[#2563eb]"><Plus className="mr-1 inline h-4 w-4" />New Expense</button>
            <button onClick={() => toggleMenu('new')} aria-label="New expense menu" title="New expense menu" className="h-9 rounded-r-[4px] border-l border-white/30 bg-[#3b82f6] px-2 text-white hover:bg-[#2563eb]"><ChevronDown className="h-4 w-4" /></button>
            {newMenuOpen && <div className="absolute right-0 top-10 z-30 w-44 rounded border bg-white p-1.5 shadow">
              <p className="px-2 py-1 text-[10px] font-semibold tracking-wide text-[#637381]">AUTOSCAN RECEIPTS</p>
              <button onClick={() => handleFile()} className="flex w-full items-center gap-2 p-2 text-left text-[12px] hover:bg-[#f4f4f4]"><Upload className="h-4 w-4 text-[#8290a5]" />From Computer</button>
              <button onClick={() => pushToast('Cloud picker opened.')} className="flex w-full items-center gap-2 p-2 text-left text-[12px] hover:bg-[#f4f4f4]"><Cloud className="h-4 w-4 text-[#8290a5]" />From Cloud</button>
              <div className="my-1 border-t" />
              <button onClick={() => openModal('expense')} className="flex w-full items-center gap-2 rounded bg-[#f0f1f5] p-2 text-left text-[12px] hover:bg-[#e8eaf0]"><ReceiptText className="h-4 w-4 text-[#8290a5]" />Add Expense</button>
              <button onClick={() => openModal('per-diem')} className="flex w-full items-center gap-2 p-2 text-left text-[12px] hover:bg-[#f4f4f4]"><CalendarDays className="h-4 w-4 text-[#8290a5]" />Add Per Diem</button>
              <button onClick={() => openModal('bulk')} className="flex w-full items-center gap-2 p-2 text-left text-[12px] hover:bg-[#f4f4f4]"><Table2 className="h-4 w-4 text-[#8290a5]" />Bulk Add Expenses</button>
              <button onClick={() => openModal('cards')} className="flex w-full items-center gap-2 p-2 text-left text-[12px] hover:bg-[#f4f4f4]"><CreditCard className="h-4 w-4 text-[#8290a5]" />From Cards</button>
            </div>}
          </div>
        </div>
      </div>}
      {filterOpen && !openExpense && (
        <div className="flex min-h-12 flex-wrap items-center gap-3 border-b border-[#e5e5e5] py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#111] text-white"><Filter className="h-4 w-4" /></div>
          <label className="flex items-center gap-2 rounded-full bg-[#f4f4f4] px-3 py-1.5 text-[12px]">
            Date Range
            <select value={dateRange} onChange={(event) => setDateRange(event.target.value)} className="bg-transparent outline-none">
              <option>All</option><option>Last 30 Days</option><option>This Year</option>
            </select>
          </label>
          <div ref={categoryMenuRef} className="relative" data-category-menu>
            <button
              onClick={openCategoryMenu}
              className="flex items-center gap-2 rounded-full bg-[#f4f4f4] px-3 py-1.5 text-[12px]"
            >
              Category <span className={categoryFilters.length ? 'text-[#2f78e9]' : 'text-[#637381]'}>
                {categoryFilters.length ? `${categoryFilters.length} selected` : 'Select'}
              </span>
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${categoryMenuOpen ? 'rotate-180' : ''}`} />
            </button>
          </div>
          <button aria-label="Close filter" title="Close filter" onClick={() => { setFilterOpen(false); setCategoryMenuOpen(false); }} className="ml-auto"><X className="h-4 w-4" /></button>
        </div>
      )}
      {openExpense ? (
        <ExpenseSplitView
          expense={openExpense}
          expenses={filtered}
          db={db}
          onSelectExpense={setOpenExpenseId}
          onClose={() => setOpenExpenseId(null)}
          onClone={cloneExpense}
          onOpenReport={openReport}
          selected={selected}
          onToggleSelected={toggleSelected}
          onNewExpense={() => openModal('expense')}
          onAddReceipt={() => handleFile()}
          sortOpen={moreMenuOpen}
          sortBy={sortBy}
          sortDirection={sortDirection}
          onToggleSort={() => toggleMenu('more')}
          onSort={(field) => { setSortBy(field); setMoreMenuOpen(false); }}
          onRefresh={() => { setMoreMenuOpen(false); setLoading(true); window.setTimeout(() => setLoading(false), 320); pushToast('List refreshed.'); }}
          onImport={() => { setMoreMenuOpen(false); navigate('/expenses/import'); }}
          onExport={openExportPage}
          onDuplicate={(item) => { void handleDuplicate(item); }}
          onWarning={(id) => setWarningId(warningId === id ? null : id)}
          warningId={warningId}
        />
      ) : loading ? <div className="p-8"><div className="h-8 w-full animate-pulse rounded bg-[#f1f1f1]" /><div className="mt-4 h-64 w-full animate-pulse rounded bg-[#f6f6f6]" /></div> : loadError ? <div className="flex min-h-[500px] flex-col items-center justify-center"><TriangleAlert className="h-8 w-8 text-[#d92d20]" /><p className="mt-3">Unable to load expenses.</p><button onClick={() => { setLoadError(false); setLoading(true); window.setTimeout(() => setLoading(false), 320); }} className="mt-3 rounded border px-3 py-2 text-[12px]">Retry</button></div> : tab === 'unreported' ? (
        <div className="mx-auto max-w-[900px] px-6 py-12">
          <DropZone onFile={(file) => pushToast(`Receipt ready: ${file.name}`)} />
          <div className="mt-5 flex justify-center gap-2"><div className="relative flex" data-expense-menu><button onClick={() => handleFile()} className="h-9 rounded-l border px-4 text-[13px]">Autoscan Receipts</button><button onClick={() => toggleMenu('autoscan')} aria-label="Autoscan receipts menu" title="Autoscan receipts menu" className="h-9 rounded-r border-l-0 border px-2"><ChevronDown className="h-4 w-4" /></button>{autoscanOpen && <div className="absolute left-0 top-10 z-20 w-44 rounded border bg-white p-1 shadow"><button onClick={() => handleFile()} className="w-full p-2 text-left text-[12px] hover:bg-[#f4f4f4]">From Computer</button><button onClick={() => pushToast('Cloud picker opened.')} className="w-full p-2 text-left text-[12px] hover:bg-[#f4f4f4]">From Cloud</button></div>}</div><button onClick={() => openModal('expense')} className="h-9 rounded border px-4 text-[13px]"><Plus className="mr-1 inline h-4 w-4" />New Expense</button></div>
          <button onClick={openHelp} className="mx-auto mt-8 block text-[13px] text-[#2f78e9]">Learn more about Expenses <ArrowRight className="inline h-4 w-4" /></button>
        </div>
      ) : tab === 'all' ? (
        <div className="pt-4">
          {viewMode === 'list' && (
            <ExpenseTable expenses={filtered} db={db} selected={selected} onToggle={toggleSelected} onToggleAll={toggleAll} onDuplicate={(expense) => void handleDuplicate(expense)} onWarning={(id) => setWarningId(warningId === id ? null : id)} warningId={warningId} onOpenExpense={setOpenExpenseId} onOpenReport={openReport} onOpenAdvancedSearch={() => setAdvancedSearchOpen(true)} sortBy={sortBy} sortDirection={sortDirection} />
          )}
          {viewMode === 'receipt' && (
            <ReceiptView
              expenses={filtered}
              db={db}
              selected={selected}
              onToggle={toggleSelected}
              onOpenExpense={setOpenExpenseId}
              onOpenReport={openReport}
              onFile={handleFile}
            />
          )}
          {viewMode === 'calendar' && <CalendarView expenses={filtered} month={month} setMonth={setMonth} onAddExpense={(date) => openModal('expense', date)} phpRateToBase={Number(db.currencies.find((rate) => rate.code === 'PHP')?.rate_to_base)} />}
        </div>
      ) : <EmptyIllustration message={emptyMessage[tab]} />}
      {!openExpense && <RightRail collapsed={railCollapsed} setCollapsed={setRailCollapsed} onHelp={openHelp} overlayOpen={helpOpen} />}
      <ExpenseModal open={modalOpen} tab={modalTab} setTab={setModalTab} onClose={closeModal} form={form} update={update} db={db} saving={saving} onSave={(mode, payload) => void save(mode, payload)} onSaveAndNew={() => void save('expense', { perDiem: { travelLocation: '', location: '', start: '', end: '' }, rows: [] }, true)} onDirty={() => setDirty(true)} onFile={() => handleFile()} onToast={pushToast} onHelp={openHelp} />
      <AdvancedSearchModal open={advancedSearchOpen} db={db} initialValues={advancedSearch} onClose={() => setAdvancedSearchOpen(false)} onSearch={(values) => { setAdvancedSearch(values); setAdvancedSearchOpen(false); }} />
      <GetStartedOverlay open={helpOpen} onClose={closeHelp} onOpenModal={openModal} onFile={() => handleFile()} onToast={pushToast} onGPS={handleGPS} onReportPicker={() => setReportPickerOpen(true)} onSubmitConfirm={() => setSubmitConfirmOpen(true)} reportAssigned={reportAssigned} gpsActive={gpsActive} />
      <ReportPickerModal open={reportPickerOpen} reports={db.reports} onClose={() => setReportPickerOpen(false)} onSelect={() => { setReportAssigned(true); setReportPickerOpen(false); pushToast('Expenses assigned to report.'); }} />
      <SubmitConfirmModal open={submitConfirmOpen} count={selected.length || 0} report="ER-00000" onClose={() => setSubmitConfirmOpen(false)} onSubmit={() => { setSubmitConfirmOpen(false); pushToast('Expenses submitted.'); }} />
      {allMenuOpen && createPortal(
        <div data-expense-menu className="fixed z-[70] w-48 rounded border bg-white p-1 shadow" style={{ top: allMenuPosition.top, left: allMenuPosition.left }}>
          {expenseTabs.map((item) => (
            <button key={item.id} onClick={() => { setTab(item.id); setAllMenuOpen(false); }} className={`w-full rounded p-2 text-left text-[12px] ${item.id === tab ? 'bg-[#f0f1f5]' : 'hover:bg-[#f4f4f4]'}`}>
              {item.label}
            </button>
          ))}
        </div>,
        document.body
      )}
      {categoryMenuOpen && createPortal(
        <div
          data-category-menu
          className="fixed z-[70] rounded border border-[#d8d8d8] bg-white p-2 shadow-[0_8px_24px_rgba(0,0,0,0.12)]"
          style={{ top: categoryMenuPosition.top, left: categoryMenuPosition.left, width: categoryMenuPosition.width }}
        >
          <div className="relative mb-2">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#637381]" />
            <input
              autoFocus
              value={categoryQuery}
              onChange={(event) => setCategoryQuery(event.target.value)}
              placeholder="Search"
              className="h-9 w-full rounded border border-[#d8d8d8] pl-9 pr-3 text-[13px] outline-none focus:border-[#2f78e9]"
            />
          </div>
          <div className="max-h-[310px] overflow-y-auto">
            {db.categories
              .filter((item) => item.name.toLowerCase().includes(categoryQuery.toLowerCase()))
              .map((item) => {
                const selected = categoryFilters.includes(item.name);
                return (
                  <button
                    key={item.id}
                    onClick={() => setCategoryFilters((current) =>
                      current.includes(item.name)
                        ? current.filter((name) => name !== item.name)
                        : [...current, item.name]
                    )}
                    className={`flex w-full items-center gap-3 rounded px-3 py-2 text-left text-[13px] ${selected ? 'bg-[#2f78e9] text-white' : 'hover:bg-[#f4f4f4]'}`}
                  >
                    <span className={`flex h-4 w-4 items-center justify-center rounded border ${selected ? 'border-white bg-white text-[#2f78e9]' : 'border-[#b8b8b8]'}`}>
                      {selected && <Check className="h-3 w-3" />}
                    </span>
                    {item.name}
                  </button>
                );
              })}
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}
