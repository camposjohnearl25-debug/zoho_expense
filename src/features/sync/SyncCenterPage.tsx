import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useDb } from '@/src/hooks/useDbData';
import { useUIStore } from '@/src/store/ui';
import { rareApi } from '@/src/api';
import { formatTimestamp } from '@/src/lib/dates';
import { PageHeader, Button, AITag } from '@/src/components/ui/Primitives';
import { StatusPill } from '@/src/components/status/StatusPill';

type SyncTab = 'overview' | 'queue' | 'failures' | 'conflicts' | 'webhooks' | 'mappings' | 'connections';

export function SyncCenterPage() {
  const db = useDb();
  const pushToast = useUIStore((s) => s.pushToast);
  const [tab, setTab] = useState<SyncTab>('overview');
  const [conflictChoices, setConflictChoices] = useState<Record<string, Record<string, 'rare' | 'zoho'>>>({});

  const healthyCount = db.zohoOrgs.filter((z) => z.status === 'connected').length;
  const failures = db.syncJobs.filter((j) => j.state === 'failed');
  const queue = db.syncJobs.filter((j) => j.state === 'queued');
  const openConflicts = db.conflicts.filter((c) => c.status === 'open');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sync Center."
        count={db.zohoOrgs.length}
        subtitle={`${healthyCount} of ${db.zohoOrgs.length} Zoho Expense organizations connected. ${failures.length} failures and ${openConflicts.length} conflicts need attention.`}
      />

      <div className="flex flex-wrap gap-5 border-b border-line pb-3">
        {[
          ['overview', 'Overview'],
          ['queue', `Queue (${queue.length})`],
          ['failures', `Failures (${failures.length})`],
          ['conflicts', `Conflicts (${openConflicts.length})`],
          ['webhooks', 'Webhooks'],
          ['mappings', 'Mappings'],
          ['connections', 'Connections'],
        ].map(([k, l]) => (
          <button
            key={k}
            onClick={() => setTab(k as SyncTab)}
            className={`pb-1 text-[13px] font-medium cursor-pointer ${tab === k ? 'text-fg border-b border-fg' : 'text-fg-3 hover:text-fg'}`}
          >
            {l}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {db.zohoOrgs.map((org) => {
            const dailyPct = Math.min(100, Math.round((org.api_calls_today / org.daily_limit) * 100));
            return (
              <div key={org.id} className="rounded-[12px] border border-line bg-bg p-5 space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-[11px] font-semibold">{org.code} · {org.data_center}</div>
                    <h3 className="text-[17px] font-bold tracking-[-0.02em] mt-0.5">{org.name}</h3>
                    <div className="font-mono text-[10px] uppercase text-fg-3">{org.plan} plan · ID {org.zoho_organization_id}</div>
                  </div>
                  <StatusPill status={org.status} />
                </div>

                <div className="space-y-2 text-[11px] font-mono text-fg-2">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span>Daily API Calls</span>
                      <span>{org.api_calls_today.toLocaleString()} / {org.daily_limit.toLocaleString()}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-hover overflow-hidden">
                      <div className={`h-full ${dailyPct > 80 ? 'bg-signal' : 'bg-fg'}`} style={{ width: `${dailyPct}%` }} />
                    </div>
                  </div>
                  <div className="flex justify-between">
                    <span>Rate / Min</span>
                    <span>{org.calls_last_minute} / 100</span>
                  </div>
                </div>

                <div className="border-t border-line pt-3 flex items-center justify-between gap-2">
                  {org.status === 'disconnected' || org.status === 'token_expiring' ? (
                    <Button
                      size="sm"
                      onClick={async () => {
                        await rareApi.reconnectZohoOrg(org.id);
                        pushToast(`Reconnected ${org.code} · ${org.name}`);
                      }}
                    >
                      Reconnect OAuth
                    </Button>
                  ) : (
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={async () => {
                        await rareApi.toggleZohoPause(org.id);
                        pushToast(`${org.code} sync ${org.status === 'paused' ? 'resumed' : 'paused'}.`);
                      }}
                    >
                      {org.status === 'paused' ? 'Resume' : 'Pause'}
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => pushToast(`Manual delta sync triggered for ${org.code}.`)}
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Sync now
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'queue' && (
        <div className="rounded-[12px] border border-line bg-bg divide-y divide-line overflow-hidden">
          {queue.map((j) => (
            <div key={j.id} className="flex items-center justify-between px-5 py-3 text-[13px]">
              <div>
                <span className="font-mono font-medium mr-2">{j.entity_label}</span>
                <span className="text-fg-2 uppercase font-mono text-[10px]">{j.action}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-[10px] text-fg-3">{db.zohoOrgs.find((z) => z.id === j.zoho_org_id)?.code}</span>
                <StatusPill status="queued" />
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'failures' && (
        <div className="rounded-[12px] border border-line bg-bg divide-y divide-line overflow-hidden">
          {failures.length === 0 ? (
            <div className="p-8 text-center text-fg-2 text-[14px]">Zero failed sync jobs.</div>
          ) : (
            failures.map((j) => (
              <div key={j.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[12px] font-semibold">{j.entity_label}</span>
                    <span className="font-mono text-[10px] text-signal border border-signal px-1.5 py-0.5 rounded-sm">{j.error_code}</span>
                  </div>
                  <div className="text-[13px] text-fg-2">{j.error_message}</div>
                </div>
                <Button
                  size="sm"
                  onClick={async () => {
                    await rareApi.retrySyncJob(j.id);
                    pushToast(`Retried and synced ${j.entity_label}.`);
                  }}
                >
                  Retry now
                </Button>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'conflicts' && (
        <div className="space-y-4">
          {openConflicts.length === 0 ? (
            <div className="rounded-[12px] border border-line p-8 text-center text-fg-2">No open sync conflicts.</div>
          ) : (
            openConflicts.map((c) => {
              const choice = conflictChoices[c.id] ?? {};
              return (
                <div key={c.id} className="rounded-[12px] border border-line bg-bg p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="font-mono text-[10px] text-fg-3">
                        {db.zohoOrgs.find((z) => z.id === c.zoho_org_id)?.code} · {c.entity_type.toUpperCase()}
                      </div>
                      <h3 className="text-[18px] font-bold mt-0.5">{c.entity_label}</h3>
                    </div>
                    <AITag label="AI CONFLICT EXPLAINER" />
                  </div>
                  <p className="rounded-[8px] border border-line bg-panel p-3 text-[13px] text-fg-2">
                    {c.ai_explanation}
                  </p>
                  <div className="divide-y divide-line border border-line rounded-[8px] overflow-hidden">
                    {c.fields.map((f) => {
                      const picked = choice[f.field] ?? 'rare';
                      return (
                        <div key={f.field} className="grid grid-cols-1 md:grid-cols-3 items-center gap-3 p-3 text-[13px]">
                          <div className="font-mono text-[11px] uppercase text-fg-3">{f.field}</div>
                          <button
                            onClick={() =>
                              setConflictChoices((p) => ({ ...p, [c.id]: { ...p[c.id], [f.field]: 'rare' } }))
                            }
                            className={`rounded border p-2 text-left cursor-pointer ${picked === 'rare' ? 'border-fg bg-fg text-bg' : 'border-line'}`}
                          >
                            <div className="font-mono text-[9px] uppercase opacity-70">RARE Value</div>
                            <div className="font-medium">{String(f.rare_value)}</div>
                          </button>
                          <button
                            onClick={() =>
                              setConflictChoices((p) => ({ ...p, [c.id]: { ...p[c.id], [f.field]: 'zoho' } }))
                            }
                            className={`rounded border p-2 text-left cursor-pointer ${picked === 'zoho' ? 'border-fg bg-fg text-bg' : 'border-line'}`}
                          >
                            <div className="font-mono text-[9px] uppercase opacity-70">Zoho Value</div>
                            <div className="font-medium">{String(f.zoho_value)}</div>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button
                      onClick={async () => {
                        await rareApi.resolveConflict(c.id, choice);
                        pushToast(`Resolved conflict on ${c.entity_label}.`);
                      }}
                    >
                      Apply resolution
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'webhooks' && (
        <div className="rounded-[12px] border border-line bg-bg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="h-9 border-b border-line bg-panel mono-meta text-fg-3">
                  <th className="px-4">Received</th>
                  <th className="px-3">Org</th>
                  <th className="px-3">Module</th>
                  <th className="px-3">Event</th>
                  <th className="px-3">HMAC Sig</th>
                  <th className="px-4">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-[12px]">
                {db.webhooks.slice(0, 24).map((w) => (
                  <tr key={w.id} className="h-10 hover:bg-hover">
                    <td className="px-4 font-mono text-[10px] text-fg-3">{formatTimestamp(w.received_at)}</td>
                    <td className="px-3 font-mono text-[11px]">{db.zohoOrgs.find((z) => z.id === w.zoho_org_id)?.code}</td>
                    <td className="px-3 font-mono text-[10px] uppercase">{w.module}</td>
                    <td className="px-3 font-mono text-[10px] uppercase">{w.event}</td>
                    <td className="px-3"><StatusPill status={w.signature_valid ? 'verified' : 'invalid'} /></td>
                    <td className="px-4 font-mono text-[10px] uppercase text-fg-2">{w.result}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'mappings' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <Button
              variant="secondary"
              size="sm"
              onClick={async () => {
                for (const org of db.zohoOrgs) await rareApi.autoMatchMappings(org.id);
                pushToast('Auto-matched unmapped categories across all 10 Zoho orgs.');
              }}
            >
              AI Auto-match unmapped
            </Button>
          </div>
          <div className="rounded-[12px] border border-line bg-bg overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="h-9 border-b border-line bg-panel mono-meta text-fg-3">
                  <th className="px-4 sticky left-0 bg-panel">Category</th>
                  {db.zohoOrgs.map((o) => (
                    <th key={o.id} className="px-2 text-center">{o.code}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-[12px]">
                {db.categories.slice(0, 10).map((cat) => (
                  <tr key={cat.id} className="h-10">
                    <td className="px-4 font-medium sticky left-0 bg-bg">{cat.name}</td>
                    {db.zohoOrgs.map((o) => {
                      const m = db.mappings.find((x) => x.entity_type === 'category' && x.rare_id === cat.id && x.zoho_org_id === o.id);
                      const ok = Boolean(m?.zoho_id);
                      return (
                        <td key={o.id} className="px-2 text-center font-mono text-[9px]">
                          {ok ? (
                            <span className="inline-block bg-fg text-bg px-1.5 py-0.5 rounded-sm">OK</span>
                          ) : (
                            <span className="inline-block border border-dashed border-signal text-signal px-1.5 py-0.5 rounded-sm">MAP</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'connections' && (
        <div className="rounded-[12px] border border-line bg-bg divide-y divide-line overflow-hidden">
          {db.zohoOrgs.map((org) => (
            <div key={org.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
              <div>
                <div className="font-semibold">{org.code} · {org.name}</div>
                <div className="font-mono text-[10px] text-fg-3 mt-0.5">
                  https://www.zohoapis{org.data_center}/expense/v1 · Webhook: /webhooks/zoho/{org.code}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <StatusPill status={org.status} />
                <Button variant="secondary" size="sm" onClick={async () => { await rareApi.reconnectZohoOrg(org.id); pushToast(`OAuth refreshed for ${org.code}`); }}>
                  Refresh token
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
