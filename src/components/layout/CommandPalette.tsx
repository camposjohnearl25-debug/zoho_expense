import { useEffect } from 'react';
import { Command } from 'cmdk';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CheckSquare,
  CreditCard,
  FileText,
  Home,
  Plus,
  Receipt,
  RefreshCw,
  ScanLine,
  Settings,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { useUIStore } from '@/src/store/ui';

export function CommandPalette() {
  const navigate = useNavigate();
  const open = useUIStore((s) => s.commandOpen);
  const setOpen = useUIStore((s) => s.setCommandOpen);
  const setAssistantOpen = useUIStore((s) => s.setAssistantOpen);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!useUIStore.getState().commandOpen);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setAssistantOpen(!useUIStore.getState().assistantOpen);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen, setAssistantOpen]);

  if (!open) return null;

  const go = (to: string) => {
    setOpen(false);
    navigate(to);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[14vh] px-4">
      <div className="fixed inset-0 bg-black/35 backdrop-blur-[1px]" onClick={() => setOpen(false)} />
      <Command className="relative z-10 w-full max-w-[620px] overflow-hidden rounded-[12px] border border-line bg-bg text-fg shadow-[0_16px_48px_rgba(0,0,0,0.2)]">
        <Command.Input
          autoFocus
          placeholder="Search commands, modules, or actions…"
          className="h-12 w-full border-b border-line bg-bg px-4 text-[14px] text-fg outline-none placeholder:text-fg-3"
        />
        <Command.List className="max-h-[360px] overflow-y-auto p-2">
          <Command.Empty className="py-8 text-center text-[13px] text-fg-3">
            No matching commands.
          </Command.Empty>
          <Command.Group heading="Quick Actions" className="mono-meta px-2 py-1.5 text-fg-3">
            <Command.Item onSelect={() => go('/expenses/scan')} className="flex items-center gap-3 rounded-md px-3 py-2 text-[13px] font-sans normal-case tracking-normal text-fg cursor-pointer aria-selected:bg-hover">
              <ScanLine className="h-4 w-4 text-fg-2" /> Scan receipts (AI OCR)
            </Command.Item>
            <Command.Item onSelect={() => go('/expenses?new=1')} className="flex items-center gap-3 rounded-md px-3 py-2 text-[13px] font-sans normal-case tracking-normal text-fg cursor-pointer aria-selected:bg-hover">
              <Plus className="h-4 w-4 text-fg-2" /> New expense
            </Command.Item>
            <Command.Item onSelect={() => { setOpen(false); setAssistantOpen(true); }} className="flex items-center gap-3 rounded-md px-3 py-2 text-[13px] font-sans normal-case tracking-normal text-fg cursor-pointer aria-selected:bg-hover">
              <Sparkles className="h-4 w-4 text-fg-2" /> Open Ask RARE Assistant (⌘J)
            </Command.Item>
          </Command.Group>
          <Command.Group heading="Navigate" className="mono-meta px-2 py-1.5 mt-2 text-fg-3">
            {[
              { label: 'Home Dashboard', to: '/', Icon: Home },
              { label: 'Expenses', to: '/expenses', Icon: Receipt },
              { label: 'Expense Reports', to: '/reports', Icon: FileText },
              { label: 'Approvals Inbox', to: '/approvals', Icon: CheckSquare },
              { label: 'Revolving Funds', to: '/funds', Icon: Wallet },
              { label: 'Corporate Cards', to: '/cards', Icon: CreditCard },
              { label: 'Analytics', to: '/analytics', Icon: BarChart3 },
              { label: 'Zoho Sync Center', to: '/sync', Icon: RefreshCw },
              { label: 'Admin Settings', to: '/settings', Icon: Settings },
            ].map(({ label, to, Icon }) => (
              <Command.Item
                key={to}
                onSelect={() => go(to)}
                className="flex items-center gap-3 rounded-md px-3 py-2 text-[13px] font-sans normal-case tracking-normal text-fg cursor-pointer aria-selected:bg-hover"
              >
                <Icon className="h-4 w-4 text-fg-2" /> {label}
              </Command.Item>
            ))}
          </Command.Group>
        </Command.List>
      </Command>
    </div>
  );
}
