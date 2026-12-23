import type { ReactNode } from 'react';
import { X, Sparkles } from 'lucide-react';
import { cn } from '@/src/lib/cn';
import { RevealText } from '@/src/components/motion/RevealText';
import { formatAmount } from '@/src/lib/money';
import type { Currency, Money } from '@/src/types';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
}

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      className={cn(
        'inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-[6px] font-medium transition-all duration-180 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 cursor-pointer',
        size === 'sm' && 'h-8 px-3 text-[12px]',
        size === 'md' && 'h-9 px-4 text-[13px]',
        size === 'lg' && 'h-11 px-5 text-[14px]',
        variant === 'primary' && 'bg-fg text-bg hover:opacity-85',
        variant === 'secondary' && 'border border-line-strong bg-bg text-fg hover:bg-hover',
        variant === 'ghost' && 'text-fg-2 hover:bg-hover hover:text-fg',
        variant === 'destructive' && 'border border-signal bg-bg text-signal hover:bg-signal/5',
        className
      )}
    />
  );
}

interface PageHeaderProps {
  title: string;
  count?: number;
  subtitle?: string;
  badge?: string;
  actions?: ReactNode;
}

export function PageHeader({ title, count, subtitle, badge, actions }: PageHeaderProps) {
  return (
    <div className="mb-6 border-b border-line pb-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="flex flex-wrap items-baseline gap-3">
            <h1 className="text-[clamp(32px,4vw,54px)] font-bold leading-[0.95] tracking-[-0.05em] text-fg">
              <RevealText text={title} mode="word" stagger={40} />
            </h1>
            {count !== undefined && (
              <span className="font-mono text-[12px] tracking-[0.08em] text-fg-3 tabular-nums">
                ( _{String(count).padStart(2, '0')} )
              </span>
            )}
            {badge && (
              <span className="font-mono text-[10px] uppercase tracking-[0.1em] border border-dashed border-line-strong px-2 py-0.5 rounded-sm text-fg-2">
                {badge}
              </span>
            )}
          </div>
          {subtitle && <p className="mt-2 text-[14px] text-fg-2 max-w-2xl">{subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
      </div>
    </div>
  );
}

export function AITag({ label = 'AI', className }: { label?: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-[18px] items-center gap-1 rounded-sm border border-dashed border-line-strong px-1.5 font-mono text-[9px] uppercase tracking-[0.1em] text-fg-2',
        className
      )}
    >
      <Sparkles className="h-2.5 w-2.5" />
      {label}
    </span>
  );
}

export function Amount({
  value,
  currency = 'AED',
  className,
  size = 'md',
}: {
  value: Money | number;
  currency?: Currency | string;
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  return (
    <span className={cn('inline-flex items-baseline gap-1.5 tabular-nums whitespace-nowrap', className)}>
      <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-fg-3">{currency}</span>
      <span
        className={cn(
          'font-medium text-fg',
          size === 'sm' && 'text-[12px]',
          size === 'md' && 'text-[14px]',
          size === 'lg' && 'text-[22px] font-bold tracking-[-0.03em]',
          size === 'xl' && 'text-[30px] font-bold tracking-[-0.04em]'
        )}
      >
        {formatAmount(value)}
      </span>
    </span>
  );
}

interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  meta?: string;
  headerExtra?: ReactNode;
  footer?: ReactNode;
  widthClass?: string;
  children: ReactNode;
}

export function Drawer({
  open,
  onClose,
  title,
  meta,
  headerExtra,
  footer,
  widthClass = 'max-w-[780px]',
  children,
}: DrawerProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
      <div
        className="fixed inset-0 bg-black/25 dark:bg-black/60 backdrop-blur-[1px] transition-opacity duration-300"
        onClick={onClose}
      />
      <div
        className={cn(
          'relative z-10 flex h-full w-full flex-col border-l border-line bg-bg text-fg',
          widthClass
        )}
        style={{ animation: 'slideDrawerIn 360ms cubic-bezier(0.16,1,0.3,1)' }}
      >
        <style>{`
          @keyframes slideDrawerIn {
            from { transform: translateX(100%); }
            to { transform: translateX(0%); }
          }
        `}</style>
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
          <div className="min-w-0">
            {meta && <div className="mono-meta text-fg-3 mb-1">{meta}</div>}
            <h2 className="text-[20px] font-bold tracking-[-0.03em] truncate">{title}</h2>
            {headerExtra && <div className="mt-2 flex flex-wrap items-center gap-2">{headerExtra}</div>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close drawer"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line hover:bg-hover cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-6 py-5">{children}</div>
        {footer && (
          <div className="border-t border-line bg-panel px-6 py-3 flex flex-wrap items-center justify-between gap-2">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: ReactNode;
}

export function Modal({ open, onClose, title, subtitle, maxWidth = 'max-w-[540px]', children }: ModalProps) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <div className="fixed inset-0 bg-black/30 dark:bg-black/65" onClick={onClose} />
      <div
        className={cn(
          'relative z-10 w-full rounded-[12px] border border-line bg-bg text-fg p-6 shadow-[0_12px_40px_rgba(0,0,0,0.12)] max-h-[90vh] overflow-y-auto',
          maxWidth
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line pb-4 mb-4">
          <div>
            <h3 className="text-[18px] font-bold tracking-[-0.02em]">{title}</h3>
            {subtitle && <p className="mt-1 text-[13px] text-fg-2">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-line hover:bg-hover cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[12px] border border-dashed border-line-strong bg-panel/60 px-6 py-16 text-center">
      <div className="mb-5 h-16 w-20 kpi-asym-a border border-line bg-bg flex items-center justify-center">
        <span className="font-mono text-[11px] text-fg-3">00</span>
      </div>
      <h3 className="text-[24px] font-bold tracking-[-0.04em] text-fg">{title}</h3>
      <p className="mt-2 max-w-md text-[14px] text-fg-2">{description}</p>
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}
