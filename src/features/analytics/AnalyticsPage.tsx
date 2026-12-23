import { useState } from 'react';
import { Bar, BarChart, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useDb } from '@/src/hooks/useDbData';
import { formatAmount, toNum } from '@/src/lib/money';
import { PageHeader, AITag } from '@/src/components/ui/Primitives';

export function AnalyticsPage() {
  const db = useDb();
  const [tab, setTab] = useState<'overview' | 'accounting'>('overview');

  const byCat = db.categories
    .map((c) => ({
      name: c.name.length > 14 ? `${c.name.slice(0, 14)}…` : c.name,
      total: Math.round(db.expenses.filter((e) => e.category_id === c.id).reduce((s, e) => s + toNum(e.base_amount), 0)),
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 8);

  const monthlyTrend = ['JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'].map((m, idx) => ({
    month: m,
    spend: Math.round(18000 + idx * 4200 + (idx % 2 === 0 ? 3100 : -1400)),
  }));

  const unreportedAdvances = db.advances.filter((a) => toNum(a.unapplied_amount) > 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics."
        subtitle="Monochrome spend intelligence, branch comparisons, and accounting SQL views for RARE and MSSI."
      />

      {/* AI Insights Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          'Meals spend at MSSI is up 38% vs November, driven by client hospitality around Gulfood prep.',
          'Zoho org Z-05 Standard plan is at 76% of its daily 2,000 API call quota.',
          `${unreportedAdvances.length} cash advances remain unapplied with open settlement exposure.`,
        ].map((txt, i) => (
          <div key={i} className="rounded-[10px] border border-line bg-panel p-4 space-y-2">
            <AITag label={`INSIGHT 0${i + 1}`} />
            <p className="text-[13px] text-fg-2 leading-snug">{txt}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-5 border-b border-line pb-3">
        <button onClick={() => setTab('overview')} className={`pb-1 text-[13px] font-medium cursor-pointer ${tab === 'overview' ? 'text-fg border-b border-fg' : 'text-fg-3'}`}>
          Spend Overview
        </button>
        <button onClick={() => setTab('accounting')} className={`pb-1 text-[13px] font-medium cursor-pointer ${tab === 'accounting' ? 'text-fg border-b border-fg' : 'text-fg-3'}`}>
          Accounting Views
        </button>
      </div>

      {tab === 'overview' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-[12px] border border-line bg-bg p-5">
            <div className="mono-meta text-fg-2 mb-4">Spend Trend (6 Months · AED)</div>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyTrend}>
                  <XAxis dataKey="month" tick={{ fontSize: 10, fontFamily: 'JetBrains Mono', fill: '#737373' }} axisLine={{ stroke: 'rgba(0,0,0,0.1)' }} tickLine={false} />
                  <YAxis tick={{ fontSize: 10, fontFamily: 'JetBrains Mono', fill: '#737373' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: '#0A0A0A', border: 'none', color: '#FFF', fontFamily: 'JetBrains Mono', fontSize: 12 }} />
                  <Line type="monotone" dataKey="spend" stroke="#000000" strokeWidth={2} dot={{ r: 3, fill: '#000' }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-[12px] border border-line bg-bg p-5">
            <div className="mono-meta text-fg-2 mb-4">Top Categories (AED)</div>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={byCat} layout="vertical" margin={{ left: 20 }}>
                  <XAxis type="number" tick={{ fontSize: 10, fontFamily: 'JetBrains Mono', fill: '#737373' }} axisLine={false} tickLine={false} />
                  <YAxis type="category" dataKey="name" width={105} tick={{ fontSize: 10, fontFamily: 'JetBrains Mono', fill: '#525252' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: '#0A0A0A', border: 'none', color: '#FFF', fontFamily: 'JetBrains Mono', fontSize: 12 }} />
                  <Bar dataKey="total" fill="#000000" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[
            { view: 'v_expense_by_department', title: 'Expense by Department', value: `AED ${formatAmount(db.expenses.reduce((s, e) => s + toNum(e.base_amount), 0))}`, rows: db.departments.length },
            { view: 'v_unreported_cash_advances', title: 'Unreported Cash Advances', value: `AED ${formatAmount(unreportedAdvances.reduce((s, a) => s + toNum(a.unapplied_amount), 0))}`, rows: unreportedAdvances.length },
            { view: 'v_revolving_fund_balances', title: 'Revolving Fund Balances', value: `AED ${formatAmount(db.funds.reduce((s, f) => s + toNum(f.available_balance), 0))}`, rows: db.funds.length },
            { view: 'v_expense_report_settlement', title: 'Report Settlement Ledger', value: `${db.reports.length} reports`, rows: db.reports.length },
          ].map((v) => (
            <div key={v.view} className="rounded-[12px] border border-line bg-bg p-5 flex items-center justify-between">
              <div>
                <div className="font-mono text-[10px] text-fg-3">{v.view}</div>
                <div className="text-[18px] font-bold mt-1">{v.title}</div>
                <div className="font-mono text-[10px] text-fg-2 mt-1">{v.rows} rows</div>
              </div>
              <div className="text-right font-mono text-[14px] font-semibold">{v.value}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
