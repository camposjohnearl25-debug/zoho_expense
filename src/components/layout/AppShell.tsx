import { useEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Banknote,
  BarChart3,
  Bell,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileText,
  History,
  Home,
  LogOut,
  Menu,
  Plane,
  Plus,
  Receipt,
  RefreshCw,
  ScanLine,
  Search,
  Settings,
  ShoppingCart,
  Sparkles,
  User,
  Wallet,
  WifiOff,
  X,
} from 'lucide-react';
import { useDb } from '@/src/hooks/useDbData';
import { useSessionStore } from '@/src/store/session';
import { useUIStore } from '@/src/store/ui';
import { isAdmin, isApprover } from '@/src/lib/permissions';
import { cn } from '@/src/lib/cn';
import { resetDb } from '@/src/api/mock/db';
import { StudioCursor } from '@/src/components/motion/StudioCursor';
import { CommandPalette } from '@/src/components/layout/CommandPalette';
import { AssistantPanel } from '@/src/components/assistant/AssistantPanel';
import { ToastHost } from '@/src/components/ui/ToastHost';
import type { RoleCode } from '@/src/types';

interface NavGroup {
  header: string;
  items: { label: string; to: string; icon: typeof Home; createTo?: string; badge?: number; visible?: boolean }[];
}

