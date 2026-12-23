import {
  AlertTriangle,
  ArrowDownLeft,
  Check,
  Clock,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { cn } from '@/src/lib/cn';
import { formatRelativeShort } from '@/src/lib/dates';
import type { SyncInfo } from '@/src/types';

interface SyncChipProps {
  sync: SyncInfo;
  orgCode?: string;
  className?: string;
}

export function SyncChip({ sync, orgCode, className }: SyncChipProps) {
  if (sync.local_only) {
    return (
      <span
        title="Local only module — not exposed in Zoho Expense public API"
        className={cn(
          'inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-sm border border-dashed border-line-strong px-1.5 font-mono text-[10px] font-medium tracking-[0.08em] text-fg-2',
          className
        )}
      >
        LOCAL ONLY
      </span>
    );
  }

  const rel = sync.last_synced_at ? formatRelativeShort(sync.last_synced_at) : null;
  const tooltip = [
    orgCode ? `Org: ${orgCode}` : null,
    sync.zoho_entity_id ? `Zoho ID: ${sync.zoho_entity_id}` : null,
    sync.error_message ? `Error: ${sync.error_message}` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  let cls = 'border border-dashed border-line-strong text-fg-2';
  let label = 'LOCAL';
  let Icon: typeof Clock | null = null;

  switch (sync.state) {
    case 'queued':
      cls = 'border border-line-strong text-fg-2';
      label = 'QUEUED';
      Icon = Clock;
      break;
    case 'syncing':
      cls = 'border border-fg text-fg';
      label = 'SYNCING';
      Icon = Loader2;
      break;
    case 'synced':
      cls = 'border border-fg bg-fg text-bg';
      label = rel ? `SYNCED · ${rel}` : 'SYNCED';
      Icon = Check;
      break;
    case 'retrying':
      cls = 'border border-line-strong text-fg';
      label = `RETRY ${sync.attempts}/5`;
      Icon = RotateCcw;
      break;
    case 'failed':
      cls = 'border border-signal text-signal';
      label = 'FAILED';
      Icon = AlertTriangle;
      break;
    case 'conflict':
      cls = 'border border-fg hatch-pattern text-fg';
      label = 'CONFLICT';
      Icon = AlertTriangle;
      break;
    case 'inbound':
      cls = 'border border-fg bg-fg text-bg';
      label = rel ? `INBOUND · ${rel}` : 'INBOUND';
      Icon = ArrowDownLeft;
      break;
    default:
      label = 'LOCAL';
  }

  return (
    <span
      title={tooltip || label}
      className={cn(
        'inline-flex h-5 items-center gap-1 whitespace-nowrap rounded-sm px-1.5 font-mono text-[10px] font-medium tracking-[0.06em]',
        cls,
        className
      )}
    >
      {Icon && <Icon className={cn('h-2.5 w-2.5 shrink-0', sync.state === 'syncing' && 'animate-spin')} />}
      {label}
    </span>
  );
}
