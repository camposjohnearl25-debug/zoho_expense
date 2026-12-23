import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Check, ChevronDown, CircleHelp, FileImage, FileText, LockKeyhole, Search, Upload, X,
} from 'lucide-react';
import { rareApi } from '@/src/api';
import { useDb } from '@/src/hooks/useDbData';
import { useSessionStore } from '@/src/store/session';
import { useExpenseSortStore } from '@/src/store/expenseSort';
import { useUIStore } from '@/src/store/ui';
import { formatAmount } from '@/src/lib/money';
import { mutateDb } from '@/src/api/mock/db';
import type { Currency, Expense, ExpenseStatus } from '@/src/types';

export interface ExpenseExportRow {
  expenseDetails: string;
  merchant: string;
  amount: string;
  reportName: string;
  status: string;
}

const buttonBase = 'inline-flex h-9 items-center justify-center rounded-[4px] border px-3 text-[13px] transition-colors disabled:cursor-not-allowed disabled:opacity-50';

export function StepIndicator({ current }: { current: number }) {
  const steps = ['Select file', 'Map fields', 'Finish Import'];
  return (
    <div className="mx-auto flex w-fit max-w-full items-center justify-center gap-2 sm:gap-4">
      {steps.map((step, index) => {
        const number = index + 1;
        const active = number === current;
        const complete = number < current;
        return (
          <div className="flex items-center gap-2 sm:gap-4" key={step}>
            <div className="flex items-center gap-2">
              <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[14px] ${active || complete ? 'bg-[#3b82f6] text-white' : 'bg-[#edf1fb] text-[#718096]'}`}>
                {complete ? <Check className="h-4 w-4" /> : number}
              </span>
              <span className={`whitespace-nowrap text-[13px] ${active ? 'font-medium text-[#1f2937]' : complete ? 'text-[#3b82f6]' : 'text-[#718096]'}`}>{step}</span>
            </div>
            {index < steps.length - 1 && <span className="h-px w-5 shrink-0 bg-[#d1d5db] sm:w-10" />}
          </div>
        );
      })}
    </div>
  );
}

interface ParsedFile {
  name: string;
  headers: string[];
  rows: string[][];
}

const encodings = [
  { label: 'UTF-8 (Unicode)', value: 'utf-8' },
  { label: 'UTF-16 (Unicode)', value: 'utf-16le' },
  { label: 'ISO-8859-1', value: 'iso-8859-1' },
  { label: 'ISO-8859-2', value: 'iso-8859-2' },
  { label: 'ISO-8859-9 (Turkish)', value: 'iso-8859-9' },
  { label: 'GB2312 (Simplified Chinese)', value: 'gbk' },
  { label: 'Big5 (Traditional Chinese)', value: 'big5' },
  { label: 'Western European (Windows-1252)', value: 'windows-1252' },
];

function EncodingSelector({ value, onChange }: { value: string; onChange: (encoding: string) => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selectorRef = useRef<HTMLDivElement>(null);
  const selected = encodings.find((encoding) => encoding.value === value) ?? encodings[0];
  const filtered = encodings.filter((encoding) => encoding.label.toLowerCase().includes(query.toLowerCase()));

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!selectorRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={selectorRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => { setOpen((current) => !current); setQuery(''); }}
        className={`flex h-10 w-full items-center justify-between rounded-[4px] border bg-white px-3 text-left text-[13px] text-[#303846] ${open ? 'border-[#6b9cff]' : 'border-[#d8dce7]'}`}
      >
        {selected.label}
        <ChevronDown className={`h-4 w-4 text-[#718096] transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="absolute bottom-[calc(100%+4px)] left-0 z-30 w-full min-w-[255px] rounded-[6px] border border-[#d8dce7] bg-white p-2 shadow-[0_3px_12px_rgba(15,23,42,0.18)]">
          <label className="flex h-9 items-center gap-1.5 rounded-[4px] border border-[#6b9cff] bg-[#f7f8ff] px-2 text-[#aeb9d0]">
            <Search className="h-4 w-4 shrink-0" />
            <input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search"
              aria-label="Search character encodings"
              className="h-full min-w-0 flex-1 bg-transparent text-[14px] text-[#303846] outline-none focus-visible:outline-none placeholder:text-[#b8c2d6]"
            />
          </label>
          <div role="listbox" aria-label="Character encodings" className="mt-1 max-h-[245px] overflow-y-auto">
            {filtered.map((encoding) => (
              <button
                type="button"
                role="option"
                aria-selected={encoding.value === value}
                key={encoding.value}
                onClick={() => { onChange(encoding.value); setOpen(false); setQuery(''); }}
                className={`flex min-h-[35px] w-full items-center rounded-[4px] px-2 text-left text-[14px] ${encoding.value === value ? 'bg-[#1f6fe5] text-white' : 'text-[#303846] hover:bg-[#eef2ff]'}`}
              >
                {encoding.label}
              </button>
            ))}
            {!filtered.length && <p className="px-2 py-3 text-[12px] text-[#718096]">No encodings found.</p>}
          </div>
        </div>
      )}
    </div>
  );
}

const importFields = ['Date', 'Merchant', 'Amount', 'Category', 'Report Name', 'Status'];

function parseDelimitedText(text: string, delimiter: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === '"') {
      if (quoted && text[index + 1] === '"') {
        cell += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (character === delimiter && !quoted) {
      row.push(cell);
      cell = '';
    } else if ((character === '\n' || character === '\r') && !quoted) {
      if (character === '\r' && text[index + 1] === '\n') index += 1;
      row.push(cell);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += character;
    }
  }
  row.push(cell);
  if (row.some((value) => value.trim())) rows.push(row);
  return rows;
}

function fieldGuess(header: string): string {
  const normalized = header.trim().toLowerCase().replace(/[_-]/g, ' ');
  if (/^(date|expense date|transaction date)$/.test(normalized)) return 'Date';
  if (/^(merchant|merchant name|vendor)$/.test(normalized)) return 'Merchant';
  if (/^(amount|total|expense amount)$/.test(normalized)) return 'Amount';
  if (/^(category|expense category)$/.test(normalized)) return 'Category';
  if (/^(report|report name)$/.test(normalized)) return 'Report Name';
  if (/^status$/.test(normalized)) return 'Status';
  return '';
}

function normalizeImportDate(value: string): string | null {
  const trimmed = value.trim();
  const iso = trimmed.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  const dayFirst = trimmed.match(/^(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})$/);
  let year: number;
  let month: number;
  let day: number;
  if (iso) {
    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);
  } else if (dayFirst) {
    day = Number(dayFirst[1]);
    month = Number(dayFirst[2]);
    year = Number(dayFirst[3]);
  } else {
    const parsed = new Date(trimmed);
    if (Number.isNaN(parsed.getTime())) return null;
    return parsed.toISOString().slice(0, 10);
  }
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date.toISOString().slice(0, 10);
}

function xmlEscape(value: string) {
  return value.replace(/[<>&'"]/g, (character) => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;',
  }[character] ?? character));
}

function csvEscape(value: string) {
  return `"${value.replace(/"/g, '""')}"`;
}

function makeXlsx(rows: string[][]): Blob {
  const encoder = new TextEncoder();
  const worksheetRows = rows.map((row, rowIndex) => {
    const cells = row.map((value, columnIndex) => {
      const cellRef = `${String.fromCharCode(65 + columnIndex)}${rowIndex + 1}`;
      return `<c r="${cellRef}" t="inlineStr"><is><t>${xmlEscape(value)}</t></is></c>`;
    }).join('');
    return `<row r="${rowIndex + 1}">${cells}</row>`;
  }).join('');
  const files = [
    ['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
    ['xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Expenses" sheetId="1" r:id="rId1"/></sheets></workbook>'],
    ['xl/_rels/workbook.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'],
    ['xl/worksheets/sheet1.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${worksheetRows}</sheetData></worksheet>`],
  ].map(([name, content]) => ({ name, nameBytes: encoder.encode(name), bytes: encoder.encode(content) }));
  const crc32 = (bytes: Uint8Array) => {
    let crc = 0xffffffff;
    for (const byte of bytes) {
      crc ^= byte;
      for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
    }
    return (crc ^ 0xffffffff) >>> 0;
  };
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;
  for (const file of files) {
    const checksum = crc32(file.bytes);
    const local = new Uint8Array(30 + file.nameBytes.length);
    const localView = new DataView(local.buffer);
    localView.setUint32(0, 0x04034b50, true);
    localView.setUint16(4, 20, true);
    localView.setUint32(14, checksum, true);
    localView.setUint32(18, file.bytes.length, true);
    localView.setUint32(22, file.bytes.length, true);
    localView.setUint16(26, file.nameBytes.length, true);
    local.set(file.nameBytes, 30);
    localParts.push(local, file.bytes);
    const central = new Uint8Array(46 + file.nameBytes.length);
    const centralView = new DataView(central.buffer);
    centralView.setUint32(0, 0x02014b50, true);
    centralView.setUint16(4, 20, true);
    centralView.setUint16(6, 20, true);
    centralView.setUint32(16, checksum, true);
    centralView.setUint32(20, file.bytes.length, true);
    centralView.setUint32(24, file.bytes.length, true);
    centralView.setUint16(28, file.nameBytes.length, true);
    centralView.setUint32(42, offset, true);
    central.set(file.nameBytes, 46);
    centralParts.push(central);
    offset += local.length + file.bytes.length;
  }
  const centralSize = centralParts.reduce((total, part) => total + part.length, 0);
  const end = new Uint8Array(22);
  const endView = new DataView(end.buffer);
  endView.setUint32(0, 0x06054b50, true);
  endView.setUint16(8, files.length, true);
  endView.setUint16(10, files.length, true);
  endView.setUint32(12, centralSize, true);
  endView.setUint32(16, offset, true);
  const zipParts = [...localParts, ...centralParts, end];
  const zipBytes = new Uint8Array(zipParts.reduce((total, part) => total + part.length, 0));
  let zipOffset = 0;
  for (const part of zipParts) {
    zipBytes.set(part, zipOffset);
    zipOffset += part.length;
  }
  return new Blob([zipBytes.buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function ImportPage() {
  const navigate = useNavigate();
  const db = useDb();
  const { userId } = useSessionStore();
  const { pushToast } = useUIStore();
  const inputRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(1);
  const [file, setFile] = useState<ParsedFile | null>(null);
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [fieldMap, setFieldMap] = useState<Record<string, string>>({});
  const [characterEncoding, setCharacterEncoding] = useState('utf-8');
  const [error, setError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [importing, setImporting] = useState(false);
  const [finished, setFinished] = useState(false);

  const selectFile = async (selectedFile?: File, encoding = characterEncoding) => {
    if (!selectedFile) return;
    if (!/\.(csv|tsv)$/i.test(selectedFile.name)) {
      setError('Please choose a CSV or TSV file.');
      setFile(null);
      setSourceFile(null);
      return;
    }
    try {
      const text = new TextDecoder(encoding).decode(await selectedFile.arrayBuffer());
      const rows = parseDelimitedText(text, /\.tsv$/i.test(selectedFile.name) ? '\t' : ',');
      if (rows.length < 2 || rows[0].length < 2) {
        setError('The selected file must include a header row and at least one expense.');
        setFile(null);
        setSourceFile(null);
        return;
      }
      const headers = rows[0].map((header) => header.trim());
      setFile({ name: selectedFile.name, headers, rows: rows.slice(1) });
      setSourceFile(selectedFile);
      setFieldMap(Object.fromEntries(headers.map((header, index) => [String(index), fieldGuess(header)])));
      setError('');
    } catch {
      setError(`The selected file could not be read using ${encodings.find((item) => item.value === encoding)?.label ?? encoding}.`);
      setFile(null);
      setSourceFile(null);
    }
  };

  const updateMap = (columnIndex: number, field: string) => {
    setFieldMap((current) => {
      const next = Object.fromEntries(Object.entries(current).map(([key, value]) => [key, value === field && field ? '' : value]));
      next[String(columnIndex)] = field;
      return next;
    });
  };
  const mappedColumns = Object.entries(fieldMap).reduce<Record<string, number>>((result, [index, field]) => {
    if (field) result[field] = Number(index);
    return result;
  }, {});
  const missingRequired = ['Date', 'Merchant', 'Amount'].filter((field) => mappedColumns[field] === undefined);
  const rowsToImport = file?.rows ?? [];

  const importExpenses = async () => {
    if (!file || missingRequired.length) return;
    setImporting(true);
    setError('');
    let imported = 0;
    try {
      const preparedRows = rowsToImport.map((row, index) => {
        const value = (field: string) => row[mappedColumns[field]]?.trim() ?? '';
        const amountText = value('Amount');
        const amount = Number(amountText.replace(/[^0-9.-]/g, ''));
        const date = normalizeImportDate(value('Date'));
        if (!value('Merchant') || !Number.isFinite(amount) || amount <= 0 || !date) {
          throw new Error(`Row ${index + 2} has an invalid date, merchant, or amount.`);
        }
        const category = db.categories.find((item) => item.name.toLowerCase() === value('Category').toLowerCase());
        const report = db.reports.find((item) => item.report_name.toLowerCase() === value('Report Name').toLowerCase());
        const currencyText = amountText.match(/PHP|Rs\.?|AED|USD|EUR|GBP|SAR|SGD|INR/i)?.[0]?.toUpperCase();
        const supportedCurrencies: Currency[] = ['PHP', 'AED', 'USD', 'EUR', 'GBP', 'SAR', 'SGD', 'INR'];
        const currency: Currency = currencyText === 'RS' || currencyText === 'RS.'
          ? 'INR'
          : supportedCurrencies.find((code) => code === currencyText) ?? 'PHP';
        return { value, amount, date, category, report, currency };
      });
      for (const { value, amount, date, category, report, currency } of preparedRows) {
        const created = await rareApi.createExpense({
          merchant_name: value('Merchant'),
          amount: String(amount),
          currency,
          employee_id: userId,
          branch_id: db.employees.find((employee) => employee.id === userId)?.branch_id ?? 'br-rare',
          expense_date: date,
          category_id: category?.id,
          report_id: report?.id,
        });
        const requestedStatus = value('Status').toLowerCase().replace(/ /g, '_') as ExpenseStatus;
        if (value('Status') && ['unreported', 'unsubmitted', 'submitted', 'approved', 'rejected', 'reimbursed'].includes(requestedStatus)) {
          mutateDb((database) => {
            const expense = database.expenses.find((item) => item.id === created.id);
            if (expense) expense.status = requestedStatus;
          });
        }
        imported += 1;
      }
      setFinished(true);
      pushToast(`${imported} expense${imported === 1 ? '' : 's'} imported.`);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Expenses could not be imported.');
    } finally {
      setImporting(false);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    void selectFile(event.dataTransfer.files[0]);
  };
  const onFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    void selectFile(event.target.files?.[0]);
    event.target.value = '';
  };

  const downloadSample = () => {
    const sample = 'Date,Merchant,Amount,Category,Report Name,Status\r\n2026-06-16,Grab Philippines Inc.,419,Travel Expense - IT,,unreported\r\n';
    downloadBlob(new Blob([sample], { type: 'text/csv;charset=utf-8' }), 'expense-import-sample.csv');
  };

  return (
    <main className="min-h-[calc(100vh-56px)] bg-white px-4 py-5 text-[#1f2937] sm:px-8">
      <h1 className="text-center text-[20px] font-medium">Import Expenses</h1>
      <div className="mt-5"><StepIndicator current={step} /></div>
      <section className="mx-auto mt-10 w-full max-w-[825px]">
        {step === 1 && !finished && (
          <>
            <div
              onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={`relative flex min-h-[295px] flex-col items-center justify-center overflow-hidden rounded-[6px] border-2 border-dashed px-4 py-8 text-center transition-colors ${dragging ? 'border-[#3b82f6] bg-[#f0f7ff]' : 'border-[#d7dff4] bg-[#fbfdff]'}`}
            >
              <div aria-hidden className="pointer-events-none absolute inset-0 grid grid-cols-5 content-between items-center justify-items-center px-5 py-4 text-[#edf1f8]">
                {[FileImage, FileText, Upload, FileText, FileImage, FileText, FileImage, FileText, FileText, FileImage].map((Icon, index) => <Icon key={index} className="h-6 w-6 opacity-70" strokeWidth={1} />)}
              </div>
              <div className="relative z-10 flex h-[68px] w-[68px] items-center justify-center rounded-full bg-white text-[#3b82f6] shadow-[0_1px_5px_rgba(30,64,175,0.12)]">
                <Upload className="h-7 w-7" />
              </div>
              <p className="relative z-10 mt-4 text-[15px] font-semibold">Drag and drop file to import</p>
              <p className="relative z-10 mt-1 text-[14px]">( or )</p>
              <button type="button" onClick={() => inputRef.current?.click()} className="relative z-10 mt-2 h-8 rounded-[4px] bg-[#3b82f6] px-4 text-[13px] font-medium text-white hover:bg-[#2563eb]">Choose File</button>
              <input ref={inputRef} type="file" accept=".csv,.tsv,text/csv,text/tab-separated-values" className="hidden" onChange={onFileInput} />
              <p className="relative z-10 mt-8 text-[12px] text-[#718096]">File Format: CSV or TSV</p>
            </div>
            {file && <p className="mt-2 text-[13px] text-[#526581]">Selected: {file.name}</p>}
            {error && <p role="alert" className="mt-2 text-[13px] text-[#dc2626]">{error}</p>}
            <p className="mt-3 text-[14px]">View our <button onClick={downloadSample} className="text-[#3b82f6] hover:underline">sample file</button> to ensure you import files in the standard format.</p>
            <label className="mt-7 block max-w-[255px]">
              <span className="mb-1.5 flex items-center gap-1 text-[14px] font-medium text-[#dc2626]">Character Encoding * <CircleHelp className="h-3.5 w-3.5 text-[#9ca3af]" aria-label="Character encoding help" /></span>
              <EncodingSelector value={characterEncoding} onChange={(encoding) => {
                setCharacterEncoding(encoding);
                setError('');
                if (sourceFile) void selectFile(sourceFile, encoding);
              }} />
            </label>
            <div className="mt-6 border-t border-[#e6eaf2]" />
            <div className="mt-4 flex gap-2">
              <button disabled={!file} onClick={() => { setError(''); setStep(2); }} className={`${buttonBase} border-[#3b82f6] bg-[#3b82f6] text-white disabled:bg-[#9fc5ff]`}>Next</button>
              <button onClick={() => navigate('/expenses')} className={`${buttonBase} border-[#d8dce7] bg-white text-[#374151] hover:bg-[#f9fafb]`}>Cancel</button>
            </div>
          </>
        )}
        {step === 2 && file && !finished && (
          <>
            <div className="rounded-[6px] border border-[#e5e7eb]">
              <div className="border-b border-[#e5e7eb] px-4 py-3 text-[13px] text-[#526581]">{file.name} · {file.rows.length} expenses found</div>
              <div className="max-h-[390px] overflow-auto">
                <table className="w-full min-w-[560px] text-left text-[13px]">
                  <thead><tr className="h-10 border-b bg-[#fafbfc] text-[11px] tracking-wide text-[#718096]"><th className="px-4">FILE COLUMN</th><th className="px-4">MAP TO FIELD</th><th className="px-4">SAMPLE VALUE</th></tr></thead>
                  <tbody>{file.headers.map((header, index) => <tr key={`${header}-${index}`} className="h-12 border-b last:border-0"><td className="px-4">{header || `Column ${index + 1}`}</td><td className="px-4"><select value={fieldMap[String(index)] ?? ''} onChange={(event) => updateMap(index, event.target.value)} className="h-8 w-full rounded border border-[#d8dce7] bg-white px-2"><option value="">Do not import</option>{importFields.map((field) => <option key={field}>{field}</option>)}</select></td><td className="max-w-[200px] truncate px-4 text-[#6b7280]">{file.rows[0]?.[index] ?? '—'}</td></tr>)}</tbody>
                </table>
              </div>
            </div>
            <p className="mt-3 text-[12px] text-[#6b7280]">Required: Date, Merchant, and Amount.</p>
            {missingRequired.length > 0 && <p className="mt-1 text-[13px] text-[#dc2626]">Map {missingRequired.join(', ')} to continue.</p>}
            {error && <p role="alert" className="mt-2 text-[13px] text-[#dc2626]">{error}</p>}
            <div className="mt-6 border-t border-[#e6eaf2]" />
            <div className="mt-4 flex gap-2">
              <button disabled={missingRequired.length > 0} onClick={() => { setError(''); setStep(3); }} className={`${buttonBase} border-[#3b82f6] bg-[#3b82f6] text-white`}>Next</button>
              <button onClick={() => setStep(1)} className={`${buttonBase} border-[#d8dce7] bg-white text-[#374151]`}>Back</button>
              <button onClick={() => navigate('/expenses')} className={`${buttonBase} border-[#d8dce7] bg-white text-[#374151]`}>Cancel</button>
            </div>
          </>
        )}
        {(step === 3 || finished) && (
          <>
            <div className="rounded-[6px] border border-[#e5e7eb] p-5">
              <h2 className="text-[16px] font-medium">{finished ? 'Import complete' : 'Review import'}</h2>
              <p className="mt-2 text-[13px] text-[#6b7280]">{finished ? 'Your expenses were added to the list.' : `${file?.rows.length ?? 0} expense rows are ready to import from ${file?.name ?? 'your file'}.`}</p>
              {!finished && <div className="mt-4 grid grid-cols-2 gap-3 text-[13px] sm:grid-cols-3">
                <div className="rounded bg-[#f8fafc] p-3"><span className="block text-[11px] text-[#718096]">ROWS</span>{rowsToImport.length}</div>
                <div className="rounded bg-[#f8fafc] p-3"><span className="block text-[11px] text-[#718096]">MAPPED FIELDS</span>{Object.values(fieldMap).filter(Boolean).length}</div>
                <div className="rounded bg-[#f8fafc] p-3"><span className="block text-[11px] text-[#718096]">CATEGORIES</span>{db.categories.length} available</div>
              </div>}
            </div>
            {error && <p role="alert" className="mt-3 text-[13px] text-[#dc2626]">{error}</p>}
            <div className="mt-6 border-t border-[#e6eaf2]" />
            <div className="mt-4 flex gap-2">
              {finished ? (
                <button onClick={() => navigate('/expenses')} className={`${buttonBase} border-[#3b82f6] bg-[#3b82f6] text-white`}>View Expenses</button>
              ) : (
                <>
                  <button disabled={importing} onClick={() => void importExpenses()} className={`${buttonBase} border-[#3b82f6] bg-[#3b82f6] text-white`}>{importing ? 'Importing…' : 'Import Expenses'}</button>
                  <button onClick={() => setStep(2)} className={`${buttonBase} border-[#d8dce7] bg-white text-[#374151]`}>Back</button>
                </>
              )}
              <button onClick={() => navigate('/expenses')} className={`${buttonBase} border-[#d8dce7] bg-white text-[#374151]`}>Cancel</button>
            </div>
          </>
        )}
      </section>
    </main>
  );
}

type ExportFormat = 'csv' | 'xls' | 'xlsx';

function createExportBlob(rows: ExpenseExportRow[], format: ExportFormat): { blob: Blob; filename: string } {
  const content = [
    ['Expense Details', 'Merchant', 'Amount', 'Report Name', 'Status'],
    ...rows.map((row) => [row.expenseDetails, row.merchant, row.amount, row.reportName, row.status]),
  ];
  if (format === 'xlsx') return { blob: makeXlsx(content), filename: 'expenses.xlsx' };
  if (format === 'xls') {
    const html = `<html><head><meta charset="utf-8"></head><body><table><thead><tr>${content[0].map((item) => `<th>${xmlEscape(item)}</th>`).join('')}</tr></thead><tbody>${content.slice(1).map((row) => `<tr>${row.map((item) => `<td>${xmlEscape(item)}</td>`).join('')}</tr>`).join('')}</tbody></table></body></html>`;
    return { blob: new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8' }), filename: 'expenses.xls' };
  }
  const csv = content.map((row) => row.map(csvEscape).join(',')).join('\r\n');
  return { blob: new Blob([csv], { type: 'text/csv;charset=utf-8' }), filename: 'expenses.csv' };
}

async function encryptFile(blob: Blob, password: string): Promise<Blob> {
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const keyMaterial = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations: 150000, hash: 'SHA-256' },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt'],
  );
  const encrypted = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, await blob.arrayBuffer());
  return new Blob([encoder.encode('RARE-EXPENSE-ENCRYPTED-V1\n'), salt, iv, encrypted], { type: 'application/octet-stream' });
}

export function ExportPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const db = useDb();
  const sortField = useExpenseSortStore((state) => state.field);
  const sortDirection = useExpenseSortStore((state) => state.direction);
  const { pushToast } = useUIStore();
  const [format, setFormat] = useState<ExportFormat>('csv');
  const [protect, setProtect] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const passedRows = (location.state as { rows?: ExpenseExportRow[] } | null)?.rows;
  const rows = passedRows ?? [...db.expenses].sort((a, b) => {
    let order = 0;
    if (sortField === 'Created Time') order = a.created_at.localeCompare(b.created_at);
    else if (sortField === 'Date') order = a.expense_date.localeCompare(b.expense_date);
    else if (sortField === 'Amount') order = Number(a.amount) - Number(b.amount);
    else if (sortField === 'Merchant') order = a.merchant_name.localeCompare(b.merchant_name);
    else if (sortField === 'Category') order = (db.categories.find((item) => item.id === a.category_id)?.name ?? '').localeCompare(db.categories.find((item) => item.id === b.category_id)?.name ?? '');
    else if (sortField === 'Report Name') order = (db.reports.find((item) => item.id === a.report_id)?.report_name ?? '').localeCompare(db.reports.find((item) => item.id === b.report_id)?.report_name ?? '');
    else order = a.status.localeCompare(b.status);
    return sortDirection === 'asc' ? order : -order;
  }).map((expense: Expense) => {
    const report = db.reports.find((item) => item.id === expense.report_id);
    const category = db.categories.find((item) => item.id === expense.category_id)?.name ?? 'Uncategorized';
    return {
      expenseDetails: `${expense.expense_date} · ${category}`,
      merchant: expense.merchant_name,
      amount: `${expense.currency} ${formatAmount(expense.amount)}`,
      reportName: report?.report_name ?? 'Unreported',
      status: expense.status,
    };
  });
  const passwordInvalid = protect && (!password || password !== confirmPassword);

  const exportExpenses = async () => {
    setExporting(true);
    setError('');
    try {
      const file = createExportBlob(rows, format);
      if (protect) {
        const encrypted = await encryptFile(file.blob, password);
        downloadBlob(encrypted, `${file.filename}.enc`);
      } else {
        downloadBlob(file.blob, file.filename);
      }
      pushToast('Expenses exported.');
      navigate('/expenses');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'The export could not be created.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <main className="min-h-[calc(100vh-56px)] bg-[#f8f9fc] px-4 py-8 text-[#1f2937] sm:px-8">
      <section className="mx-auto w-full max-w-[560px] overflow-hidden rounded-[6px] border border-[#e5e7eb] bg-white shadow-sm">
        <header className="flex h-12 items-center justify-between border-b border-[#edf0f5] bg-[#fafbfe] px-5">
          <h1 className="text-[16px] font-semibold">Export</h1>
          <button onClick={() => navigate('/expenses')} aria-label="Close export" title="Close" className="flex h-7 w-7 items-center justify-center rounded-full border border-[#e5e7eb] bg-white text-[#6b7280] hover:bg-[#f3f4f6]"><X className="h-4 w-4" /></button>
        </header>
        <div className="px-5 py-4">
          <fieldset>
            <legend className="mb-2 text-[13px] font-medium text-[#dc2626]">Export as *</legend>
            <div className="space-y-2 text-[13px] text-[#374151]">
              {([
                ['csv', 'CSV (Comma Separated Value)'],
                ['xls', 'XLS (Microsoft Excel 1997-2004 Compatible)'],
                ['xlsx', 'XLSX (Microsoft Excel)'],
              ] as [ExportFormat, string][]).map(([value, label]) => (
                <label key={value} className="flex cursor-pointer items-center gap-1.5">
                  <input type="radio" name="expense-export-format" value={value} checked={format === value} onChange={() => setFormat(value)} className="h-4 w-4 accent-[#3b82f6]" />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <label className="mt-6 flex cursor-pointer items-center gap-2 text-[13px]">
            <input type="checkbox" checked={protect} onChange={(event) => { setProtect(event.target.checked); setError(''); }} className="h-4 w-4 accent-[#3b82f6]" />
            I want to protect this file with a password.
          </label>
          {protect && (
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-[12px] text-[#6b7280]">Password<input type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1 h-9 w-full rounded border border-[#d8dce7] px-3 text-[13px] text-[#1f2937]" /></label>
              <label className="text-[12px] text-[#6b7280]">Confirm password<input type="password" autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} className="mt-1 h-9 w-full rounded border border-[#d8dce7] px-3 text-[13px] text-[#1f2937]" /></label>
              <p className="text-[12px] text-[#6b7280] sm:col-span-2"><LockKeyhole className="mr-1 inline h-3.5 w-3.5" />Protected exports download as an encrypted .enc file.</p>
              {password && confirmPassword && password !== confirmPassword && <p className="text-[12px] text-[#dc2626] sm:col-span-2">Passwords do not match.</p>}
            </div>
          )}
          {error && <p role="alert" className="mt-3 text-[12px] text-[#dc2626]">{error}</p>}
          <div className="mt-5 border-t border-[#e6eaf2]" />
          <div className="mt-4 flex gap-2">
            <button disabled={passwordInvalid || exporting} onClick={() => void exportExpenses()} className={`${buttonBase} border-[#3b82f6] bg-[#3b82f6] text-white hover:bg-[#2563eb]`}>{exporting ? 'Exporting…' : 'Export'}</button>
            <button onClick={() => navigate('/expenses')} className={`${buttonBase} border-[#d8dce7] bg-white text-[#374151] hover:bg-[#f9fafb]`}>Close</button>
          </div>
        </div>
      </section>
    </main>
  );
}
