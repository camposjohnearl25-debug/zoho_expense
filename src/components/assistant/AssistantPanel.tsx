import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Send, Sparkles, X } from 'lucide-react';
import { aiApi } from '@/src/api/ai';
import { useUIStore } from '@/src/store/ui';

interface Msg {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  links?: { label: string; to: string }[];
}

const PROMPTS = [
  "What's waiting for my approval?",
  'How much did MSSI spend this quarter?',
  'Which advances are overdue?',
  'Check Zoho sync failures & conflicts',
  'What is the client dinner policy limit?',
];

export function AssistantPanel() {
  const navigate = useNavigate();
  const open = useUIStore((s) => s.assistantOpen);
  const context = useUIStore((s) => s.assistantContext);
  const setOpen = useUIStore((s) => s.setAssistantOpen);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const send = async (text: string) => {
    const clean = text.trim();
    if (!clean || busy) return;
    setMessages((m) => [...m, { id: `u-${Date.now()}`, role: 'user', text: clean }]);
    setInput('');
    setBusy(true);
    const res = await aiApi.chat(clean, context);
    setMessages((m) => [
      ...m,
      { id: `a-${Date.now()}`, role: 'assistant', text: res.text, links: res.links },
    ]);
    setBusy(false);
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 flex w-full max-w-[420px] flex-col border-l border-line bg-bg text-fg shadow-[0_12px_40px_rgba(0,0,0,0.16)]">
      <div className="flex items-center justify-between bg-ink px-5 py-4 text-ink-fg">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4" />
          <span className="font-mono text-[11px] uppercase tracking-[0.12em]">Ask RARE</span>
        </div>
        <button
          onClick={() => setOpen(false)}
          aria-label="Close assistant"
          className="text-white/70 hover:text-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {context && (
        <div className="border-b border-line bg-panel px-5 py-2 flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-fg-2">
            Context: {context}
          </span>
          <button
            onClick={() => setOpen(true, null)}
            className="font-mono text-[10px] uppercase underline text-fg-3 cursor-pointer"
          >
            Clear
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto p-5 space-y-5">
        {messages.length === 0 ? (
          <div className="space-y-4 pt-4">
            <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-fg-3">
              Suggested prompts
            </p>
            {PROMPTS.map((p) => (
              <button
                key={p}
                onClick={() => send(p)}
                className="block w-full border-b border-line pb-3 text-left text-[18px] font-bold tracking-[-0.03em] text-fg hover:opacity-60 transition-opacity cursor-pointer"
              >
                {p}
              </button>
            ))}
          </div>
        ) : (
          messages.map((m) => (
            <div key={m.id} className="space-y-2">
              {m.role === 'user' ? (
                <p className="text-[14px] font-semibold text-fg">{m.text}</p>
              ) : (
                <div className="border-l border-line-strong pl-3 space-y-2">
                  <p className="text-[14px] leading-[1.55] text-fg-2">{m.text}</p>
                  {m.links && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {m.links.map((lk) => (
                        <button
                          key={lk.to}
                          onClick={() => {
                            setOpen(false);
                            navigate(lk.to);
                          }}
                          className="inline-flex items-center gap-1 rounded-[5px] border border-line-strong px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.06em] hover:bg-hover cursor-pointer"
                        >
                          {lk.label}
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
        {busy && <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-fg-3">Thinking…</div>}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="border-t border-line p-4 flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about approvals, spend, policies…"
          className="h-10 flex-1 rounded-[6px] border border-line-strong bg-bg px-3 text-[13px] text-fg outline-none focus:border-fg"
        />
        <button
          type="submit"
          aria-label="Send message"
          className="flex h-10 w-10 items-center justify-center rounded-[6px] bg-fg text-bg hover:opacity-85 cursor-pointer"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
