import { X } from 'lucide-react';
import { useUIStore } from '@/src/store/ui';

export function ToastHost() {
  const toasts = useUIStore((s) => s.toasts);
  const dismiss = useUIStore((s) => s.dismissToast);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-[120] flex flex-col gap-2 w-[92vw] max-w-md pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto flex items-center justify-between gap-3 rounded-[8px] border border-ink-line bg-ink px-4 py-3 text-ink-fg shadow-[0_8px_32px_rgba(0,0,0,0.22)] animate-fade-rise"
        >
          <div className="min-w-0">
            <div className="text-[13px] font-medium leading-snug">{t.message}</div>
            <div className="font-mono text-[10px] tracking-[0.1em] text-white/50 mt-0.5">{t.time}</div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {t.undo && (
              <button
                onClick={() => {
                  t.undo?.();
                  dismiss(t.id);
                }}
                className="font-mono text-[11px] uppercase tracking-[0.08em] underline text-white hover:opacity-80 cursor-pointer"
              >
                Undo
              </button>
            )}
            <button onClick={() => dismiss(t.id)} aria-label="Dismiss toast" className="text-white/60 hover:text-white cursor-pointer">
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
