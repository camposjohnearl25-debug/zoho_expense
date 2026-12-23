import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface UIState {
  sidebarCollapsed: boolean;
  density: 'comfortable' | 'compact';
  theme: 'light' | 'dark';
  studioCursor: boolean;
  assistantOpen: boolean;
  assistantContext: string | null;
  commandOpen: boolean;
  offline: boolean;
  simFailNextSync: boolean;
  simLatencyMs: number;
  simPanelOpen: boolean;
  mobileMenuOpen: boolean;
  toasts: { id: string; message: string; time: string; undo?: () => void }[];
  setSidebarCollapsed: (v: boolean) => void;
  setDensity: (d: 'comfortable' | 'compact') => void;
  setTheme: (t: 'light' | 'dark') => void;
  setStudioCursor: (v: boolean) => void;
  setAssistantOpen: (v: boolean, context?: string | null) => void;
  setCommandOpen: (v: boolean) => void;
  setOffline: (v: boolean) => void;
  setSimFailNextSync: (v: boolean) => void;
  setSimLatencyMs: (ms: number) => void;
  setSimPanelOpen: (v: boolean) => void;
  setMobileMenuOpen: (v: boolean) => void;
  pushToast: (message: string, undo?: () => void) => void;
  dismissToast: (id: string) => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set, get) => ({
      sidebarCollapsed: false,
      density: 'comfortable',
      theme: 'light',
      studioCursor: false,
      assistantOpen: false,
      assistantContext: null,
      commandOpen: false,
      offline: false,
      simFailNextSync: false,
      simLatencyMs: 260,
      simPanelOpen: false,
      mobileMenuOpen: false,
      toasts: [],
      setSidebarCollapsed: (v) => set({ sidebarCollapsed: v }),
      setDensity: (d) => set({ density: d }),
      setTheme: (t) => {
        if (typeof document !== 'undefined') {
          document.documentElement.classList.toggle('dark', t === 'dark');
        }
        set({ theme: t });
      },
      setStudioCursor: (v) => set({ studioCursor: v }),
      setAssistantOpen: (v, context) =>
        set((s) => ({
          assistantOpen: v,
          assistantContext: context !== undefined ? context : s.assistantContext,
        })),
      setCommandOpen: (v) => set({ commandOpen: v }),
      setOffline: (v) => set({ offline: v }),
      setSimFailNextSync: (v) => set({ simFailNextSync: v }),
      setSimLatencyMs: (ms) => set({ simLatencyMs: ms }),
      setSimPanelOpen: (v) => set({ simPanelOpen: v }),
      setMobileMenuOpen: (v) => set({ mobileMenuOpen: v }),
      pushToast: (message, undo) => {
        const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const now = new Date();
        const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
        set({ toasts: [...get().toasts.slice(-2), { id, message, time, undo }] });
        setTimeout(() => {
          get().dismissToast(id);
        }, undo ? 5200 : 3800);
      },
      dismissToast: (id) =>
        set({ toasts: get().toasts.filter((t) => t.id !== id) }),
    }),
    {
      name: 'rare-expense-ui-v1',
      partialize: (s) => ({
        sidebarCollapsed: s.sidebarCollapsed,
        density: s.density,
        theme: s.theme,
        studioCursor: s.studioCursor,
      }),
    }
  )
);
