import { useState } from 'react';
import { useDb } from '@/src/hooks/useDbData';
import { useUIStore } from '@/src/store/ui';
import { rareApi } from '@/src/api';
import { formatTimestamp } from '@/src/lib/dates';
import { PageHeader, Button } from '@/src/components/ui/Primitives';
import { StatusPill } from '@/src/components/status/StatusPill';

export function SettingsPage() {
  const db = useDb();
  const [tab, setTab] = useState<'users' | 'policies' | 'workflows' | 'org'>('policies');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings."
        subtitle="Configure Rare Global Food Trading Corp. structure, 60 users, spending policies, and 4-level approval workflows."
      />
      <div className="flex flex-wrap gap-5 border-b border-line pb-3">
        {[
          ['policies', 'Policies (10)'],
          ['workflows', 'Approval Workflows'],
          ['users', `Users (${db.employees.length})`],
          ['org', 'Organization'],
        ].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k as typeof tab)} className={`pb-1 text-[13px] font-medium cursor-pointer ${tab === k ? 'text-fg border-b border-fg' : 'text-fg-3'}`}>
            {l}
          </button>
        ))}
      </div>

      {tab === 'policies' && (
        <div className="rounded-[12px] border border-line bg-bg divide-y divide-line overflow-hidden">
          {db.policies.map((p) => (
            <div key={p.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
              <div>
                <div className="font-mono text-[10px] text-fg-3">{p.code}</div>
                <div className="text-[14px] font-bold">{p.name}</div>
                <div className="text-[13px] text-fg-2">{p.description}</div>
              </div>
              <StatusPill status={p.severity === 'blocking' ? 'policy_blocked' : p.severity === 'warning' ? 'pending' : 'ok'} />
            </div>
          ))}
        </div>
      )}

      {tab === 'workflows' && (
        <div className="space-y-4">
          {db.workflows.map((wf) => (
            <div key={wf.id} className="rounded-[12px] border border-line bg-bg p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <div className="mono-meta text-fg-3">{wf.module.replace('_', ' ')}</div>
                  <div className="text-[18px] font-bold">{wf.name}</div>
                </div>
                <span className="font-mono text-[10px] text-fg-3">Escalate after {wf.escalate_after_days}D</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {wf.steps.map((s, idx) => (
                  <div key={s.step_number} className="flex items-center gap-2">
                    <div className="rounded-[6px] border border-fg px-3 py-2 font-mono text-[11px] uppercase">
                      L{s.step_number} · {s.job_level ?? s.role}
                    </div>
                    {idx < wf.steps.length - 1 && <span className="text-fg-3">→</span>}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'users' && (
        <div className="rounded-[12px] border border-line bg-bg overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="h-9 border-b border-line bg-panel mono-meta text-fg-3">
                <th className="px-4">Employee</th>
                <th className="px-3">Branch</th>
                <th className="px-3">Level</th>
                <th className="px-3">Roles</th>
                <th className="px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-[13px]">
              {db.employees.slice(0, 25).map((e) => (
                <tr key={e.id} className="h-11 hover:bg-hover">
                  <td className="px-4">
                    <div className="font-medium">{e.first_name} {e.last_name}</div>
                    <div className="font-mono text-[10px] text-fg-3">{e.email}</div>
                  </td>
                  <td className="px-3 font-mono text-[11px]">{e.branch_id === 'br-mssi' ? 'MSSI' : 'RARE'}</td>
                  <td className="px-3 capitalize text-fg-2">{e.job_level}</td>
                  <td className="px-3 font-mono text-[10px] uppercase text-fg-2">{e.roles.join(', ')}</td>
                  <td className="px-4"><StatusPill status={e.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'org' && (
        <div className="rounded-[12px] border border-line bg-bg p-6 space-y-3 max-w-xl text-[14px]">
          {[
            ['Platform Name', db.organization.name],
            ['Legal Entity', db.organization.legal_name],
            ['Base Currency', db.organization.base_currency],
            ['Time Zone', db.organization.timezone],
            ['Branches', 'RARE (B2B, Retail) · MSSI (B2B, Supermarket)'],
            ['Zoho Organizations', `${db.zohoOrgs.length} mapped`],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between border-b border-line pb-2.5">
              <span className="text-fg-3">{k}</span>
              <span className="font-medium">{v}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function AuditLogPage() {
  const db = useDb();
  return (
    <div className="space-y-5">
      <PageHeader title="Audit Log." count={db.auditEvents.length} subtitle="Immutable timeline of user approvals, mutations, payouts, and inbound Zoho webhooks." />
      <div className="rounded-[12px] border border-line bg-bg overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="h-9 border-b border-line bg-panel mono-meta text-fg-3">
              <th className="px-4">Timestamp</th>
              <th className="px-3">Action</th>
              <th className="px-3">Summary</th>
              <th className="px-4">Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line text-[12px]">
            {db.auditEvents.slice(0, 40).map((a) => (
              <tr key={a.id} className="h-10 hover:bg-hover">
                <td className="px-4 font-mono text-[10px] text-fg-3 whitespace-nowrap">{formatTimestamp(a.at)}</td>
                <td className="px-3 font-mono text-[10px] font-semibold">{a.action}</td>
                <td className="px-3 text-fg-2">{a.summary}</td>
                <td className="px-4 font-mono text-[10px] uppercase text-fg-3">{a.source}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function NotificationsPage() {
  const db = useDb();
  const pushToast = useUIStore((s) => s.pushToast);
  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications."
        count={db.notifications.filter((n) => !n.read).length}
        actions={
          <Button variant="secondary" size="sm" onClick={async () => { await rareApi.markAllNotificationsRead(); pushToast('All notifications marked read.'); }}>
            Mark all read
          </Button>
        }
      />
      <div className="rounded-[12px] border border-line bg-bg divide-y divide-line overflow-hidden">
        {db.notifications.map((n) => (
          <div key={n.id} className={`px-5 py-4 flex items-start justify-between gap-4 ${n.read ? 'opacity-65' : ''}`}>
            <div>
              <div className="text-[14px] font-semibold">{n.title}</div>
              {n.body && <p className="text-[13px] text-fg-2 mt-0.5">{n.body}</p>}
            </div>
            <span className="font-mono text-[10px] text-fg-3 shrink-0">{formatTimestamp(n.created_at)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProfilePage() {
  const { theme, setTheme, density, setDensity, studioCursor, setStudioCursor, pushToast } = useUIStore();
  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader title="Profile." subtitle="Personal workspace preferences for RARE Expense." />
      <div className="rounded-[12px] border border-line bg-bg divide-y divide-line">
        <div className="p-5 flex items-center justify-between">
          <div>
            <div className="font-semibold text-[14px]">Theme</div>
            <div className="text-[12px] text-fg-2">Switch between crisp white editorial canvas and dark ink mode.</div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
            {theme === 'light' ? 'Switch to Dark' : 'Switch to Light'}
          </Button>
        </div>
        <div className="p-5 flex items-center justify-between">
          <div>
            <div className="font-semibold text-[14px]">Table Density</div>
            <div className="text-[12px] text-fg-2">Compact mode tightens row heights for fast approvals.</div>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setDensity(density === 'comfortable' ? 'compact' : 'comfortable')}>
            {density === 'comfortable' ? 'Comfortable' : 'Compact'}
          </Button>
        </div>
        <div className="p-5 flex items-center justify-between">
          <div>
            <div className="font-semibold text-[14px]">Studio Difference Cursor</div>
            <div className="text-[12px] text-fg-2">Enable the custom 32px difference-blend cursor inside the workspace.</div>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              setStudioCursor(!studioCursor);
              pushToast(`Studio cursor ${!studioCursor ? 'enabled' : 'disabled'}.`);
            }}
          >
            {studioCursor ? 'Enabled' : 'Off (Default)'}
          </Button>
        </div>
      </div>
    </div>
  );
}