export function AppShell({ children }: { children: ReactNode }) {
  const db = useDb();
  const navigate = useNavigate();
  const location = useLocation();
  const { userId, activeRole, zohoOrgScope, setActiveRole, setZohoOrgScope, logout } = useSessionStore();
  const {
    sidebarCollapsed,
    setSidebarCollapsed,
    studioCursor,
    setCommandOpen,
    setAssistantOpen,
    offline,
    setOffline,
    simFailNextSync,
    setSimFailNextSync,
    simPanelOpen,
    setSimPanelOpen,
    mobileMenuOpen,
    setMobileMenuOpen,
    pushToast,
  } = useUIStore();
  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const [headerSearch, setHeaderSearch] = useState('');
  const [searchScope, setSearchScope] = useState('Expenses');
  const [myViewOpen, setMyViewOpen] = useState(false);
  const headerSearchRef = useRef<HTMLInputElement>(null);
  const newMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const focusSearch = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
        event.preventDefault();
        headerSearchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);

  useEffect(() => {
    const closeOnOutsidePointer = (event: PointerEvent) => {
      if (!newMenuRef.current?.contains(event.target as Node)) setNewMenuOpen(false);
    };
    document.addEventListener('pointerdown', closeOnOutsidePointer);
    return () => document.removeEventListener('pointerdown', closeOnOutsidePointer);
  }, []);

  const roles: RoleCode[] = activeRole === 'admin' ? ['admin', 'approver', 'employee'] : activeRole === 'approver' ? ['approver', 'employee'] : [activeRole];
  const user = db.employees.find((e) => e.id === userId) ?? db.employees[0];
  const pendingApprovals = db.reports.filter((r) => r.status === 'in_approval' || r.status === 'submitted').length;
  const unreadNotifs = db.notifications.filter((n) => !n.read).length;
  const failedSyncCount = db.syncJobs.filter((j) => j.state === 'failed').length;
  const activeOrg = zohoOrgScope === 'all' ? null : db.zohoOrgs.find((z) => z.id === zohoOrgScope);
  const isHomePage = location.pathname === '/';

  const groups: NavGroup[] = [
    {
      header: 'Workspace',
      items: [
        { label: 'Home', to: '/', icon: Home, visible: true },
        { label: 'Expenses', to: '/expenses', icon: Receipt, createTo: '/expenses?new=1', visible: true },
        { label: 'Reports', to: '/reports', icon: FileText, createTo: '/reports?new=1', visible: true },
        { label: 'Trips', to: '/trips', icon: Plane, createTo: '/trips?new=1', visible: true },
        { label: 'Advances', to: '/advances', icon: Banknote, createTo: '/advances?new=1', visible: true },
        { label: 'Purchase Requests', to: '/purchase-requests', icon: ShoppingCart, createTo: '/purchase-requests?new=1', visible: true },
      ],
    },
    {
      header: 'Review',
      items: [
        { label: 'Approvals', to: '/approvals', icon: CheckSquare, badge: pendingApprovals, visible: isApprover(roles) },
      ],
    },
    {
      header: 'Finance',
      items: [
        { label: 'Reimbursements', to: '/reimbursements', icon: Banknote, visible: isAdmin(roles) || roles.includes('auditor') },
        { label: 'Revolving Funds', to: '/funds', icon: Wallet, visible: isAdmin(roles) || roles.includes('auditor') || user.id === 'emp-019' },
        { label: 'Cards', to: '/cards', icon: CreditCard, visible: true },
      ],
    },
    {
      header: 'Insights',
      items: [
        { label: 'Analytics', to: '/analytics', icon: BarChart3, visible: true },
      ],
    },
    {
      header: 'Admin',
      items: [
        { label: 'Settings', to: '/settings', icon: Settings, visible: isAdmin(roles) || roles.includes('auditor') },
        { label: 'Sync Center', to: '/sync', icon: RefreshCw, badge: failedSyncCount, visible: isAdmin(roles) || roles.includes('auditor') },
        { label: 'Audit Log', to: '/audit', icon: History, visible: isAdmin(roles) || roles.includes('auditor') },
      ],
    },
  ].filter((g) => g.items.some((it) => it.visible));

  const crumb = location.pathname === '/' ? 'Home' : location.pathname.replace(/^\//, '').split('/')[0].replace(/-/g, ' ');

  return (
    <div className="min-h-screen flex bg-bg text-fg">
      <StudioCursor enabled={studioCursor} />
      <CommandPalette />
      <AssistantPanel />
      <ToastHost />

      {/* Desktop sidebar */}
      <aside
        className={cn(
          'hidden md:flex flex-col shrink-0 bg-[#f7f7ff] text-[#202b43] border-r border-[#e5e7f0] transition-[width] duration-300 sticky top-0 h-screen',
          sidebarCollapsed ? 'w-[68px]' : 'w-[244px]'
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-[#e5e7f0] px-4">
          <button
            onClick={() => navigate('/')}
            className="text-[22px] font-bold tracking-tighter text-[#a51f2b] cursor-pointer"
          >
            {sidebarCollapsed ? 'r.' : 'rare.'}
          </button>
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            aria-label="Toggle sidebar"
            className="text-[#7a849a] hover:text-[#26334a] cursor-pointer"
          >
            {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5">
          {groups.map((g) => (
            <div key={g.header}>
              {!sidebarCollapsed && (
                <div className="mono-meta text-[10px] text-[#858da2] px-2.5 mb-2">{g.header}</div>
              )}
              <div className="space-y-0.5">
                {g.items
                  .filter((it) => it.visible)
                  .map(({ label, to, createTo, icon: Icon, badge }) => {
                    const isActive = to === '/'
                      ? location.pathname === '/'
                      : location.pathname === to || location.pathname.startsWith(`${to}/`);
                    const createLabel = label === 'Expenses' ? 'expense' : label === 'Reports' ? 'report' : label === 'Trips' ? 'trip' : label === 'Advances' ? 'advance' : 'purchase request';
                    return <div key={to} className="group flex overflow-hidden rounded-[7px]">
                      <NavLink
                        to={to}
                        end={to === '/'}
                        className={({ isActive }) =>
                          cn(
                            'flex min-w-0 flex-1 items-center gap-2 py-2 text-[13px] font-medium transition-colors duration-180',
                            sidebarCollapsed ? 'justify-center px-0' : 'justify-between px-2.5',
                            isActive
                              ? 'bg-[#3b82f6] text-white'
                              : 'text-[#26334a] hover:bg-[#ececf8]'
                          )
                        }
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon className="h-4 w-4 shrink-0" strokeWidth={1.6} />
                          {!sidebarCollapsed && <span className="truncate">{label}</span>}
                        </span>
                        {!sidebarCollapsed && badge !== undefined && badge > 0 && (
                          <span className="font-mono text-[10px] tabular-nums opacity-75">{badge}</span>
                        )}
                      </NavLink>
                      {createTo && (
                        <button
                          type="button"
                          onClick={() => navigate(createTo)}
                          aria-label={`Create ${createLabel}`}
                          title={`Create ${createLabel}`}
                          className={cn(
                            'flex shrink-0 items-center justify-center transition-[opacity,background-color,color] focus-visible:opacity-100 focus-visible:pointer-events-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#1d4ed8]',
                            sidebarCollapsed ? 'w-5' : 'w-8',
                            isActive
                              ? 'pointer-events-auto bg-[#3b82f6] text-white opacity-100'
                              : 'pointer-events-none bg-white text-[#3b82f6] opacity-0 group-hover:pointer-events-auto group-hover:bg-[#3b82f6] group-hover:text-white group-hover:opacity-100'
                          )}
                        >
                          <Plus className="h-4 w-4" strokeWidth={2} />
                        </button>
                      )}
                    </div>;
                  })}
              </div>
            </div>
          ))}
        </div>

        {/* Role Switcher & User Card */}
        <div className="border-t border-[#e5e7f0] p-3 space-y-2.5">
          {!sidebarCollapsed && (
            <div className="rounded-[6px] border border-[#e1e4ee] p-2">
              <div className="mono-meta text-[9px] text-[#858da2] mb-1.5">Active Role</div>
              <select
                value={activeRole}
                onChange={(e) => {
                  const r = e.target.value as RoleCode;
                  setActiveRole(r);
                  pushToast(`Switched view to ${r.toUpperCase()}`);
                }}
                className="w-full bg-transparent text-[12px] font-medium text-[#26334a] outline-none cursor-pointer"
              >
                <option value="admin">Finance Admin</option>
                <option value="approver">Approver (Manager)</option>
                <option value="employee">Employee</option>
                <option value="auditor">Auditor (Read-only)</option>
              </select>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            <button
              onClick={() => navigate('/profile')}
              className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-85 cursor-pointer"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#e7ebf7] text-[11px] font-bold text-[#26334a]">
                {user.first_name[0]}{user.last_name[0]}
              </span>
              {!sidebarCollapsed && (
                <span className="min-w-0">
                  <div className="text-[12px] font-semibold text-[#26334a] truncate">
                    {user.first_name} {user.last_name}
                  </div>
                  <div className="font-mono text-[10px] text-[#858da2] truncate uppercase">
                    {activeRole}
                  </div>
                </span>
              )}
            </button>
            {!sidebarCollapsed && (
              <button
                onClick={() => {
                  logout();
                  navigate('/login');
                }}
                aria-label="Sign out"
                className="text-[#858da2] hover:text-[#26334a] cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {!isHomePage && offline && (
          <div className="flex items-center justify-center gap-2 bg-ink px-4 py-2 font-mono text-[11px] uppercase tracking-[0.1em] text-white">
            <WifiOff className="h-3.5 w-3.5" />
            Offline · Changes will save when you reconnect
          </div>
        )}

        {/* Solid White Topbar */}
        {!isHomePage && <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-line bg-bg px-4 md:px-6">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => navigate('/')}
              className="md:hidden text-[20px] font-bold tracking-tighter text-fg whitespace-nowrap shrink-0"
            >
              rare.
            </button>
            <div className="hidden md:flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.1em] text-fg-3 truncate">
              <span>RARE</span>
              <span>/</span>
              <span className="text-fg font-medium">{crumb}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Global expense search */}
            <div className="hidden sm:flex h-8 items-center rounded-[6px] border border-line-strong bg-bg">
              <select
                value={searchScope}
                onFocus={() => setNewMenuOpen(false)}
                onChange={(event) => { setSearchScope(event.target.value); setNewMenuOpen(false); }}
                aria-label="Search scope"
                className="h-full border-r border-line bg-transparent px-1.5 text-[10px] text-fg-3 outline-none cursor-pointer"
              >
                <option>Expenses</option>
                <option>Reports</option>
                <option>All</option>
              </select>
              <Search className="ml-2 h-3.5 w-3.5 text-fg-3" />
              <input
                ref={headerSearchRef}
                value={headerSearch}
                onFocus={() => setNewMenuOpen(false)}
                onChange={(event) => setHeaderSearch(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') navigate(`/expenses?query=${encodeURIComponent(headerSearch)}&scope=${searchScope}`);
                }}
                placeholder="Search in Expenses ( / )"
                className="h-full w-[190px] bg-transparent px-2 text-[12px] text-fg outline-none"
              />
            </div>

            {/* Zoho Org Switcher */}
            <div className="relative hidden md:flex h-10 flex-col justify-center">
              <select
                value={zohoOrgScope}
                onFocus={() => setNewMenuOpen(false)}
                onChange={(e) => { setZohoOrgScope(e.target.value); setNewMenuOpen(false); }}
                aria-label="Organization"
                className="h-5 max-w-[180px] bg-transparent text-[11px] font-medium text-fg outline-none cursor-pointer"
              >
                <option value="all">[Company Name]</option>
                {db.zohoOrgs.map((org) => (
                  <option key={org.id} value={org.id}>{org.code} · {org.name}</option>
                ))}
              </select>
              <button onClick={() => { setMyViewOpen(!myViewOpen); setNewMenuOpen(false); }} className="h-4 text-left text-[10px] text-fg-3 hover:text-fg cursor-pointer">My View⌄</button>
              {myViewOpen && (
                <div className="absolute right-0 top-10 z-30 w-36 rounded-[6px] border border-line bg-bg p-1 shadow">
                  <button onClick={() => { setZohoOrgScope('all'); setMyViewOpen(false); }} className="w-full p-2 text-left text-[12px] hover:bg-hover">My View</button>
                  <button onClick={() => { setZohoOrgScope('all'); setMyViewOpen(false); }} className="w-full p-2 text-left text-[12px] hover:bg-hover">All Organizations</button>
                </div>
              )}
            </div>

            {/* + New Dropdown */}
            <div ref={newMenuRef} className="relative">
              <button
                onClick={() => setNewMenuOpen((v) => !v)}
                aria-label="Quick create"
                title="Quick create"
                className="flex h-8 w-8 items-center justify-center rounded-[6px] bg-[#2f78e9] text-[12px] font-medium text-white hover:opacity-85 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              {newMenuOpen && (
                <div className="absolute right-0 top-10 z-30 w-52 rounded-[8px] border border-line bg-bg p-1.5 shadow-[0_8px_32px_rgba(0,0,0,0.08)]">
                    {[
                      { label: 'Scan receipts (AI)', to: '/expenses/scan', Icon: ScanLine },
                      { label: 'New expense', to: '/expenses?new=1', Icon: Receipt },
                      { label: 'New report', to: '/reports?new=1', Icon: FileText },
                      { label: 'New trip', to: '/trips?new=1', Icon: Plane },
                      { label: 'Cash advance', to: '/advances?new=1', Icon: Banknote },
                      { label: 'Purchase request', to: '/purchase-requests?new=1', Icon: ShoppingCart },
                    ].map(({ label, to, Icon }) => (
                      <button
                        key={to}
                        onClick={() => {
                          setNewMenuOpen(false);
                          navigate(to);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-[5px] px-2.5 py-2 text-left text-[13px] text-fg hover:bg-hover cursor-pointer"
                      >
                        <Icon className="h-4 w-4 text-fg-2" />
                        {label}
                      </button>
                    ))}
                    <div className="my-1 border-t border-line" />
                    <button
                      onClick={() => {
                        setNewMenuOpen(false);
                        navigate('/notifications');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-[5px] px-2.5 py-2 text-left text-[13px] text-fg hover:bg-hover cursor-pointer"
                    >
                      <Bell className="h-4 w-4 text-fg-2" />
                      Notifications
                    </button>
                    <button
                      onClick={() => {
                        setNewMenuOpen(false);
                        setAssistantOpen(true);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-[5px] px-2.5 py-2 text-left text-[13px] text-fg hover:bg-hover cursor-pointer"
                    >
                      <Sparkles className="h-4 w-4 text-fg-2" />
                      Ask RARE AI
                    </button>
                    <button
                      onClick={() => {
                        setNewMenuOpen(false);
                        navigate('/settings');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-[5px] px-2.5 py-2 text-left text-[13px] text-fg hover:bg-hover cursor-pointer"
                    >
                      <Settings className="h-4 w-4 text-fg-2" />
                      Settings
                    </button>
                    <button
                      onClick={() => {
                        setNewMenuOpen(false);
                        navigate('/profile');
                      }}
                      className="flex w-full items-center gap-2.5 rounded-[5px] px-2.5 py-2 text-left text-[13px] text-fg hover:bg-hover cursor-pointer"
                    >
                      <User className="h-4 w-4 text-fg-2" />
                      Profile
                    </button>
                </div>
              )}
            </div>

            <button
              onClick={() => { setNewMenuOpen(false); navigate('/notifications'); }}
              aria-label="Notifications"
              className="relative hidden xl:flex h-8 w-8 items-center justify-center rounded-[6px] border border-line hover:bg-hover cursor-pointer"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifs > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#d92d20] px-1 font-mono text-[9px] text-white">
                  {unreadNotifs}
                </span>
              )}
            </button>

            <button
              onClick={() => { setNewMenuOpen(false); setAssistantOpen(true); }}
              aria-label="Ask RARE AI"
              className="hidden xl:flex h-8 items-center gap-1 rounded-[6px] border border-line-strong px-2.5 text-[12px] font-medium hover:bg-hover cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Ask</span>
            </button>

            <button
              onClick={() => { setNewMenuOpen(false); navigate('/settings'); }}
              aria-label="Settings"
              title="Settings"
              className="hidden xl:flex h-8 w-8 items-center justify-center rounded-[6px] border border-line hover:bg-hover cursor-pointer"
            >
              <Settings className="h-4 w-4" />
            </button>

            <button
              onClick={() => { setNewMenuOpen(false); navigate('/profile'); }}
              aria-label="User profile"
              title="User profile"
              className="hidden xl:flex h-8 w-8 items-center justify-center rounded-full border border-line bg-panel text-fg-2 hover:bg-hover cursor-pointer"
            >
              <User className="h-4 w-4" />
            </button>
          </div>
        </header>}

        {/* Active Org Context Strip (when scoped) */}
        {!isHomePage && activeOrg && (
          <div className="flex items-center justify-between border-b border-line bg-panel px-4 md:px-6 py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-fg-2">
            <span>Scoped to {activeOrg.code} · {activeOrg.name} ({activeOrg.data_center})</span>
            <button onClick={() => setZohoOrgScope('all')} className="underline hover:text-fg cursor-pointer">
              Show all 10 orgs
            </button>
          </div>
        )}

        {/* Viewport Content */}
        <main className={isHomePage ? 'w-full flex-1 p-0' : 'mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 pb-24 md:px-8 md:py-8 md:pb-10'}>
          {children}
        </main>
      </div>

      {/* Floating Simulator Button (bottom-left on desktop) */}
      {!isHomePage && <div className="fixed bottom-4 left-4 z-40 hidden md:block">
        {simPanelOpen ? (
          <div className="w-60 rounded-[10px] border border-ink-line bg-ink p-3.5 text-ink-fg shadow-[0_12px_32px_rgba(0,0,0,0.3)] space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[10px] uppercase tracking-[0.1em]">SIM Controls</span>
              <button onClick={() => setSimPanelOpen(false)} className="text-white/60 hover:text-white cursor-pointer">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <label className="flex items-center justify-between text-[12px] text-white/80 cursor-pointer">
              <span>Fail next sync</span>
              <input type="checkbox" checked={simFailNextSync} onChange={(e) => setSimFailNextSync(e.target.checked)} />
            </label>
            <label className="flex items-center justify-between text-[12px] text-white/80 cursor-pointer">
              <span>Offline mode</span>
              <input type="checkbox" checked={offline} onChange={(e) => setOffline(e.target.checked)} />
            </label>
            <button
              onClick={() => {
                resetDb();
                pushToast('Demo data reset to initial seed.');
              }}
              className="w-full rounded-[5px] border border-white/20 py-1.5 font-mono text-[10px] uppercase tracking-[0.08em] hover:bg-white/10 cursor-pointer"
            >
              Reset demo data
            </button>
          </div>
        ) : (
          <button
            onClick={() => setSimPanelOpen(true)}
            className="rounded-[6px] border border-ink-line bg-ink px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.1em] text-white/80 hover:text-white cursor-pointer"
          >
            SIM
          </button>
        )}
      </div>}

      {/* Mobile Bottom Tab Bar */}
      <nav className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-center justify-around border-t border-line bg-bg md:hidden">
        <NavLink to="/" end className={({ isActive }) => cn('flex flex-col items-center gap-0.5 text-[10px] font-medium', isActive ? 'text-fg' : 'text-fg-3')}>
          <Home className="h-5 w-5" /> Home
        </NavLink>
        <NavLink to="/expenses" className={({ isActive }) => cn('flex flex-col items-center gap-0.5 text-[10px] font-medium', isActive ? 'text-fg' : 'text-fg-3')}>
          <Receipt className="h-5 w-5" /> Expenses
        </NavLink>
        <button
          onClick={() => navigate('/expenses/scan')}
          aria-label="Scan receipt"
          className="flex h-11 w-11 items-center justify-center rounded-full bg-fg text-bg -mt-3 shadow-md"
        >
          <Plus className="h-5 w-5" />
        </button>
        <NavLink to={isApprover(roles) ? '/approvals' : '/reports'} className={({ isActive }) => cn('flex flex-col items-center gap-0.5 text-[10px] font-medium', isActive ? 'text-fg' : 'text-fg-3')}>
          {isApprover(roles) ? <CheckSquare className="h-5 w-5" /> : <FileText className="h-5 w-5" />}
          {isApprover(roles) ? 'Approvals' : 'Reports'}
        </NavLink>
        <button
          onClick={() => setMobileMenuOpen(true)}
          className="flex flex-col items-center gap-0.5 text-[10px] font-medium text-fg-3"
        >
          <Menu className="h-5 w-5" /> More
        </button>
      </nav>

      {/* Mobile Fullscreen Editorial More Menu */}
      {!isHomePage && mobileMenuOpen && (
        <div className="fixed inset-0 z-[80] flex flex-col bg-ink p-6 text-ink-fg md:hidden overflow-y-auto">
          <div className="flex items-center justify-between mb-8">
            <span className="text-[22px] font-bold tracking-tighter">rare.</span>
            <button onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">
              <X className="h-6 w-6" />
            </button>
          </div>
          <div className="flex flex-col gap-3 flex-1">
            {[
              { label: 'Trips', to: '/trips' },
              { label: 'Advances', to: '/advances' },
              { label: 'Purchase Requests', to: '/purchase-requests' },
              { label: 'Reimbursements', to: '/reimbursements' },
              { label: 'Revolving Funds', to: '/funds' },
              { label: 'Cards', to: '/cards' },
              { label: 'Analytics', to: '/analytics' },
              { label: 'Sync Center', to: '/sync' },
              { label: 'Settings', to: '/settings' },
              { label: 'Profile', to: '/profile' },
            ].map((item) => (
              <button
                key={item.to}
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate(item.to);
                }}
                className="text-left text-[30px] font-bold tracking-[-0.04em] leading-tight hover:opacity-60"
              >
                {item.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => {
              setMobileMenuOpen(false);
              navigate('/profile');
            }}
            className="mt-6 flex items-center gap-2 border-t border-white/10 pt-4 text-[13px] text-white/70"
          >
            <User className="h-4 w-4" /> {user.first_name} {user.last_name} ({activeRole})
          </button>
        </div>
      )}
    </div>
  );
}
