import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowUpRight, Plus, X } from 'lucide-react';
import { RevealText } from '@/src/components/motion/RevealText';
import { StudioCursor } from '@/src/components/motion/StudioCursor';
import { useSessionStore } from '@/src/store/session';
import { useUIStore } from '@/src/store/ui';
import type { RoleCode } from '@/src/types';

const MARQUEE_CARDS = [
  {
    id: 'm1',
    title: 'Receipt Capture',
    sub: 'OCR · AR / EN',
    img: '/mock-receipts/receipt-arabic.svg',
    radius: 'radius-asym-a',
  },
  {
    id: 'm2',
    title: 'Global Airfare',
    sub: 'TRIPS · DXB → BOM',
    img: '/mock-receipts/receipt-flight.svg',
    radius: 'radius-asym-b',
  },
  {
    id: 'm3',
    title: 'Client Dining',
    sub: 'POLICY · POL-MEAL-300',
    img: '/mock-receipts/receipt-dining.svg',
    radius: 'radius-asym-c',
  },
  {
    id: 'm4',
    title: 'Hotel Folios',
    sub: 'GULFOOD 2026',
    img: '/mock-receipts/receipt-hotel.svg',
    radius: 'radius-asym-a',
  },
  {
    id: 'm5',
    title: 'Cold-Chain Courier',
    sub: 'LOGISTICS · MSSI',
    img: '/mock-receipts/receipt-courier.svg',
    radius: 'radius-asym-b',
  },
  {
    id: 'm6',
    title: 'Packaging Stock',
    sub: 'PR · 4-LEVEL FLOW',
    img: '/mock-receipts/receipt-packaging.svg',
    radius: 'radius-asym-c',
  },
];

const SHOWCASE_PROJECTS = [
  {
    title: 'Multi-Org Zoho Sync',
    category: 'Infrastructure',
    year: '2026',
    img: '/mock-receipts/receipt-hotel.svg',
    desc: 'Two-way API and HMAC webhook orchestration across 10 live Zoho Expense organizations.',
    role: 'admin' as RoleCode,
    to: '/sync',
  },
  {
    title: 'AI Receipt & Policy Engine',
    category: 'Automation',
    year: '2026',
    img: '/mock-receipts/receipt-arabic.svg',
    desc: 'Instant Arabic and English receipt extraction with bounding-box audit and live policy flags.',
    role: 'employee' as RoleCode,
    to: '/expenses/scan',
  },
  {
    title: 'Four-Level Approvals',
    category: 'Governance',
    year: '2026',
    img: '/mock-receipts/receipt-packaging.svg',
    desc: 'Director to Associate approval routing for Purchase Requests, Trips, Advances, and Reports.',
    role: 'approver' as RoleCode,
    to: '/approvals',
  },
  {
    title: 'Branch & Ledger Analytics',
    category: 'Accounting',
    year: '2026',
    img: '/mock-receipts/receipt-flight.svg',
    desc: 'Monochrome executive reporting spanning RARE and MSSI business types, funds, and SQL views.',
    role: 'admin' as RoleCode,
    to: '/analytics',
  },
];

const DEMO_ACCOUNTS: Array<{ email: string; role: RoleCode; label: string; desc: string }> = [
  { email: 'admin@rare.demo', role: 'admin', label: 'Finance Admin', desc: 'Full workspace, Sync Center, Reimbursements & Settings' },
  { email: 'approver@rare.demo', role: 'approver', label: 'Manager / Approver', desc: 'Approvals inbox, team spend, Reports & Trips' },
  { email: 'employee@rare.demo', role: 'employee', label: 'Employee', desc: 'Own expenses, Receipt Scanner, Advances & PRs' },
  { email: 'auditor@rare.demo', role: 'auditor', label: 'Auditor', desc: 'Read-only inspection across all records & Audit Log' },
];

