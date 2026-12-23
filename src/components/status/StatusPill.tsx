import {
  Archive,
  Banknote,
  Check,
  CircleDashed,
  CircleDot,
  OctagonAlert,
  Undo2,
  X,
} from 'lucide-react';
import { cn } from '@/src/lib/cn';

interface StatusPillProps {
  status: string;
  className?: string;
}

export function StatusPill({ status, className }: StatusPillProps) {
  const s = status.toLowerCase();
  const label = s.replace(/_/g, ' ').toUpperCase();

  let style = 'border border-dashed border-line-strong text-fg-2';
  let Icon = CircleDashed;

  if (['draft', 'unreported', 'unsubmitted', 'not_checked', 'unmatched', 'not_required'].includes(s)) {
    style = 'border border-dashed border-line-strong text-fg-2';
    Icon = CircleDashed;
  } else if (['submitted', 'in_approval', 'pending', 'awaiting_l2', 'open', 'token_expiring', 'missing_receipt'].includes(s)) {
    style = 'border border-fg text-fg';
    Icon = CircleDot;
  } else if (['recalled', 'returned', 'partially_settled', 'partially_paid'].includes(s)) {
    style = 'border border-line-strong bg-panel text-fg';
    Icon = Undo2;
  } else if (['approved', 'acknowledged', 'connected', 'matched', 'ok', 'ordered', 'received', 'active', 'verified'].includes(s)) {
    style = 'border border-fg bg-fg text-bg';
    Icon = Check;
  } else if (['reimbursed', 'paid', 'settled'].includes(s)) {
    style = 'border border-fg bg-fg text-bg';
    Icon = Banknote;
  } else if (['rejected', 'cancelled', 'void', 'personal', 'frozen', 'inactive'].includes(s)) {
    style = 'border border-line bg-panel text-fg-3 line-through';
    Icon = X;
  } else if (['blocked', 'policy_blocked', 'failed', 'disconnected', 'overdue', 'invalid'].includes(s)) {
    style = 'border border-signal text-signal';
    Icon = OctagonAlert;
  } else if (['archived', 'closed', 'paused'].includes(s)) {
    style = 'border border-transparent text-fg-3';
    Icon = Archive;
  }

  return (
    <span
      className={cn(
        'inline-flex h-[22px] items-center gap-1 whitespace-nowrap rounded-sm px-2 font-mono text-[10px] font-medium tracking-[0.08em]',
        style,
        className
      )}
    >
      <Icon className="h-3 w-3 shrink-0" strokeWidth={1.6} />
      {label}
    </span>
  );
}
