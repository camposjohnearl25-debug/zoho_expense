import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Check, Sparkles, Upload } from 'lucide-react';
import { aiApi } from '@/src/api/ai';
import { rareApi } from '@/src/api';
import { useSessionStore } from '@/src/store/session';
import { useUIStore } from '@/src/store/ui';
import { PageHeader, Button, AITag, Amount } from '@/src/components/ui/Primitives';
import { toNum } from '@/src/lib/money';
import type { Currency, ReceiptExtraction } from '@/src/types';

interface ScanCard {
  id: string;
  fileName: string;
  url: string;
  status: 'reading' | 'ready' | 'review';
  data?: ReceiptExtraction;
}

const SAMPLE_BATCH = [
  'carma-dining.svg',
  'arabic-al-waha-riyadh.svg',
  'emirates-flight-dxb.svg',
  'the-address-hotel.svg',
  'enoc-fuel-depot.svg',
  'careem-taxi-salik.svg',
];

export function ReceiptScanPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { userId } = useSessionStore();
  const pushToast = useUIStore((s) => s.pushToast);
  const [cards, setCards] = useState<ScanCard[]>([]);
  const [creating, setCreating] = useState(false);
  const loadedFileBatch = useRef('');

  const runBatch = async (names: string[]) => {
    const initial: ScanCard[] = names.map((n, i) => ({
      id: `sc-${Date.now()}-${i}`,
      fileName: n,
      url: '/mock-receipts/receipt-dining.svg',
      status: 'reading',
    }));
    setCards((prev) => [...prev, ...initial]);

    for (const c of initial) {
      const res = await aiApi.extractReceipt(c.fileName);
      const lowConf = Object.values(res.data.confidence).some((v) => v < 80);
      setCards((prev) =>
        prev.map((x) =>
          x.id === c.id
            ? { ...x, url: res.url, data: res.data, status: lowConf ? 'review' : 'ready' }
            : x
        )
      );
    }
  };

  useEffect(() => {
    const state = location.state as { fileNames?: unknown } | null;
    if (!Array.isArray(state?.fileNames)) return;
    const names = state.fileNames.filter((name): name is string => typeof name === 'string' && name.length > 0);
    if (!names.length) return;
    const batchKey = names.join('\n');
    if (loadedFileBatch.current === batchKey) return;
    loadedFileBatch.current = batchKey;
    void runBatch(names);
    navigate(location.pathname, { replace: true, state: null });
  }, [location.pathname, location.state]);

  const createAll = async () => {
    const ready = cards.filter((c) => c.data);
    if (ready.length === 0) return;
    setCreating(true);
    for (const c of ready) {
      await rareApi.createExpense({
        merchant_name: c.data!.merchant ?? c.fileName,
        amount: String(toNum(c.data!.total).toFixed(2)),
        currency: (c.data!.currency as Currency) ?? 'AED',
        category_id: c.data!.category_suggestion?.[0]?.category_id ?? 'cat-01',
        branch_id: 'br-rare',
        employee_id: userId,
        expense_date: c.data!.date ?? '2026-12-20',
        documents: [
          {
            id: `doc-${c.id}`,
            file_name: c.fileName,
            media_type: 'image/svg+xml',
            size: 48000,
            url: c.url,
            sha256: `sha_${c.id}`,
            is_primary: true,
            extraction_status: 'extracted',
            extracted_data: c.data,
          },
        ],
      });
    }
    setCreating(false);
    pushToast(`Created ${ready.length} expenses from scanned receipts.`);
    navigate('/expenses');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Scan receipts."
        count={cards.length}
        subtitle="Batch OCR extraction with Arabic-to-English detection, confidence checks, and instant Zoho queueing."
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate('/expenses')}>
              Back to expenses
            </Button>
            {cards.some((c) => c.data) && (
              <Button onClick={createAll} disabled={creating}>
                <Check className="h-4 w-4" />
                {creating ? 'Creating…' : `Create ${cards.filter((c) => c.data).length} expenses`}
              </Button>
            )}
          </>
        }
      />

      <div className="rounded-[12px] border border-dashed border-line-strong bg-panel p-8 text-center">
        <Upload className="h-7 w-7 mx-auto text-fg-2 mb-3" />
        <h3 className="text-[20px] font-bold tracking-[-0.03em]">Drop receipt files or run a sample batch</h3>
        <p className="mt-1 text-[13px] text-fg-2">
          PNG, JPG, PDF, SVG — up to 50 receipts per scan session.
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Button onClick={() => runBatch(SAMPLE_BATCH)}>
            <Sparkles className="h-4 w-4" /> Load 6 sample receipts (incl. Arabic)
          </Button>
          <Button variant="secondary" onClick={() => runBatch(['aramex-courier.svg', 'al-maya-packaging.svg'])}>
            Add 2 supply invoices
          </Button>
        </div>
      </div>

      {cards.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {cards.map((c) => (
            <div key={c.id} className="group rounded-[12px] border border-line bg-bg overflow-hidden">
              <div className="relative aspect-[4/3] bg-panel overflow-hidden border-b border-line">
                <img src={c.url} alt={c.fileName} className="editorial-media h-full w-full object-cover object-top" />
                {c.status === 'reading' && (
                  <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                    <div className="absolute inset-x-0 h-[2px] bg-white animate-scan-line" />
                    <span className="font-mono text-[11px] uppercase tracking-[0.1em] bg-ink text-white px-2.5 py-1 rounded-sm">
                      Reading…
                    </span>
                  </div>
                )}
                <div className="absolute top-3 right-3 h-8 w-8 rounded-full bg-bg border border-line flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <ArrowUpRight className="h-4 w-4" />
                </div>
              </div>
              <div className="p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14px] font-bold truncate">
                    {c.data?.merchant ?? c.fileName}
                  </span>
                  {c.data?.language && <AITag label={c.data.language} />}
                </div>
                <div className="flex items-center justify-between border-t border-line pt-2">
                  <span className="font-mono text-[10px] uppercase text-fg-3">
                    {c.status === 'reading' ? 'SCANNING' : c.status === 'review' ? 'NEEDS REVIEW' : `READY · ${c.data?.confidence.total ?? 95}%`}
                  </span>
                  {c.data && <Amount value={c.data.total ?? '0'} currency={c.data.currency ?? 'AED'} size="sm" />}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