export function LoginPage() {
  const navigate = useNavigate();
  const login = useSessionStore((s) => s.login);
  const pushToast = useUIStore((s) => s.pushToast);
  const [email, setEmail] = useState('admin@rare.demo');
  const [menuOpen, setMenuOpen] = useState(false);

  const handleEnter = (targetEmail: string, role?: RoleCode, destination = '/') => {
    login(targetEmail, role);
    pushToast(`Signed in as ${targetEmail}`);
    navigate(destination);
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#000000] overflow-x-hidden">
      <StudioCursor enabled />

      {/* Fixed mix-blend-mode: difference Navigation Header */}
      <header
        className="fixed inset-x-0 top-0 z-50 flex items-center justify-between px-6 py-6 md:px-12"
        style={{ mixBlendMode: 'difference' }}
      >
        <a
          href="#top"
          className="text-[24px] font-bold tracking-tighter text-white whitespace-nowrap shrink-0"
        >
          rare.
        </a>
        <button
          onClick={() => setMenuOpen((v) => !v)}
          aria-label="Toggle menu"
          className="flex h-11 w-11 items-center justify-center rounded-full border border-white/40 text-white transition-transform duration-500 cursor-pointer"
          style={{
            transform: menuOpen ? 'rotate(45deg)' : 'rotate(0deg)',
            transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)',
          }}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
        </button>
      </header>

      {/* Fullscreen Editorial Menu Overlay */}
      {menuOpen && (
        <div className="fixed inset-0 z-40 flex flex-col justify-between bg-[#0A0A0A] px-6 py-28 text-white md:px-16">
          <nav className="flex flex-col gap-3">
            {[
              { label: 'Enter Workspace', action: () => handleEnter('admin@rare.demo', 'admin', '/') },
              { label: 'Receipt Scanner', action: () => handleEnter('employee@rare.demo', 'employee', '/expenses/scan') },
              { label: 'Approvals Inbox', action: () => handleEnter('approver@rare.demo', 'approver', '/approvals') },
              { label: 'Zoho Sync Center', action: () => handleEnter('admin@rare.demo', 'admin', '/sync') },
            ].map((item, idx) => (
              <button
                key={item.label}
                onClick={() => {
                  setMenuOpen(false);
                  item.action();
                }}
                className="group text-left text-[clamp(36px,7vw,84px)] font-bold leading-[0.95] tracking-[-0.05em] hover:opacity-60 transition-opacity duration-500 cursor-pointer"
              >
                <span className="font-mono text-[13px] tracking-[0.1em] text-white/40 mr-4 align-middle">
                  0{idx + 1}
                </span>
                <RevealText text={item.label} mode="word" delayStart={idx * 70} />
              </button>
            ))}
          </nav>
          <div className="border-t border-white/10 pt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-[13px] text-white/60">
            <span className="font-mono uppercase tracking-[0.1em]">Rare Global Food Trading Corp.</span>
            <span className="font-mono uppercase tracking-[0.1em]">RARE Expense Platform · 2026</span>
          </div>
        </div>
      )}

      {/* Hero Section */}
      <section id="top" className="min-h-[82vh] flex flex-col items-center justify-center px-6 pt-28 pb-16 text-center">
        <div className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#525252] mb-6">
          Rare Global Food Trading Corp.
        </div>
        <h1 className="text-[clamp(56px,12vw,168px)] font-bold leading-[0.88] tracking-[-0.05em] text-[#000000] select-none">
          <RevealText text="Spend, sorted." mode="letter" stagger={28} />
        </h1>
        <p className="mt-8 max-w-xl text-[clamp(18px,2vw,24px)] font-normal leading-[1.4] tracking-[-0.02em] text-[#525252]">
          Expenses, approvals, revolving funds and Zoho Expense sync across RARE and MSSI operations.
        </p>

        {/* Sign-in Card */}
        <div className="mt-12 w-full max-w-[460px] rounded-[16px] border border-black/10 bg-white p-6 md:p-8 text-left">
          <button
            onClick={() => handleEnter(email || 'admin@rare.demo')}
            className="flex h-11 w-full items-center justify-center gap-3 rounded-[6px] bg-[#000000] text-[14px] font-medium text-white transition-all duration-500 hover:bg-[#262626] cursor-pointer"
            style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
          >
            <span className="grid grid-cols-2 gap-[2px] h-3.5 w-3.5">
              <span className="bg-white" />
              <span className="bg-white/80" />
              <span className="bg-white/80" />
              <span className="bg-white" />
            </span>
            Continue with Microsoft
          </button>

          <div className="my-5 flex items-center gap-3">
            <div className="h-[1px] flex-1 bg-black/10" />
            <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#737373]">or</span>
            <div className="h-[1px] flex-1 bg-black/10" />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleEnter(email);
            }}
            className="flex flex-col gap-3"
          >
            <label className="text-[12px] font-medium text-[#525252]">Work email</label>
            <div className="flex gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@rareglobalfood.com"
                className="h-10 flex-1 rounded-[6px] border border-black/15 px-3 text-[14px] text-black outline-none focus:border-black"
              />
              <button
                type="submit"
                className="h-10 rounded-[6px] border border-black/20 px-4 text-[13px] font-medium text-black transition-colors duration-300 hover:bg-black/5 cursor-pointer whitespace-nowrap shrink-0"
              >
                Sign in
              </button>
            </div>
          </form>

          <div className="mt-6 border-t border-black/10 pt-4">
            <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#737373] mb-3">
              Instant role access
            </div>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  onClick={() => handleEnter(acc.email, acc.role)}
                  className="rounded-[6px] border border-black/10 px-3 py-2 text-left transition-all duration-300 hover:border-black hover:bg-black/[0.03] cursor-pointer"
                >
                  <div className="text-[12px] font-semibold text-black">{acc.label}</div>
                  <div className="font-mono text-[10px] text-[#737373] truncate">{acc.email}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Infinite Asymmetrical Card Marquee */}
      <section className="w-full overflow-hidden border-y border-black/10 py-14 marquee-container">
        <div className="animate-marquee gap-6 px-3">
          {[...MARQUEE_CARDS, ...MARQUEE_CARDS].map((card, i) => (
            <div
              key={`${card.id}-${i}`}
              className="group relative w-[250px] sm:w-[290px] shrink-0 overflow-hidden"
            >
              <div
                className={`relative aspect-[5/7] w-full overflow-hidden border border-black/10 bg-[#FAFAFA] ${card.radius}`}
              >
                <img
                  src={card.img}
                  alt={card.title}
                  className="editorial-media h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-black/0 transition-colors duration-700 group-hover:bg-black/10" />
              </div>
              <div className="mt-3 flex items-center justify-between px-1">
                <span className="text-[14px] font-semibold tracking-[-0.02em]">{card.title}</span>
                <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[#737373]">
                  {card.sub}
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Centered Editorial Statement */}
      <section className="mx-auto max-w-4xl px-6 py-28 text-center">
        <p className="font-mono text-[12px] uppercase tracking-[0.14em] text-[#737373] mb-6">
          Operating System
        </p>
        <h2 className="text-[clamp(30px,4.8vw,58px)] font-bold leading-[1.02] tracking-[-0.04em] text-black">
          One disciplined ledger for sixty staff, two branches, and ten synchronized Zoho organizations.
        </h2>
        <p className="mx-auto mt-6 max-w-2xl text-[16px] leading-[1.6] text-[#525252]">
          Built specifically for Rare Global Food Trading Corp. — uniting RARE and MSSI purchase requests, cash advances, revolving funds, and automated Zoho Expense webhooks in a single high-contrast workspace.
        </p>
      </section>

      {/* Balanced Two-Column Capability Grid */}
      <section className="mx-auto max-w-[1320px] px-6 pb-28 md:px-12">
        <div className="mb-10 flex items-end justify-between border-b border-black/10 pb-4">
          <h3 className="text-[28px] font-bold tracking-[-0.04em]">Platform Modules.</h3>
          <span className="font-mono text-[12px] uppercase tracking-[0.1em] text-[#737373]">( _04 )</span>
        </div>

        <div className="grid grid-cols-1 gap-x-10 gap-y-16 md:grid-cols-2">
          {SHOWCASE_PROJECTS.map((proj) => (
            <button
              key={proj.title}
              onClick={() => handleEnter(proj.role === 'admin' ? 'admin@rare.demo' : `${proj.role}@rare.demo`, proj.role, proj.to)}
              className="group text-left cursor-pointer"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[12px] border border-black/10 bg-[#FAFAFA]">
                <img
                  src={proj.img}
                  alt={proj.title}
                  className="editorial-media h-full w-full object-cover object-top"
                />
                <div className="absolute inset-0 bg-black/0 transition-colors duration-700 group-hover:bg-black/10" />
                <div
                  className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white text-black opacity-0 translate-y-2 transition-all duration-500 group-hover:opacity-100 group-hover:translate-y-0 border border-black/10"
                  style={{ transitionTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
                >
                  <ArrowUpRight className="h-5 w-5" />
                </div>
              </div>
              <div className="mt-4 flex items-baseline justify-between gap-4 border-t border-black/10 pt-3">
                <div>
                  <div className="text-[24px] font-bold tracking-[-0.03em] text-black">{proj.title}</div>
                  <p className="mt-1 text-[14px] text-[#525252]">{proj.desc}</p>
                </div>
                <div className="shrink-0 text-right font-mono text-[12px] uppercase tracking-[0.1em] text-[#737373]">
                  <div>{proj.category}</div>
                  <div>{proj.year}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Dark #0A0A0A Four-Column Footer */}
      <footer className="bg-[#0A0A0A] px-6 py-20 text-white md:px-12">
        <div className="mx-auto max-w-[1320px]">
          <div className="grid grid-cols-1 gap-12 md:grid-cols-4">
            <div className="md:col-span-2">
              <div className="text-[clamp(40px,5vw,64px)] font-bold leading-[0.9] tracking-[-0.05em]">
                rare.
              </div>
              <p className="mt-5 max-w-md text-[15px] leading-[1.6] text-white/65">
                RARE Expense Platform under Rare Global Food Trading Corp. — unifying internal expense capture, multi-level procurement approvals, and live Zoho Expense synchronization.
              </p>
            </div>
            <div>
              <div className="font-mono text-[12px] uppercase tracking-[0.1em] text-white/45 mb-4">
                Modules
              </div>
              <ul className="space-y-2.5 text-[14px] text-white/80">
                <li>
                  <button onClick={() => handleEnter('admin@rare.demo', 'admin', '/expenses')} className="hover:text-white cursor-pointer">
                    Expenses &amp; Receipts
                  </button>
                </li>
                <li>
                  <button onClick={() => handleEnter('admin@rare.demo', 'admin', '/reports')} className="hover:text-white cursor-pointer">
                    Expense Reports
                  </button>
                </li>
                <li>
                  <button onClick={() => handleEnter('approver@rare.demo', 'approver', '/approvals')} className="hover:text-white cursor-pointer">
                    Approvals Inbox
                  </button>
                </li>
                <li>
                  <button onClick={() => handleEnter('admin@rare.demo', 'admin', '/sync')} className="hover:text-white cursor-pointer">
                    Zoho Sync Center
                  </button>
                </li>
              </ul>
            </div>
            <div>
              <div className="font-mono text-[12px] uppercase tracking-[0.1em] text-white/45 mb-4">
                Contact
              </div>
              <ul className="space-y-2.5 text-[14px] text-white/80">
                <li>finance@rareglobalfood.com</li>
                <li>Dubai, United Arab Emirates</li>
                <li className="font-mono text-[12px] uppercase tracking-[0.08em] text-white/50">
                  RARE · MSSI Branches
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-16 flex flex-col gap-3 border-t border-white/10 pt-6 text-[13px] text-white/55 sm:flex-row sm:items-center sm:justify-between">
            <span>© 2026 Rare Global Food Trading Corp. All rights reserved.</span>
            <span className="font-mono text-[12px] uppercase tracking-[0.08em]">
              RARE Expense Platform
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
