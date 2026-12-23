# RARE Expense: Product Requirements Document (Phase 1, Frontend in Replit)

> **How to use this document in Replit**
> Paste **Section 0 (Master Prompt)** into Replit Agent first. Then paste the build prompts in **Section 17** one at a time, in order. Keep this whole file in the repo as `/docs/PRD.md` so the Agent can re-read it. Every later prompt says "follow /docs/PRD.md".

| Field | Value |
|---|---|
| Product | RARE Expense (internal expense and spend management for RARE Global Food) |
| Phase | 1: UI/UX only, with a fully mocked backend |
| Users | About 60 employees, across branches RARE and MSSI |
| External systems | About 10 Zoho Expense organizations that stay live and must receive our data |
| Backend | **Not built in Phase 1.** Claude Code builds it in Phase 2 (PostgreSQL + API + Zoho sync workers) and swaps the mock layer for real HTTP calls |
| Version | 1.0, 21 Dec 2026 |

---

## 0. Master Prompt (paste this into Replit first)

```
Build the frontend for "RARE Expense", an internal expense management web app for ~60 employees.
It replaces day-to-day use of Zoho Expense, but our company keeps ~10 Zoho Expense organizations
live. Every record our app saves goes to our own database AND is pushed to the matching Zoho
Expense organization through the Zoho Expense REST API, and Zoho sends changes back to us through
webhooks. In THIS phase there is NO backend: build a complete, clickable UI on a mock data layer
that behaves like the real API (latency, errors, pagination, sync states).

Stack: React 18 + TypeScript + Vite, Tailwind CSS, shadcn/ui (fully restyled to our design system),
Framer Motion, TanStack Query, TanStack Table, React Router v6, React Hook Form + Zod, Zustand,
Recharts, lucide-react icons, date-fns, cmdk (command palette). Font: Inter + JetBrains Mono.

Design: black-and-white "bold editorial studio" style. Pure #000/#FFF, gray #525252/#737373,
1px borders at black/10%, Inter with extreme weight contrast, mono uppercase metadata, motion
with cubic-bezier(0.16,1,0.3,1). It must still be a dense, fast business app: follow the
"Design System" and "Adaptations" sections of /docs/PRD.md exactly.

Roles: Admin, Approver, Employee (plus read-only Auditor). Add a dev-only role switcher.

All data access goes through /src/api (typed service functions). /src/api/mock implements them
with in-memory seeded data persisted to localStorage. Never call fetch() from components.

Follow /docs/PRD.md for every screen, field, status, and component. Build in the phase order of
Section 17. After each phase, the app must run with no TypeScript errors.
```

---

## 1. Goal and context

### 1.1 What we are building
RARE Expense is our own expense application, modeled on Zoho Expense's functionality but with a far better UI, AI built into every step, and RARE-specific modules that Zoho does not have (Purchase Requests, Revolving Funds, branch and business-type reporting, four-level approvals).

### 1.2 Why the Zoho link matters
We keep about 10 Zoho Expense organizations. So RARE Expense is the **system people use**, and Zoho is a **system we keep in sync**:

1. A user creates or changes a record in RARE Expense.
2. Backend (Phase 2) writes it to our PostgreSQL database first. The record is immediately usable.
3. A sync worker pushes it to the right Zoho organization with the Zoho Expense API (`https://www.zohoapis.<dc>/expense/v1/...`, `organization_id` on every call, OAuth 2.0 scopes such as `ZohoExpense.expense.CREATE`).
4. Zoho workflow-rule webhooks notify us when someone changes data inside Zoho. We verify the `X-Zoho-Webhook-Signature` HMAC-SHA256 header and update our copy.
5. If both sides changed the same field, the record goes to **Conflict** and an admin resolves it in the UI.

The UI must make this visible and trustworthy without being noisy: every synced record shows a small sync chip, and admins get a **Sync Center**.

### 1.3 Phase 1 scope (this document)
- Every screen in Section 7, fully clickable, on mock data.
- Every state: loading, empty, error, permission-denied, offline, sync states.
- AI features as UI with deterministic mock responses.
- Responsive down to 375px wide, because the app will also ship as a wrapped mobile app (our current RareChain app is a Median.co web wrapper with Microsoft sign-in, so the same pattern works here).

### 1.4 Out of scope for Phase 1
Real authentication, real database, real Zoho calls, real OCR or LLM calls, email sending, payments, card feeds. Each is represented by a mock with the same function signature the backend will implement.

---

## 2. What we learned from Zoho Expense (research summary)

From the official Zoho Expense API v1 docs and help center (Dec 2026):

| Topic | Fact that shapes the UI |
|---|---|
| API root | `https://www.zohoapis.com/expense/v1`. Data centers: .com, .eu, .in, .com.au, .jp, .ca, .com.cn, .sa. Each connected org stores its DC. |
| Org scoping | Every call needs the Zoho `organization_id`. Our UI must map each record to one Zoho org. |
| Public API modules | Organizations, Expenses, Receipts, Expense Reports, Trips, Employee Advances (`/advancepayments`), Users, Currencies, Taxes, Expense Categories, Customers, Projects, Reporting Tags. |
| Not in the public API | Purchase Requests, Revolving Funds, Payment accounts (partly), Merchants list, Policies, Corporate cards, Budgets, Analytics. These are **Local only** in RARE Expense and get a `LOCAL ONLY` tag. |
| Rate limits | 100 requests/min per org; daily cap by plan (Standard 2,000, Premium/Enterprise 10,000); 5 to 10 concurrent calls. HTTP 429 with codes 44, 45, 1070. The Sync Center shows these meters. |
| Expense fields | `date, total, currency_code, exchange_rate, is_billable, is_reimbursable, is_inclusive_tax, merchant_name, paid_through_account, customer, project, report_id, mileage_type, distance, mileage_rate, per_diem_*, attendees[], custom_fields[], line_items[] (category, tax, amount, description, tags)` |
| Expense actions | create, bulk add, update, delete, split, merge, duplicates check, skip duplicate, comments, tags, attach receipts (primary receipt). |
| Report fields | `report_name, report_number, start_date, end_date, status, total, reimbursable_total, non_reimbursable_total, customer, project, department, policy, tags, custom_fields` |
| Report statuses | draft, submitted, approved, rejected, reimbursed, recalled (plus archived via archive/unarchive). |
| Report actions | submit, approve, reject, reimburse, cancel reimbursement, take back (recall), archive/unarchive, share, forward approval, reject single expense, bulk reject expenses, validate, add/remove expenses, remove advance, comments, documents, export, approval history, budget summary. |
| Trip fields | `trip_name, travel_type (domestic/international), business_purpose, departure, destination_country/city, start/end date, is_visa_required, is_billable, budget, itineraries (flight, hotel, car, train, bus, ferry), other_travellers, customer, project`. Statuses: draft, submitted, approved, rejected, cancelled, closed. |
| Advance fields | `amount, date, reference_number, paid through account, trip, report, project, customer, notes`, status draft/submitted/approved/rejected/recalled/void, plus applied/unapplied and refund fields. |
| Users | status active/inactive/invited/deleted; role; department; approver (`approves_to`, default approver); policy. |
| Automation | Workflow rules trigger on Created, Edited, Deleted, Submitted, Approved, Rejected, or a date; actions are email, in-app notification, field update, **webhook**, function. Webhooks support POST/PUT/DELETE, custom params, headers, JSON payload, secret token with HMAC signature, retry policy, workflow logs. |
| Zoho's own AI (Expense 3) | Receipt reading in 38+ languages, "Ask Zia" policy Q&A, Approval Agent (pre-checks receipts, policy, anomalies), Reporting Agent (auto-builds reports), anomaly detection, forecasting, parallel approvals. **RARE Expense must match or beat each of these in the UI.** |

Sources: [API overview](https://www.zoho.com/expense/api/v1), [Expenses API](https://www.zoho.com/expense/api/v1/expenses), [Expense Reports API](https://www.zoho.com/expense/api/v1/expense-reports), [Trips API](https://www.zoho.com/expense/api/v1/trips), [Employee Advances API](https://www.zoho.com/expense/api/v1/employee-advances), [Users API](https://www.zoho.com/expense/api/v1/users), [Workflow rules](https://www.zoho.com/expense/help/automation/workflow-rules/), [Webhooks](https://www.zoho.com/expense/help/automation/webhooks/), [Zoho Expense 3 launch](https://www.zoho.com/blog/expense/zoho-expense-3-with-integrated-travel.html).

### 2.1 What we take from our own architecture documents
From the attached DB architecture, IT proposal and SQL (44 tables, 6 views):
- **Branches** RARE (business types B2B + Retail) and MSSI (B2B + Supermarket); departments; cost centers.
- **Job levels** Associate, Supervisor, Manager, Director drive approvals by walking the manager chain.
- **Purchase Request**: header + items, expected date, branch, currency, 4-level approval (Director → Manager → Supervisor → Associate, configurable), procurement notification.
- **Cash Advance**: requested, approved and paid amounts kept separate; disbursement/repayment ledger; employee acknowledgement; due date; optional PR link; applied to reports.
- **Expense**: header + receipt line items (each with own category) + allocation splits (project/customer); Paid Through account; reference number; incurred for business/personal/mixed; optional PR and advance link; receipt hash for duplicate check.
- **Employee Report**: date range; links expenses and advances; settlement = expenses − advances applied → amount to reimburse or amount to return; 2-level approval.
- **Reimbursement**: covers one or more approved reports; supports partial/staged payments.
- **Revolving Fund**: custodian, branch, department, opening allocation, ledger (allocation, replenishment, expense, withdrawal, adjustment credit/debit), derived balance.
- **Policies & violations**: duplicate expense, PR required, overdue, receipt mismatch, cash advance limit; severity info/warning/blocking; status open/under review/resolved/dismissed.
- **Accounting views**: expense by employee/department, unreported advances, unreported expenses, pending expenses, revolving fund balances, report settlement.

The mock data model in Section 11 uses these names so the Phase 2 backend can map 1:1.

---

## 3. Users and roles

| Role | Who | Can do |
|---|---|---|
| **Employee** (Submitter) | All ~60 staff | Own expenses, reports, trips, advances, PRs. Scan receipts. Use AI assistant. See own analytics. |
| **Approver** | Supervisors, Managers, Directors | Everything an Employee can, plus the Approvals inbox, team view, approve/reject/forward/return, team analytics. Approval level comes from job level. |
| **Admin** (Finance/Owner) | Finance team | Everything, plus reimbursements, revolving funds, all records in all branches, admin settings, Zoho Sync Center, audit log, policies, workflows, users. |
| **Auditor** (read-only, optional) | Internal audit | Read everything, export, view audit log. No create/edit/approve. |

A user can hold Employee + Approver at once. Admin implies Approver.

### 3.1 Permission matrix (UI-level; backend enforces later)

| Area | Employee | Approver | Admin | Auditor |
|---|---|---|---|---|
| Home dashboard | Own | Own + team | Company | Company (read) |
| Expenses | CRUD own | CRUD own; read team | CRUD all | Read all |
| Reports | CRUD own, submit, recall | + approve/reject/forward team | + reimburse, archive, all | Read all |
| Trips | CRUD own | + approve team | All | Read |
| Advances | Request own, acknowledge | + approve team | + disburse, record repayment, void | Read |
| Purchase Requests | Create own | + approve at their level | All + procurement status | Read |
| Approvals inbox | — | Yes | Yes (all) | — |
| Reimbursements | View own | View own | Create, pay, cancel | Read |
| Revolving Funds | Custodian: own fund | Custodian: own fund | All | Read |
| Cards | Own transactions | Own | All, assign cards | Read |
| Analytics | Personal | Team | Company + custom reports | Company |
| Admin settings | — | — | Yes | Read |
| Sync Center | See sync chips only | Same | Full | Read |
| Audit log | — | — | Yes | Yes |

Hide what the role cannot use. Never show a disabled nav item for a whole module the role cannot access. Inside a page, show disabled buttons with a tooltip saying why ("Only Finance can mark as reimbursed").

---

## 4. Design system

Reference: Rishi's "Bold Editorial Studio" style. Below is the full system, already adapted for a dense business app. Section 5 lists every adaptation and why.

### 4.1 Color tokens (CSS variables, Tailwind theme)

```css
:root {
  --bg: #FFFFFF;
  --fg: #000000;
  --fg-2: #525252;      /* secondary text */
  --fg-3: #737373;      /* tertiary, placeholders, mono meta */
  --line: rgb(0 0 0 / 0.10);   /* all borders, 1px only */
  --line-strong: rgb(0 0 0 / 0.20);
  --hover: rgb(0 0 0 / 0.04);  /* row hover */
  --overlay: rgb(0 0 0 / 0.10);
  --panel: #FAFAFA;     /* subtle surfaces: table header, sidebars inside pages */
  --ink: #0A0A0A;       /* app sidebar + dark sections (the "footer" color) */
  --ink-fg: #FFFFFF;
  --ink-line: rgb(255 255 255 / 0.10);
  --signal: #D92D20;    /* ONLY for blocking errors and destructive confirms. See 5.1 */
  --focus: #000000;
}
.dark {
  --bg: #0A0A0A; --fg: #FFFFFF; --fg-2: #A3A3A3; --fg-3: #8A8A8A;
  --line: rgb(255 255 255 / 0.10); --line-strong: rgb(255 255 255 / 0.20);
  --hover: rgb(255 255 255 / 0.05); --panel: #111111; --ink: #000000;
}
```

Rules:
- No other hues anywhere in the UI chrome. Color only appears in **user content**: receipt images, avatars, uploaded files, and the single `--signal` red.
- Charts are monochrome: black, #525252, #A3A3A3, #D4D4D4, plus patterns (hatching, dots) to separate series. Highlighted series is solid black.

### 4.2 Typography

| Token | Font | Size / line-height | Weight | Tracking | Use |
|---|---|---|---|---|---|
| display | Inter | clamp(56px, 10vw, 160px) / 0.9 | 700 | -0.05em | Login hero only |
| h1 | Inter | clamp(36px, 4.2vw, 64px) / 0.95 | 700 | -0.05em | Page titles ("Expenses.") |
| h2 | Inter | 28px / 1.05 | 700 | -0.04em | Section titles, big KPI numbers |
| h3 | Inter | 18px / 1.2 | 600 | -0.02em | Card titles, drawer titles |
| body | Inter | 14px / 1.5 | 400 | -0.01em | Default app text (marketing used 16px+; app needs 14px) |
| body-lg | Inter | 16px / 1.5 | 400 | -0.02em | Forms on mobile, empty states |
| small | Inter | 12px / 1.4 | 500 | 0 | Helper text |
| mono-meta | JetBrains Mono (fallback ui-monospace) | 11px / 1.3 | 500 | 0.1em, UPPERCASE | Column headers, IDs, timestamps, tags, sync chips, breadcrumbs |
| mono-num | Inter with `font-variant-numeric: tabular-nums` | inherit | 500 | 0 | ALL money and counts |

- Page titles end with a period, like the reference ("Expenses.", "Approvals.", "Sync Center.").
- Next to every page title, show a mono count in parentheses like the reference `( _04 )`: e.g. `( _128 )` = number of records in the current view.
- Money: amount in Inter tabular, currency code in mono-meta before it: `AED 1,240.00` where `AED` is mono 11px gray.

### 4.3 Spacing, radius, borders
- 4px base grid. Page padding 32px desktop, 16px mobile. Section gaps 48px.
- Borders: **1px only**, `--line`. Never 2px. Focus ring is a 1px black outline with 2px offset (accessible because of the offset contrast).
- Radius: inputs/buttons/table containers 6px; cards 12px; drawers 0 (they sit flush to the edge); avatars full.
- **Asymmetric radii** (from the reference) only on hero cards: dashboard KPI cards, receipt thumbnails in the scan flow, empty-state art. Pattern A `border-top-left-radius: 48px`; B `border-top-right-radius: 48px; border-bottom-left-radius: 20px`; C `border-radius: 20px`. (Reference used 100px/40px; that is too large for 200px cards, so scale ~0.5.)
- Shadows: none, except popovers/menus/command palette: `0 8px 32px rgb(0 0 0 / 0.08)` plus 1px border.

### 4.4 Motion
- Single easing everywhere: `--ease: cubic-bezier(0.16, 1, 0.3, 1)`. No `ease`, `ease-in-out`, or linear (except the marquee).
- Durations:
  - `--t-fast: 180ms` for buttons, row hover, focus, toggles, menus (dense interaction must feel instant).
  - `--t-base: 400ms` for drawers, modals, tabs underline, page transitions.
  - `--t-slow: 700ms` for decorative: card hover image zoom, grayscale-to-color, KPI count-up.
  - `--t-reveal: 1000ms` for headline letter reveal (page title on first load of a page only).
- Page title reveal: each word in a `overflow:hidden` span; inner span slides from `translateY(100%)` to `0`, 40ms stagger, 1000ms, `--ease`. Plays once per session per page, not on every tab change.
- Drawers slide from right `translateX(100%)` → 0 in 400ms; backdrop fades to `--overlay`.
- Lists: on first load, rows fade+rise 8px with 20ms stagger, capped at the first 12 rows.
- Number change: KPIs count up over 700ms.
- `prefers-reduced-motion: reduce` turns all of this into instant opacity changes.

### 4.5 Iconography
lucide-react, 16px in tables and buttons, 20px in nav, stroke-width 1.5. Brand plus icon `+` for "New" actions, mirroring the reference's plus menu toggle. `arrow-up-right` appears on card hover (top-right) to signal "opens".

### 4.6 Core components (restyle shadcn/ui to these)

| Component | Spec |
|---|---|
| Button / primary | Black bg, white text, 36px tall (40px mobile), 6px radius, 14px/500. Hover: bg #262626. Press: scale 0.98. |
| Button / secondary | White bg, 1px `--line-strong` border, black text. Hover: `--hover` bg. |
| Button / ghost | No border. Hover `--hover`. |
| Button / destructive | White bg, 1px `--signal` border, `--signal` text. Confirm dialogs use a filled `--signal` button. |
| Input / Select / Textarea | 36px, 1px `--line-strong`, 6px radius, focus = black 1px border + 1px outline offset 2px. Label above in 12px/500 `--fg-2`. Error text in 12px with an alert icon (black), plus `--signal` border on the field only for blocking errors. |
| Money input | Currency select (mono) fused on the left, tabular numbers right-aligned, live FX hint underneath in mono: `≈ USD 337.62 @ 0.2723`. |
| Status pill | See 4.7. |
| Sync chip | See 9.3. |
| AI tag | Mono `AI` in a 1px dashed border pill + sparkle icon. Any AI-filled field shows this until the user edits or confirms it. |
| Data table | See 4.8. |
| Drawer (side sheet) | 560px desktop, full screen on mobile. Header: mono record ID + h3 title + status + sync chip + close. Footer sticky with actions. |
| Modal | Max 520px. Only for confirms and short forms. |
| Tabs | Text tabs, 14px/500, `--fg-3` inactive, black active with a 1px black underline that slides (400ms). |
| Card | 1px border, 12px radius, 20px padding. Bottom metadata row separated by 1px top border, holding title (left) and mono meta (right), exactly like the reference's project grid. |
| Toast | Black bg, white text, bottom-center, mono timestamp, optional Undo. |
| Empty state | Big h2 sentence ("No expenses yet."), one line of `--fg-2`, a primary action, and an asymmetric-radius placeholder block with a grayscale illustration. |
| Skeleton | `--panel` blocks with a slow shimmer (1.6s linear). |
| Command palette | ⌘K / Ctrl K. cmdk, 640px, groups: Actions, Navigate, Records, Ask AI. |
| Avatar | Initials in black circle by default; photos grayscale, color on hover (700ms). |

### 4.7 Status system (monochrome, never color-only)
Status pills are 22px tall, mono 11px uppercase, with an icon. Meaning comes from **fill style + icon + label**:

| Visual | Statuses |
|---|---|
| Outline dashed, `circle-dashed` icon | DRAFT, UNREPORTED, NOT CHECKED |
| Outline solid, `circle-dot` icon | SUBMITTED, IN APPROVAL, PENDING, AWAITING L2 |
| Outline solid, `undo-2` icon | RECALLED, RETURNED |
| Filled black, white text, `check` icon | APPROVED, ACKNOWLEDGED |
| Filled black, white text, `banknote` icon | REIMBURSED, PAID, SETTLED |
| Filled `--panel` + strikethrough text, `x` icon | REJECTED, CANCELLED, VOID |
| Outline `--signal`, `octagon-alert` icon | POLICY BLOCKED, SYNC FAILED |
| Gray text only, `archive` icon | ARCHIVED, CLOSED |

### 4.8 Data tables (the most important component)
- Container: 1px border, 12px radius. Header row `--panel`, mono-meta labels, 36px tall, sticky.
- Rows 44px default, 36px in "Compact" density (toggle saved per user). Row hover `--hover` at 180ms. Selected row: a 1px black inset line on the left plus `--hover` background (keeps the 1px rule).
- First column checkbox; then receipt thumbnail (32px, rounded 6px, grayscale → color on row hover); then primary text (merchant or name, 14px/500) with mono secondary under it.
- Money right-aligned, tabular. Dates in mono `21 DEC 2026`.
- Column chooser, resizable columns, sort by header click, saved views ("My views": All, Unreported, This month, Policy issues).
- Filter bar above: search input (with "Ask AI" toggle for natural-language filters), filter chips (Status, Date range, Category, Branch, Zoho Org, Sync state, Amount range, Has receipt, Policy issue), "Clear all".
- Bulk action bar slides up from the bottom when rows are selected: black bar, white text, "( 4 ) selected", actions.
- Pagination: infinite scroll with a "Load more" fallback; page size 50; mono footer `SHOWING 1–50 OF 412`.
- Mobile (<768px): table becomes a card list with the same data.
- Keyboard: J/K move, X select, Enter open, E edit, A approve (approvals only), R reject, / focus search.

### 4.9 App shell layout
```
┌──────────┬──────────────────────────────────────────────────────────┐
│ SIDEBAR  │ TOPBAR: breadcrumb (mono) · search ⌘K · Zoho Org switcher │
│ #0A0A0A  │         · sync status dot · + New · bell · AI · avatar     │
│ 240px    ├──────────────────────────────────────────────────────────┤
│ (64px    │ PAGE HEADER: "Expenses." ( _128 )        [views] [+ New]   │
│ collapsed│ ──────────────── 1px line ───────────────────────────────  │
│ )        │ FILTER BAR                                                 │
│          │ CONTENT (table / grid / form)                              │
│          │                                     ┌── RIGHT DRAWER ──┐   │
└──────────┴─────────────────────────────────────┴──────────────────┴───┘
```
- **Sidebar** uses the reference's dark footer palette (`--ink` bg, white text, white/10 lines). Logo top-left: lowercase wordmark **`rare.`** 24px/700 tracking-tighter, like the reference's `sd`. Groups with mono-meta headers: `WORKSPACE` (Home, Expenses, Reports, Trips, Advances, Purchase Requests), `REVIEW` (Approvals with count badge), `FINANCE` (Reimbursements, Revolving Funds, Cards), `INSIGHTS` (Analytics), `ADMIN` (Settings, Sync Center, Audit Log). Bottom: user card, role switcher (dev), collapse button.
- **Topbar** 56px, white, 1px bottom border. Not `mix-blend-mode: difference` (see 5.1).
- **Mobile**: sidebar becomes a bottom tab bar with 5 items (Home, Expenses, Scan [center, black circle with +], Approvals/Reports, More). "More" opens a full-screen menu that uses the reference's full-screen plus-menu style: huge 48px links with letter reveal.
- **Right drawer** is the default way to view and edit a record, so the list stays visible. A "pop out" button opens the full page route.

---

## 5. Adaptations from the reference style (and why)

The reference is a marketing/portfolio site. A finance app used all day by 60 people has different needs. Here is what we keep, change or limit:

### 5.1 Changed or limited

| Reference rule | What we do | Why |
|---|---|---|
| Custom 32px difference-blend cursor, `cursor: none` on body | **Off inside the app.** On only on the login page and the full-screen "More" menu. Optional user setting "Studio cursor" in Profile, default off, never on touch devices, never over inputs, tables or the receipt viewer. | Hiding the system cursor breaks text-insert cursors, resize handles, drag-and-drop, precise clicks in dense tables, and accessibility tools. The lerp lag also makes fast table work feel slow. |
| All hover transitions ≥ 500ms | 180ms for interactive controls; 400ms for panels; 700ms only for decorative hovers. Same cubic-bezier everywhere. | Approvers click through dozens of rows. 500ms on every button feels laggy. The premium feel comes from the curve, which we keep. |
| Images 100% grayscale, color on hover | Avatars and decorative images: yes. **Receipts: always full color in the viewer**; only list thumbnails start grayscale and turn color on row hover. | Approvers must read receipts accurately (stamps, highlights, totals). Grayscale can hide fraud signs and hurts OCR review. |
| Strict black and white, no color | Keep it, plus **one** reserved `--signal` red for blocking errors and destructive confirmations. Everything else uses fill, icon and label. | Users must never miss "Policy blocked" or "Delete 12 expenses". Status still never relies on color alone (WCAG 1.4.1). |
| Headlines 12vw, line-height 0.9 | 12vw-style display only on login. Page titles clamp(36px, 4.2vw, 64px). | Data must stay above the fold. |
| Mono metadata 14px | 11px in tables and chips, 12px elsewhere. | 14px mono uppercase is too wide for column headers. |
| Fixed header with `mix-blend-mode: difference` | Used on login only. App topbar is solid white with a 1px border. | Blend mode over tables and form fields produces unreadable inverted text. |
| Infinite marquee | Used once: a thin "live activity" ticker on the Admin home (recent approvals, syncs), pausing on hover, hidden for reduced motion. Also on login as a ticker of product capabilities. | Constant motion everywhere distracts from work. |
| Asymmetric 100px/40px radii | Scaled to 48px/20px and only for hero cards and empty states. | Small cards can't carry 100px radii. |
| Dark footer | Becomes the **sidebar** palette. | Gives the editorial black/white contrast on every screen without hurting content readability. |

### 5.2 Kept exactly
Inter, extreme weight contrast (700 titles vs 400 body), -0.05em headline tracking, mono uppercase metadata with wide tracking, 1px borders at black/10%, cubic-bezier(0.16,1,0.3,1), staggered letter/word reveals on titles, 4:3 cards with bottom metadata row and hover `arrow-up-right`, `( _04 )`-style counters, period at the end of titles.

### 5.3 Accessibility baseline
WCAG 2.1 AA. #525252 on white = 7.8:1, #737373 on white = 4.7:1 (use only for ≥12px text). Every icon-only button has `aria-label`. Full keyboard support. Focus visible on every control. Drawers trap focus. Tables use proper `<table>` semantics on desktop.

---

## 6. Information architecture and routes

| Route | Screen | Roles |
|---|---|---|
| `/login` | Sign in (Microsoft SSO button + email magic link, both mocked) | Public |
| `/` | Home dashboard (content changes by role) | All |
| `/expenses` | Expenses list (tabs: All, Unreported, In reports, Policy issues, Card transactions) | All |
| `/expenses/new` | New expense (also opens as drawer) | All |
| `/expenses/scan` | Receipt scan flow (bulk upload, AI extraction) | All |
| `/expenses/:id` | Expense detail | Owner, approver of it, Admin, Auditor |
| `/reports` | Reports list (tabs: Draft, Awaiting approval, Approved, Reimbursed, Archived, All) | All |
| `/reports/new` | New report (with AI "Build from unreported") | All |
| `/reports/:id` | Report detail (expenses, advances applied, settlement, approval timeline, comments, history, sync) | As above |
| `/trips`, `/trips/new`, `/trips/:id` | Trips with itineraries | All |
| `/advances`, `/advances/new`, `/advances/:id` | Cash advances | All |
| `/purchase-requests`, `/purchase-requests/new`, `/purchase-requests/:id` | Purchase Requests (LOCAL ONLY) | All |
| `/approvals` | Approvals inbox (tabs: Reports, Trips, Advances, Purchase Requests, History) | Approver, Admin |
| `/reimbursements`, `/reimbursements/:id` | Reimbursement batches and payments | Admin (Employees see own read-only via Reports) |
| `/funds`, `/funds/:id` | Revolving funds and ledgers (LOCAL ONLY) | Admin, custodians |
| `/cards` | Corporate cards and card transactions (LOCAL ONLY in Phase 1) | All (own), Admin (all) |
| `/analytics` | Analytics (tabs: Overview, Spend, Approvals, Policy, Advances & Funds, Accounting views, Custom reports) | Employee (personal), Approver (team), Admin, Auditor |
| `/assistant` | Full-page AI assistant (also a side panel everywhere) | All |
| `/notifications` | Notification center | All |
| `/profile` | Profile, preferences (density, theme, studio cursor, default currency, delegate approver) | All |
| `/settings/*` | Admin settings (see 7.19) | Admin, Auditor read |
| `/sync` | Zoho Sync Center (Overview, Queue, Failures, Conflicts, Webhooks, Mappings, Connections) | Admin, Auditor read |
| `/audit` | Audit log | Admin, Auditor |
| `*` | 404 in editorial style: "Lost." + link home | All |

Global elements on every page: command palette (⌘K), AI assistant panel (⌘J), "+ New" menu (Expense, Scan receipts, Report, Trip, Advance, Purchase Request), Zoho Org switcher, notifications bell, offline banner.

---

## 7. Screen specifications

Each screen lists: purpose, layout, fields/columns, actions (with what they do and the mock API call), and states. "API" names refer to functions in `/src/api` (Section 13).

### 7.1 Login (`/login`)
- Full-bleed white. Fixed header with `mix-blend-mode: difference`: `rare.` left, `+` right (opens an "About" overlay).
- Display headline "Spend, sorted." with letter-by-letter reveal (1000ms, 30ms stagger), sub-headline 24px `--fg-2`: "Expenses, approvals and Zoho sync for RARE Global Food."
- Marquee row of asymmetric 5:7 cards (grayscale photos of receipts, travel, food supply), 30s linear loop, pauses on hover.
- Sign-in card: "Continue with Microsoft" (black button, Microsoft logo kept monochrome), divider "OR", email field + "Send magic link". Mock: any email logs in; email decides role via the seed (`admin@`, `approver@`, `employee@`, `auditor@` shortcuts listed in a dev hint box).
- Dark footer (`--ink`): `rare.` large, short line, mono `© 2026 RARE GLOBAL FOOD`.
- Studio cursor is ON here (desktop, fine pointer only).

### 7.2 Home dashboard (`/`)
Greeting h1: "Good morning, Aisha." with the reveal. Mono date + current Zoho Org scope under it.

**Employee view**
- KPI row (4 asymmetric cards): *To be reimbursed* (amount + count of reports), *Unreported expenses* (count + total, button "Build report with AI"), *Advances outstanding* (unapplied balance, due soonest), *Policy issues* (count, link).
- "Quick capture" bar: big drop zone "Drop receipts here or press S to scan" + buttons Scan, Add manually, Mileage, Per diem.
- Recent activity list (my records, status changes, comments) with mono timestamps.
- "My open items" table: drafts and returned items needing action.
- AI nudge card: e.g., "3 expenses from your Dubai trip have no receipt. Upload now?"

**Approver view** adds:
- *Waiting for you* KPI (count + oldest age in days, e.g. `OLDEST 4D`).
- Approvals preview table (top 5) with inline Approve / Reject and "AI pre-check: 2 flags".
- Team spend this month vs last (bar chart, monochrome).

**Admin view** adds:
- Company KPIs: Spend MTD, Pending reimbursements, Advances outstanding, Fund balances, Sync health (`9/10 ORGS HEALTHY`).
- Sync health strip: 10 small org tiles (name, status dot, last sync), click → Sync Center.
- Live activity marquee (pause on hover).
- Accounting shortcuts: Unreported advances, Unreported expenses, Pending expenses (the SQL views).

States: loading skeletons per card; error card with Retry; each KPI is clickable into a pre-filtered list.

### 7.3 Expenses list (`/expenses`)
Header: "Expenses." `( _412 )` · buttons: `Scan receipts` (secondary), `+ New expense` (primary), overflow (Import CSV, Export, Merge selected, Bulk edit).

Tabs: All · Unreported · In reports · Policy issues · Card transactions.

Columns (default visible marked *):
| Column | Notes |
|---|---|
| ☐ * | select |
| Receipt * | thumbnail, or dashed "NO RECEIPT" box; paperclip count if >1 |
| Merchant * | merchant name; mono below: `EXP-000231 · 18 DEC 2026` |
| Category * | first line item category; "+2" if itemized |
| Amount * | original currency + amount; mono below: base currency equivalent |
| Report * | report number link or `UNREPORTED` dashed pill |
| Status * | status pill |
| Policy * | none, or `!` pill with count; hover lists violations |
| Branch | RARE / MSSI + business type |
| Project / Customer | |
| Paid through | account name (Petty cash, Corporate card ••4421, Personal) |
| Reimbursable * | `R` mono badge or `NR` |
| Billable | |
| Zoho Org * | short code chip `Z-03` |
| Sync * | sync chip |
| Created by | avatar + name (Approver/Admin views) |
| Reference # | |
| PR / Advance link | |

Row click → Expense drawer. Bulk actions: Add to report, Create report, Edit category/project/tags, Mark reimbursable/non, Delete, Export, Retry sync, Merge (exactly 2 selected), "Ask AI about selection".

Empty state: "No expenses yet." + Scan receipts + Add manually. Filtered-empty: "Nothing matches." + Clear filters.

### 7.4 New / edit expense (drawer or `/expenses/new`)
Two-column on desktop: **left 45% receipt pane**, **right 55% form**. On mobile, receipt on top, form below.

**Receipt pane**
- Drop zone (images, PDF, HEIC; up to 10 files, 10MB each). Camera button on mobile.
- On upload: the image appears full color; a 1px horizontal scan line sweeps top to bottom (1.2s, ease) while "Reading receipt…" shows in mono; then extracted fields fly into the form with the `AI` tag (staggered 60ms).
- Viewer: zoom, rotate, page through PDFs, "Set as primary", remove. Bounding boxes appear on hover of an AI-filled field (hover "Amount" → box highlights the total on the image).
- Multiple receipts → thumbnails strip.

**Form fields** (mapped to Zoho `expenses` fields where they exist)
| Field | Type | Rules | Zoho field |
|---|---|---|---|
| Expense type | segmented: Standard · Mileage · Per diem · Itemized | changes form | `expense_type`, `mileage_type` |
| Date * | date picker | not in future; warn if > 90 days old (policy) | `date` |
| Merchant * | combobox with recent merchants + "create" | | `merchant_name` |
| Amount * | money input (currency + amount) | > 0 | `total`, `currency_code` |
| Exchange rate | auto from mock FX, editable by Admin only | shows base amount | `exchange_rate` |
| Category * | searchable select with icons, AI suggestion chip on top | required unless itemized | `line_items[].category_id` |
| Tax | select (tax rates) + "Tax inclusive" toggle | | `tax_id`, `is_inclusive_tax` |
| Paid through * | select from payment accounts (Personal/Out of pocket, Petty cash, Corporate card ••xxxx, Bank) | Personal → reimbursable on by default | `paid_through_account_id` |
| Claim reimbursement | toggle | off if paid by company card/fund | `is_reimbursable` |
| Incurred for | Business · Personal · Mixed | Personal → non-reimbursable | local |
| Branch * | RARE / MSSI | defaults from employee | local (custom field in Zoho) |
| Business type | B2B / Retail / Supermarket (filtered by branch) | | local |
| Zoho Org * | select of orgs the user is mapped to | defaults from employee mapping; shows `Z-03 · RARE Retail` | sync target |
| Project | select | | `project_id` |
| Customer | select | required if Billable | `customer_id` |
| Billable | toggle | | `is_billable` |
| Reporting tags | multi tag selectors (each tag has options) | per admin config | `line_items[].tags` |
| Reference # | text | unique per merchant warning | `reference_number` |
| Purchase Request | select (my approved PRs) + "item" select | LOCAL ONLY link | local |
| Cash Advance | select (my unapplied advances) | | local / report-level in Zoho |
| Revolving fund | select (only if I am custodian or fund user) | if chosen, Paid through = fund | local |
| Report | select draft report or "Unreported" | | `report_id` |
| Description | textarea | | `line_items[].description` |
| Attendees | people picker (employees + external names) | split shown per head | `attendees` |
| Custom fields | rendered from admin config | | `custom_fields` |

**Itemized mode**: line items table (description, category, quantity, unit price, tax, amount, tags). Running sum vs header total; mismatch shows warning "Items total AED 118.00, receipt total AED 120.00". AI can "Itemize from receipt".

**Mileage mode**: from/to with stops (address fields, mock map preview grayscale), distance (km/mi), rate (from admin per vehicle), calculated amount, round trip toggle.

**Per diem mode**: location (country/city), from/to date-time, rate picker, days computed, meals provided deductions (breakfast/lunch/dinner checkboxes per day).

**Right column footer (sticky)**: Policy check panel (live), `Save as draft`, `Save & add another`, `Save` (primary), `Add to report` split button.

**Live policy panel**: list of rule results with icons: ✓ Receipt attached · ! Over category limit (AED 300 meals/day; this is AED 412) · ✕ Duplicate suspected (link to the other expense with side-by-side compare). Blocking violations disable Submit (not Save) and require a justification field.

**Duplicate compare modal**: two receipts side by side, matching fields highlighted with a black underline, actions "Not a duplicate" (records `skipduplicate`), "Merge", "Delete this one".

**Split expense**: modal splitting amount across categories/projects/customers by amount or %. Creates child expenses (Zoho `split`).

States: field-level validation (Zod) on blur and submit; save in progress (button spinner, form locked); save success toast "Saved. Syncing to Z-03…" and the sync chip animates from QUEUED → SYNCED (mock 1.5 to 4s); save error → inline banner with Retry.

### 7.5 Expense detail (drawer, and `/expenses/:id`)
Header: mono `EXP-000231`, h3 merchant, amount big (h2), status pill, policy pill, sync chip, actions menu (Edit, Duplicate, Split, Merge, Add to report, Delete, Export PDF, Copy link).
Tabs: **Details** (read view of all fields, receipt viewer), **Comments** (thread with @mentions), **History** (timeline of field changes and status changes, mono timestamps, who), **Sync** (Zoho org, Zoho expense_id, last push time, last payload JSON viewer collapsed, sync attempts list, "Push again", "Open in Zoho" external link).
Locked when status is submitted/approved/reimbursed (banner "Locked while in approval. Recall the report to edit.").

### 7.6 Receipt scan flow (`/expenses/scan`)
For bulk capture (Zoho's Autoscan equivalent, better).
1. Drop up to 50 receipts. Grid of 4:3 cards (reference project-grid style) each with a progress line and mono state: `UPLOADING → READING → READY` or `NEEDS REVIEW`.
2. Each READY card shows merchant, date, amount, category guess, confidence ring (e.g., `94%`), duplicate flag if any. Grayscale image, color on hover, `arrow-up-right` on hover.
3. Low-confidence fields (<80%) get a dashed underline and the card shows `NEEDS REVIEW`.
4. Right panel: selected card's editable fields.
5. Bottom bar: "Create 18 expenses" · "Create & add to new report" · "Discard".
6. Option "Group by trip" (AI clusters receipts by date range + city).

### 7.7 Reports list (`/reports`)
Header: "Reports." `( _58 )` · `+ New report`, `Build with AI`.
Tabs: Draft · Awaiting approval · Approved · Reimbursed · Archived · All.
Columns: Report # (mono) / name, Period (mono `01–15 DEC`), Submitter (approver/admin views), Expenses count, Total, Advance applied, To reimburse / To return, Status, Current approver + level (`L1 OF 2 · M. KHAN`), Policy flags, Branch, Zoho Org, Sync, Submitted date.
Bulk: Submit, Recall, Archive/Unarchive, Export, Retry sync.

### 7.8 Report detail (`/reports/:id`)
Full page, not drawer (it's a workspace).
- **Header**: mono `ER-00058`, h1 report name ("Dubai Gulfood visit."), period, status pill, sync chip, approval progress stepper (L1 Manager ✓ → L2 Director ●), actions (Submit, Recall/Take back, Approve, Reject, Forward, Reimburse [Admin], Archive, Share, Export PDF/CSV, Delete draft).
- **Settlement summary card** (from `v_expense_report_settlement`): Total expenses · Non-reimbursable · Advances applied · **Amount to reimburse** or **Amount to return** (whichever is non-zero, big h2). Formula shown in mono small: `412.00 − 300.00 = 112.00 TO REIMBURSE`.
- **Expenses section**: table of included expenses (same columns as expense list, compact). Actions: Add expenses (picker modal of unreported expenses with AI-suggested ones pre-checked), Remove, Reject single expense (approver; requires reason, Zoho `/expense/{id}/reject`), Bulk reject.
- **Advances section**: applied advances with amount applied (editable up to the unapplied balance), "Apply advance" picker, remove.
- **Policy section**: all violations in this report, each with justification text and approver action (Accept / Request change).
- **AI review card** (visible to approvers): 3 to 5 bullet summary, risk level (`LOW / MEDIUM / HIGH` mono), flags with links, "Why?" expandable. Never auto-acts.
- **Approval timeline**: vertical, each step with avatar, level, decision, comment, mono time. Includes forward events and recall events (Zoho `approvalhistory`).
- **Comments** tab and **History** tab and **Sync** tab (as 7.5).
- Submit flow: validate (Zoho `validate` equivalent): missing receipts, blocking policies, missing required fields. Shows a checklist modal; "Submit anyway" only for warnings, never blocking.
- Reject modal: reason (required), "Return for changes" vs "Reject" (final).
- Forward modal: choose approver, note.
- Reimburse modal (Admin): payment date, paid through account, reference #, amount (full or partial → creates reimbursement payment), notes. Cancel reimbursement available after.

### 7.9 Trips (`/trips`, `/trips/:id`)
List columns: Trip # / name, Destination (city, country), Dates, Type (DOMESTIC / INTERNATIONAL), Purpose, Budget, Spent so far, Status, Approver, Zoho Org, Sync.
Form: trip name, travel type, business purpose, departure city, destination country + city (multi-city allowed), start/end date, visa required, billable + customer, project, budget, other travellers (people picker), itinerary builder with blocks **Flight / Hotel / Car / Train / Bus / Ferry**, each with its own fields (e.g., Flight: from, to, depart date, time preference, class, seat/meal preference; Hotel: city, check-in/out, location preference), preferred advance request ("Request an advance for this trip" creates a linked advance draft).
Detail: header + itinerary timeline (vertical, mono dates), linked expenses (auto-grouped by date range), linked advances, budget vs spend bar, approval timeline, comments, sync. Actions: Submit, Approve, Reject, Cancel, Close trip, "Create report from trip".

### 7.10 Cash Advances (`/advances`, `/advances/:id`)
List columns: Advance # (mono `ADV-0042`), Date, Employee, Purpose, Requested, Approved, Paid, Applied, **Unapplied balance**, Due date (overdue in `--signal` outline pill), Status, Acknowledgement, Branch, Linked PR/Trip, Zoho Org, Sync.
Form: amount + currency, date, branch, paid through (preferred method), purpose/notes, trip link, PR link, project/customer, due date (default +30 days by policy), attachments.
Detail: amounts ladder (Requested → Approved → Paid → Applied → Unapplied) as a horizontal 5-step mono strip; ledger table (disbursements, repayments, adjustments with date, amount, account, reference); reports this advance was applied to; approval timeline; actions by role:
- Employee: Submit, Recall, **Acknowledge receipt** (shows when Paid; confirm modal "I received AED 2,000 in cash on 18 Dec").
- Approver: Approve (can change approved amount), Reject.
- Admin: Record disbursement, Record repayment, Adjustment, Void (Zoho `void`).

### 7.11 Purchase Requests (`/purchase-requests`) — LOCAL ONLY
Badge `LOCAL ONLY · NOT IN ZOHO` next to the title.
List columns: PR # (`PR-2026-0113`), Requester, Branch, Expected date, Items count, Estimated total, Current level (`L2 OF 4 · MANAGER`), Status (draft, submitted, in approval, approved, rejected, returned, ordered, received, closed, cancelled), Procurement notified (mono time or —).
Form: branch, department, expected date, currency, notes, items table (item name, description, quantity, unit, estimated unit cost optional, category), attachments. Total auto-sums when costs exist.
Detail: items table, approval stepper with **4 levels** (default route Director → Manager → Supervisor → Associate; admin-configurable order and level count), procurement status block (Notified, Ordered, Received with dates), linked advances and expenses ("Spent against this PR: AED 3,200 of 3,500"), comments, history.
Actions: Submit, Recall, Approve/Reject/Return at current level, Mark ordered/received (procurement users), Close, Cancel, "Request advance for this PR", "Add expense against this PR".

### 7.12 Approvals inbox (`/approvals`)
The approver's main workspace. Two-pane layout: **left list** (40%) and **right preview** (60%).
- Tabs: Reports · Trips · Advances · Purchase Requests · History (decided by me).
- List item: avatar, submitter, title, amount, age (mono `2D`), level (`L1 OF 2`), AI risk mono tag (`AI · LOW RISK` / `AI · 2 FLAGS`), policy count.
- Sort: oldest first (default), amount, risk.
- Preview: full record summary, receipts carousel (full color), AI review card, policy list, previous decisions.
- Actions sticky at bottom: **Approve** (A), **Reject** (R, reason required), Return for changes, Forward, Reject single expense (reports only). Optimistic update with Undo toast for 5s.
- Bulk mode: checkbox select + "Approve selected (6)" only enabled when none are high-risk or blocking; otherwise shows "3 need individual review".
- Delegation banner if approving on behalf of someone ("Approving for Omar Haddad until 31 Dec").
- Empty: "Inbox zero." in display size with a subtle reveal.

### 7.13 Reimbursements (`/reimbursements`) — Admin
- Tab **To pay**: approved reports with amount to reimburse, grouped by employee. Select → "Create reimbursement batch" (modal: payment date, account, method Bank transfer/Cash/Cheque/Payroll, reference). Mock creates `reimbursement` + `reimbursement_items` and marks reports REIMBURSED; pushes Zoho `reimburse` per report.
- Tab **To collect**: reports where employee owes money (amount to return) → "Record repayment".
- Tab **History**: batches with partial/staged payments (reimbursement_payments), status pending/approved/paid/failed/cancelled.
- Detail: batch header, reports included, payments list, "Add payment" for partial, "Cancel reimbursement".
- Export: bank file CSV (mock), payment advice PDF (mock).

### 7.14 Revolving Funds (`/funds`) — LOCAL ONLY
- Grid of fund cards (4:3 card style, bottom metadata row): fund name, branch/department, custodian avatar, **available balance** big, opening allocation, mono status. Asymmetric radii.
- Detail: balance header, ledger table (date, type ALLOCATION/REPLENISHMENT/EXPENSE/WITHDRAWAL/ADJUSTMENT, direction CR/DR, amount, linked expense, account, reference, posted by), running balance column, chart of balance over time.
- Actions: Record expense from fund (creates expense with Paid through = fund), Request replenishment (custodian), Approve/Pay replenishment (admin), Adjustment (admin; credit/debit required), Suspend/Close fund.
- Low balance warning when < 20% of allocation.

### 7.15 Cards (`/cards`)
- Cards strip: each card a monochrome rendering (black card, white mono number `•••• 4421`, holder, limit, spent MTD).
- Transactions table: date, merchant, amount, card, matched expense (or `UNMATCHED`), receipt status, status (unmatched / matched / missing receipt / personal). Actions: Match to expense (AI suggests the best match with confidence), Create expense from transaction, Mark personal.
- Admin: assign card to employee, set limits (UI only). Note in UI: "Card feeds connect in Phase 2."

### 7.16 Analytics (`/analytics`)
Monochrome charts (Recharts restyled). Every chart has: mono title, period selector, "Ask AI about this chart", export PNG/CSV, and drill-down to a filtered list.
Tabs:
- **Overview**: spend over time (line), spend by category (horizontal bars), by branch & business type (stacked with hatching), by department, top merchants, reimbursable vs non.
- **Approvals**: average approval time per level, items pending by age bucket, approver leaderboard (time to decide).
- **Policy**: violations by type over time, top violators (Admin only), override rate.
- **Advances & Funds**: unapplied advances by employee (`v_unreported_cash_advances`), overdue advances, revolving fund balances (`v_revolving_fund_balances`).
- **Accounting views**: six tables mirroring the SQL views: expense by employee/department, unreported cash advances, revolving fund balances, pending expenses, unreported expenses, report settlement. Each exportable.
- **Custom reports**: builder with dimension pickers (rows, columns, measure, filters) → pivot table + chart; save and share.
- **AI insights strip** at top: 3 generated insights ("Meals spend at MSSI is up 38% vs November, driven by 4 client dinners."), each with "Show me" drill.
Scope follows role and the Zoho Org switcher.

### 7.17 AI Assistant (panel ⌘J and `/assistant`)
See Section 8.

### 7.18 Notifications (`/notifications` and bell popover)
Grouped Today / Earlier. Types: approval needed, approved, rejected, returned, comment/mention, reimbursed, advance paid (needs acknowledgement), policy violation, sync failed (admin), conflict (admin), PR procurement notice. Each with mono time, link, "Mark read". Preferences in Profile: per type in-app/email.

### 7.19 Admin Settings (`/settings`)
Left sub-nav (mono group headers), content right. Every list page uses the standard table; every item opens a drawer form. Items marked (Z) sync to Zoho; (L) local only.

**ORGANIZATION**
- *General* (L): company name, logo upload (shown grayscale), base currency, fiscal year start, date format, time zone.
- *Branches & business types* (L): RARE (B2B, Retail), MSSI (B2B, Supermarket); add/edit branches, map business types.
- *Departments* (Z for Zoho department where supported, else L) and *Cost centers* (L).
- *Payment accounts* (L): Petty cash, Bank, Corporate card, Wallet, Other. Masked numbers only.

**PEOPLE**
- *Users* (Z): table of 60 users: name, email, employee #, branch, department, job level (Associate/Supervisor/Manager/Director), manager (reports to), role(s), Zoho orgs mapped (chips `Z-01 Z-03`), status (active/invited/inactive), last active. Actions: Invite, Edit, Deactivate/Activate, Change role, Map to Zoho orgs, Resend invite. Bulk import CSV.
- *Roles & permissions* (L): Admin, Approver, Employee, Auditor + custom roles; permission grid by module × action (view own/view all/create/edit/delete/approve/export).
- *Delegations* (L): out-of-office approver delegation with date range.

**SPEND SETUP**
- *Expense categories* (Z): name, icon, GL code, parent category, enabled per branch, receipt required above amount, daily/per-expense limit, mapped Zoho category per org.
- *Taxes* (Z): name, rate %, type, mapped Zoho tax per org.
- *Currencies & exchange rates* (Z): enabled currencies, manual rates with effective date, "auto rates" toggle (mock).
- *Projects* (Z), *Customers* (Z), *Merchants* (L): standard CRUD.
- *Reporting tags* (Z): tag name, options, mandatory?, applies to (expenses/reports/trips/advances).
- *Custom fields* (Z where supported): module, label, type (text, number, date, dropdown, checkbox, lookup), mandatory, show on create.
- *Mileage rates* and *Per diem rates* (Z): by vehicle/location with effective dates.

**CONTROLS**
- *Policies* (L, mirrored as policy names in Zoho): policy builder with rules: category limits (per expense, per day, per trip), receipt required above X, max age in days, duplicate detection on/off with sensitivity, PR required for categories above X, advance limit per employee, overdue advance days, per diem caps; severity per rule (info/warning/blocking); scope (branch, department, job level). Test panel: "Run this policy against last 30 days" (mock shows hits).
- *Approval workflows* (L): visual builder per module (Expense Report, Trip, Advance, Purchase Request, Reimbursement). Levels 1 to 4. Each level: approver type (Manager chain to job level X, specific person, role, department head), parallel vs sequential, amount threshold conditions ("If total > 5,000 add Director"), auto-approve rules, escalation after N days. Defaults: Purchase Request 4 levels (Director → Manager → Supervisor → Associate), Employee Report 2 levels. Visual: horizontal node chain with 1px connectors.
- *Procurement recipients* (L): who gets PR notifications, per branch.
- *Automation & notifications* (L): rules like Zoho's workflow rules (trigger: created/edited/submitted/approved/rejected/date-based → action: email, in-app, field update, webhook) for our own app.

**INTEGRATIONS**
- *Zoho organizations* → links to Sync Center Connections.
- *Microsoft Entra ID SSO* (mock settings: tenant ID, enforce SSO toggle).
- *AI settings*: toggles for each AI feature, OCR language list, "AI never auto-approves" (locked on), data retention note.
- *API & webhooks (outbound)*: future placeholder.

**DATA**
- *Import* (CSV templates for expenses, users, categories) with column mapping UI and dry-run preview.
- *Export* (all modules, CSV/XLSX), *Backups* note (Phase 2).

### 7.20 Audit log (`/audit`)
Table: time (mono, to the second), actor, action (CREATE/UPDATE/DELETE/SUBMIT/APPROVE/REJECT/PAY/REPAY/ADJUST/SYNC/LOGIN), entity type + ID link, summary, IP (mock), source (WEB / MOBILE / ZOHO WEBHOOK / SYSTEM). Filters, export. Row opens a diff view (before/after JSON, changed keys highlighted with black underline).

### 7.21 Profile (`/profile`)
Personal info, default Zoho org, default branch, default currency, approver (read-only), delegate approvals, notification preferences, appearance (Light/Dark/System, density Comfortable/Compact, Studio cursor on/off, reduce motion), connected devices (mock), sign out.

---

## 8. AI features (UI in Phase 1, mocked responses)

Principles shown in the UI:
1. **AI suggests, people decide.** AI never submits, approves, rejects or pays on its own. Every AI-filled value carries the `AI` tag until confirmed or edited.
2. **Show the why.** Every AI output has a "Why?" expander with the evidence (receipt region, matching rule, similar past expense).
3. **Show confidence.** Per-field confidence (0 to 100) shown as a small mono number; fields below 80 get a dashed underline and are listed in "Needs review".
4. **One shortcut.** ⌘J opens the assistant anywhere with the current page and selection as context.

| # | Feature | Where | UI behavior | Mock |
|---|---|---|---|---|
| A1 | **Receipt OCR** | New expense, Scan flow, mobile camera | Scan-line animation, fields fill in with stagger, bounding boxes on hover, per-field confidence, language detected chip (`AR → EN`) | `ai.extractReceipt(file)` returns fixed results from 12 sample receipts, keyed by filename hash; 1.2 to 2.5s delay; 1 in 12 returns low confidence |
| A2 | **Auto-categorize** | Category field | Top suggestion as a chip above the field "Meals & Entertainment · 92%", 2 alternates | rules by merchant keyword |
| A3 | **Itemize receipt** | Itemized mode | "Itemize from receipt" fills line items | sample items |
| A4 | **Duplicate detection** | On save + list badge | Compare modal (7.4) | same employee + amount ±1% + date ±2 days, or same receipt hash |
| A5 | **Live policy check** | Expense form, report submit | Policy panel with pass/warn/block | evaluates seeded policies client-side |
| A6 | **Report builder ("Build with AI")** | Reports, Home KPI | Modal: "I grouped 14 unreported expenses into 2 reports: *Dubai Gulfood 10–14 Dec* (9) and *Local client meetings Dec* (5)." Preview, edit, Create drafts | cluster by date gaps > 3 days and city |
| A7 | **Approval pre-check** | Approvals inbox, report detail | Risk level + flags: missing receipts, policy breaks, weekend/holiday spend, amount just under limit, merchant first-time, round amounts, duplicate across employees, receipt date ≠ expense date | deterministic scoring function |
| A8 | **Ask RARE (assistant)** | ⌘J panel, `/assistant` | Chat with streaming text, tool-result cards (tables, mini charts, record links), suggested prompts, "Insert into form" buttons | canned intents (below) |
| A9 | **Natural-language search/filters** | Table search "Ask AI" toggle, ⌘K | "meals over 200 at MSSI last month not in a report" → filter chips appear, user can edit chips | small parser: keywords for category, branch, date phrases, amounts, status |
| A10 | **Spend insights & anomalies** | Analytics top strip, Admin home | 3 insight cards with "Show me" | precomputed from mock data |
| A11 | **Policy Q&A** | Assistant, "?" next to policy warnings | "Can I claim a client dinner for 6 people?" → answer citing the policy rule | answers from policy JSON |
| A12 | **Trip grouping & missing receipts nudges** | Home, Trip detail | "3 expenses during your Dubai trip have no receipt" | rule |
| A13 | **Card match** | Cards | Best expense match with confidence | amount/date/merchant similarity |
| A14 | **Sync conflict explainer** | Sync Center → Conflicts | "Zoho changed category to Travel at 10:42 after Rishi changed it to Meals at 10:40. Suggest keeping RARE value because the receipt says restaurant." | rule |

**Assistant panel UI**: 420px right panel, `--ink` header with mono `ASK RARE`, white body, messages without bubbles (editorial: user text in 14px/600, AI in 14px/400 with a 1px left line), input at bottom with attach-receipt button and "Context: Report ER-00058" chip that can be removed. Suggested prompts on empty state as large 20px/700 lines that reveal on open:
- "What's waiting for my approval?"
- "How much did MSSI spend on travel this quarter?"
- "Create an expense from this receipt"
- "Why was my report returned?"
- "Which advances are overdue?"

Canned intents in mock: approvals summary, spend query (returns table + bar chart card), create expense (opens prefilled drawer), policy question, report status, overdue advances, sync status (admin).

Phase 2 note for the backend: AI calls go through our backend (Claude API), never from the browser; OCR may use Claude vision. The UI only calls `/src/api/ai.ts`.

---

## 9. Multi-Zoho-org sync UI

### 9.1 Concepts
- **Zoho Org (connection)**: one of our ~10 Zoho Expense organizations. Fields: `code` (Z-01…Z-10), `name`, `zoho_organization_id`, `data_center` (.com/.eu/.in/.com.au/.jp/.ca/.com.cn/.sa), `branch_id`, status (connected / token expiring / disconnected / paused), `last_sync_at`, API usage today vs daily limit, per-minute usage vs 100, plan (Standard/Premium/Enterprise).
- **Mapping**: every synced entity needs our ID ↔ Zoho ID per org (users, categories, taxes, currencies, projects, customers, tags, departments). One RARE category maps to a different Zoho `category_id` in each org.
- **Record target**: every expense/report/trip/advance has exactly one target Zoho org (default from employee mapping).
- **Direction**: Outbound (RARE → Zoho via API) and Inbound (Zoho → RARE via webhook).

### 9.2 Global Zoho Org switcher (topbar)
Dropdown showing `ALL ORGS` or one org (`Z-03 · RARE Retail`). Changes the scope of lists, dashboards and analytics. Each option shows a health dot and last sync. Admin sees "Manage connections". Employees only see orgs they are mapped to (most will have one, in which case the switcher shows a static label).

### 9.3 Sync chip (on every syncable record, list and detail)
Mono 10px chip, 20px tall:
| State | Look | Meaning |
|---|---|---|
| `LOCAL` | dashed outline | Saved in RARE, not meant for Zoho (local-only module or draft not yet pushed) |
| `QUEUED` | outline + clock icon | Waiting for the sync worker |
| `SYNCING` | outline + spinning 1px ring | Call in progress |
| `SYNCED · 2M` | filled black, white text | Matches Zoho; relative time |
| `RETRYING 2/5` | outline + rotate icon | Failed temporarily (e.g. 429 rate limit), will retry |
| `FAILED` | `--signal` outline + alert | Needs admin action; tooltip shows error code + message |
| `CONFLICT` | black outline with diagonal hatch fill | Both sides changed |
| `INBOUND · 5M` | filled black + arrow-down-left | Last change came from Zoho |
Hover → popover with org, Zoho ID, last attempt, "View sync details".

### 9.4 Sync Center (`/sync`)
Header "Sync Center." with an overall health sentence: "9 of 10 organizations healthy. 3 items need attention."
Tabs:
1. **Overview**: grid of 10 org cards (4:3 style, bottom metadata row with `Z-03`, DC, plan). Each card: status, last sync, today's API calls meter (e.g., `1,240 / 10,000`), per-minute meter sparkline (limit line at 100), queued/failed/conflict counts, buttons Pause / Resume / Sync now. Plus a timeline chart of sync events in the last 24h.
2. **Queue**: table of pending outbound jobs: entity, action (CREATE/UPDATE/DELETE/SUBMIT/APPROVE/REIMBURSE/UPLOAD RECEIPT), target org, attempts, next attempt time, priority. Actions: Run now, Cancel.
3. **Failures**: entity, org, Zoho error code + message (examples: `44 · RATE LIMIT PER MINUTE`, `45 · DAILY LIMIT`, `1070 · TOO MANY CONCURRENT`, `MAPPING MISSING · CATEGORY "TOLLS" HAS NO ZOHO ID IN Z-04`, `401 · TOKEN EXPIRED`), first failed, attempts. Actions: Retry, Retry all of this type, Fix mapping (deep link), Mark as local only, View payload.
4. **Conflicts**: list + resolver. Resolver = side-by-side diff: left "RARE" value, right "ZOHO" value, per field radio; AI explainer (A14) on top; buttons "Keep RARE for all", "Keep Zoho for all", "Apply selection". Resolution pushes or pulls accordingly.
5. **Webhooks (inbound)**: log of received Zoho webhooks: time, org, module, event (created/edited/deleted/submitted/approved/rejected), entity ID, signature (`VERIFIED` filled / `INVALID` signal), processing result (applied / ignored-echo / conflict / error), payload viewer. Setup helper card per org: our endpoint URL (mock `https://api.rare-expense.internal/webhooks/zoho/Z-03`), secret token status, checklist of workflow rules to create in Zoho for each module.
6. **Mappings**: matrix per entity type. Rows = RARE items (e.g., categories), columns = orgs Z-01…Z-10, cells = mapped Zoho name or `UNMAPPED` dashed. Actions: Auto-match by name (AI), Pull from Zoho, Push missing to Zoho, edit cell.
7. **Connections**: add/edit org (name, code, Zoho org ID, DC, linked branch, OAuth status with "Connect with Zoho" button that in Phase 1 fakes success), scopes list (`ZohoExpense.expense.ALL`, `.expensereport.ALL`, `.trip.ALL`, `.advance.ALL`, `.users.ALL`, `.settings.ALL`, `.approval.CREATE`, `.reimbursement.CREATE`, `.orgsettings.READ`; mark as "confirm in Phase 2"), token expiry, sync settings (direction: two-way / push only / pull only, which modules, conflict policy: ask / RARE wins / Zoho wins).

### 9.5 Mock sync engine behavior (Phase 1)
A small in-browser simulator (`/src/api/mock/syncSimulator.ts`):
- On save of a syncable record: chip `QUEUED` → after 0.8s `SYNCING` → after 0.7 to 3s `SYNCED`.
- 5% of jobs fail with a random realistic error; 429s auto-retry with backoff (2s, 4s, 8s…) up to 5.
- Every 45s, simulate an inbound webhook that edits one random synced record (shows `INBOUND` chip + notification to admin). 1 in 6 of those creates a CONFLICT when the record was edited locally in the last 2 minutes.
- Org Z-07 seeded as "token expiring in 3 days", Z-09 seeded "disconnected" so error UI is visible.
- A dev panel (only in dev builds, bottom-left floating mono button `SIM`) to force: fail next sync, trigger webhook, trigger conflict, go offline, set latency.

---

## 10. Cross-cutting states and behaviors

- **Loading**: skeletons that match final layout; never spinners for whole pages.
- **Empty**: editorial sentence + action (see 4.6).
- **Error**: inline card "Couldn't load expenses." + mono error code + Retry. Global error boundary page "Something broke." with a copy-diagnostics button.
- **Permission denied**: "Not yours to see." + who to ask.
- **Offline**: top banner black "OFFLINE · CHANGES WILL SAVE WHEN YOU RECONNECT". Mock queue of local saves.
- **Optimistic updates** with Undo for approve/reject/delete (5s).
- **Unsaved changes** guard on drawers and pages.
- **Concurrency**: if a record changed since opened (mock `version` mismatch), show "This changed while you were editing" with Reload / Overwrite.
- **Numbers**: amounts stored as strings or integer minor units in mock; displayed with Intl.NumberFormat; base currency conversion shown everywhere it matters.
- **Dates**: stored ISO; shown `21 DEC 2026` mono in tables, "21 Dec 2026" in prose.
- **i18n-ready**: all strings in `/src/i18n/en.ts`.
- **Mobile**: all create/approve flows work at 375px; camera capture via `<input type="file" accept="image/*" capture="environment">`.
- **Performance**: lists virtualized above 200 rows; route-level code splitting; images lazy.

---

## 11. Data model (TypeScript types for `/src/types`)

Names follow our SQL schema (snake_case keys, like the API will return). IDs are UUID strings. Money is `string` decimal (e.g., "1240.0000") to avoid float errors; convert with a `money.ts` helper.

```ts
// Common
export type ID = string;
export type ISODate = string;       // "2026-12-21"
export type ISODateTime = string;   // "2026-12-21T06:38:05Z"
export type Money = string;         // decimal string, 4dp
export type Currency = "AED" | "USD" | "INR" | "EUR" | "GBP" | "SAR" | "SGD" | string;

export type SyncState = "local" | "queued" | "syncing" | "synced" | "retrying" | "failed" | "conflict" | "inbound";
export interface SyncInfo {
  zoho_org_id: ID | null;          // our ZohoOrg.id
  zoho_entity_id: string | null;   // Zoho's id (e.g. expense_id)
  state: SyncState;
  last_synced_at: ISODateTime | null;
  last_attempt_at: ISODateTime | null;
  attempts: number;
  error_code?: string; error_message?: string;
  local_only?: boolean;
}
export interface Audit { created_at: ISODateTime; updated_at: ISODateTime; created_by: ID; updated_by: ID; version: number; deleted_at?: ISODateTime | null; }

// Org structure
export interface Organization { id: ID; name: string; base_currency: Currency; timezone: string; fiscal_year_start_month: number; logo_url?: string; }
export type BusinessType = "b2b" | "retail" | "supermarket" | "other";
export interface Branch { id: ID; code: "RARE" | "MSSI" | string; name: string; business_types: BusinessType[]; status: "active" | "inactive"; }
export interface Department { id: ID; code: string; name: string; branch_id?: ID; }
export interface CostCenter { id: ID; code: string; name: string; }
export type JobLevel = "associate" | "supervisor" | "manager" | "director";
export type RoleCode = "admin" | "approver" | "employee" | "auditor" | string;
export interface Employee extends Audit {
  id: ID; employee_number: string; first_name: string; last_name: string; email: string; avatar_url?: string;
  branch_id: ID; department_id: ID; cost_center_id?: ID; job_level: JobLevel; manager_id: ID | null;
  roles: RoleCode[]; status: "active" | "invited" | "inactive"; zoho_org_ids: ID[]; default_zoho_org_id: ID;
  policy_id?: ID; delegate?: { employee_id: ID; from: ISODate; to: ISODate } | null;
}

// Zoho connections
export interface ZohoOrg {
  id: ID; code: string; /* Z-01 */ name: string; zoho_organization_id: string;
  data_center: ".com" | ".eu" | ".in" | ".com.au" | ".jp" | ".ca" | ".com.cn" | ".sa";
  branch_id?: ID; plan: "standard" | "premium" | "enterprise";
  status: "connected" | "token_expiring" | "disconnected" | "paused";
  token_expires_at: ISODateTime; last_sync_at: ISODateTime | null;
  api_calls_today: number; daily_limit: number; calls_last_minute: number; per_minute_limit: 100;
  sync_direction: "two_way" | "push_only" | "pull_only"; conflict_policy: "ask" | "rare_wins" | "zoho_wins";
  modules: Array<"expenses" | "reports" | "trips" | "advances" | "users" | "categories" | "taxes" | "currencies" | "projects" | "customers" | "tags">;
  webhook_secret_set: boolean;
}
export interface EntityMapping { id: ID; entity_type: "employee" | "category" | "tax" | "currency" | "project" | "customer" | "tag" | "tag_option" | "department"; rare_id: ID; zoho_org_id: ID; zoho_id: string | null; zoho_name?: string; }

// Reference data
export interface Category { id: ID; name: string; icon: string; gl_code?: string; parent_id?: ID; receipt_required_above?: Money; per_expense_limit?: Money; daily_limit?: Money; enabled: boolean; }
export interface Tax { id: ID; name: string; rate: number; }
export interface CurrencyRate { code: Currency; rate_to_base: string; effective_date: ISODate; }
export interface Project { id: ID; name: string; code: string; customer_id?: ID; status: "active" | "inactive"; }
export interface Customer { id: ID; name: string; email?: string; }
export interface Merchant { id: ID; name: string; default_category_id?: ID; }
export interface ReportingTag { id: ID; name: string; mandatory: boolean; applies_to: Array<"expense" | "report" | "trip" | "advance">; options: { id: ID; name: string }[]; }
export interface CustomField { id: ID; module: "expense" | "report" | "trip" | "advance" | "purchase_request"; label: string; type: "text" | "number" | "date" | "dropdown" | "checkbox"; options?: string[]; mandatory: boolean; }
export interface PaymentAccount { id: ID; name: string; type: "personal" | "petty_cash" | "bank" | "corporate_card" | "wallet" | "revolving_fund" | "other"; masked_number?: string; currency: Currency; }

// Expenses
export type ExpenseStatus = "unreported" | "unsubmitted" | "submitted" | "approved" | "rejected" | "reimbursed";
export interface ExpenseDocument { id: ID; file_name: string; media_type: string; size: number; url: string; sha256: string; is_primary: boolean;
  extraction_status: "pending" | "extracted" | "failed" | "manual"; extracted_data?: ReceiptExtraction; }
export interface ExpenseLineItem { id: ID; line_number: number; description?: string; category_id: ID; quantity: string; unit_price: Money; amount: Money; tax_id?: ID; tax_amount: Money; tags?: { tag_id: ID; option_id: ID }[]; }
export interface ExpenseSplit { id: ID; amount: Money; category_id?: ID; project_id?: ID; customer_id?: ID; }
export interface Expense extends Audit {
  id: ID; expense_number: string; employee_id: ID; expense_type: "standard" | "mileage" | "per_diem" | "itemized";
  expense_date: ISODate; merchant_id?: ID; merchant_name: string; amount: Money; currency: Currency; exchange_rate: string; base_amount: Money;
  tax_id?: ID; tax_amount: Money; is_inclusive_tax: boolean; category_id: ID | null;
  line_items: ExpenseLineItem[]; splits: ExpenseSplit[]; documents: ExpenseDocument[];
  payment_account_id: ID; is_reimbursable: boolean; is_billable: boolean; incurred_for: "business" | "personal" | "mixed";
  branch_id: ID; business_type?: BusinessType; department_id?: ID; project_id?: ID; customer_id?: ID;
  reference_number?: string; purchase_request_id?: ID; purchase_request_item_id?: ID; advance_id?: ID; revolving_fund_id?: ID; trip_id?: ID; report_id?: ID | null;
  description?: string; attendees?: { employee_id?: ID; name: string }[]; tags?: { tag_id: ID; option_id: ID }[]; custom_fields?: Record<string, unknown>;
  mileage?: { from: string; to: string; stops?: string[]; distance: number; unit: "km" | "mi"; rate: Money; round_trip: boolean };
  per_diem?: { location: string; from: ISODateTime; to: ISODateTime; rate_id: ID; days: number; meals_deducted: number };
  status: ExpenseStatus; policy_status: "not_checked" | "ok" | "warning" | "blocked"; violations: PolicyViolation[];
  duplicate_of_expense_id?: ID | null; receipt_match_status: "not_checked" | "matched" | "mismatch" | "no_receipt";
  ai?: { fields: Record<string, { value: unknown; confidence: number; confirmed: boolean }>; };
  sync: SyncInfo;
}
export interface ReceiptExtraction { merchant?: string; date?: ISODate; total?: Money; currency?: Currency; tax?: Money; category_suggestion?: { category_id: ID; confidence: number }[];
  line_items?: { description: string; amount: Money; quantity?: string }[]; language?: string; confidence: Record<string, number>; boxes?: Record<string, [number, number, number, number]>; }

// Reports
export type ReportStatus = "draft" | "submitted" | "in_approval" | "approved" | "rejected" | "returned" | "recalled" | "reimbursed" | "archived";
export interface ExpenseReport extends Audit {
  id: ID; report_number: string; report_name: string; description?: string; employee_id: ID; branch_id: ID;
  period_start: ISODate; period_end: ISODate; currency: Currency; expense_ids: ID[];
  advances_applied: { advance_id: ID; amount_applied: Money }[];
  total_expense_amount: Money; reimbursable_total: Money; non_reimbursable_total: Money; total_advance_applied: Money;
  amount_to_reimburse: Money; amount_to_return: Money;
  project_id?: ID; customer_id?: ID; trip_id?: ID; tags?: { tag_id: ID; option_id: ID }[];
  status: ReportStatus; approval: ApprovalInstance; submitted_at?: ISODateTime; approved_at?: ISODateTime; reimbursed_at?: ISODateTime;
  comments: Comment[]; sync: SyncInfo;
}

// Approvals (generic)
export type ApprovableType = "expense_report" | "trip" | "cash_advance" | "purchase_request" | "reimbursement";
export interface ApprovalStep { step_number: number; required_level?: JobLevel; approver_employee_id: ID; parallel_group?: number;
  decision: "pending" | "approved" | "rejected" | "returned" | "skipped" | "forwarded"; comment?: string; decided_at?: ISODateTime; on_behalf_of?: ID; }
export interface ApprovalInstance { workflow_id: ID; entity_type: ApprovableType; current_step: number; total_steps: number; steps: ApprovalStep[]; }
export interface ApprovalWorkflow { id: ID; module: ApprovableType; name: string; branch_id?: ID; is_default: boolean;
  steps: { step_number: number; approver_type: "manager_chain_level" | "employee" | "role" | "department_head"; job_level?: JobLevel; employee_id?: ID; role?: RoleCode; parallel?: boolean; condition?: { field: string; op: ">" | ">=" | "<" | "=="; value: string } }[];
  escalate_after_days?: number; }

// Trips
export type TripStatus = "draft" | "submitted" | "approved" | "rejected" | "cancelled" | "closed";
export interface Itinerary { id: ID; kind: "flight" | "hotel" | "car" | "train" | "bus" | "ferry"; from?: string; to?: string; city?: string; depart_date?: ISODate; return_date?: ISODate; check_in?: ISODate; check_out?: ISODate; preferences?: string; }
export interface Trip extends Audit { id: ID; trip_number: string; trip_name: string; employee_id: ID; travel_type: "domestic" | "international"; business_purpose: string;
  departure: string; destination_country: string; destination_city: string; start_date: ISODate; end_date: ISODate; is_visa_required: boolean; is_billable: boolean;
  customer_id?: ID; project_id?: ID; budget?: Money; currency: Currency; other_travellers: ID[]; itineraries: Itinerary[];
  status: TripStatus; approval: ApprovalInstance; sync: SyncInfo; }

// Cash advances
export type AdvanceStatus = "draft" | "submitted" | "in_approval" | "approved" | "rejected" | "recalled" | "paid" | "acknowledged" | "partially_settled" | "settled" | "void" | "cancelled";
export interface CashAdvanceTransaction { id: ID; type: "disbursement" | "repayment" | "adjustment"; date: ISODate; amount: Money; payment_account_id?: ID; reference?: string; direction?: "credit" | "debit"; posted_by: ID; }
export interface CashAdvance extends Audit { id: ID; advance_number: string; employee_id: ID; branch_id: ID; advance_date: ISODate; due_date?: ISODate; currency: Currency;
  requested_amount: Money; approved_amount?: Money; paid_amount: Money; applied_amount: Money; unapplied_amount: Money;
  purpose: string; payment_account_id?: ID; purchase_request_id?: ID; trip_id?: ID; project_id?: ID; customer_id?: ID;
  acknowledgement_status: "not_required" | "pending" | "acknowledged"; acknowledged_at?: ISODateTime;
  transactions: CashAdvanceTransaction[]; report_ids: ID[]; status: AdvanceStatus; approval: ApprovalInstance; sync: SyncInfo; }

// Purchase requests (local only)
export type PRStatus = "draft" | "submitted" | "in_approval" | "approved" | "rejected" | "returned" | "ordered" | "received" | "closed" | "cancelled";
export interface PurchaseRequestItem { id: ID; line_number: number; item_name: string; description?: string; quantity: string; unit?: string; estimated_unit_cost?: Money; category_id?: ID; }
export interface PurchaseRequest extends Audit { id: ID; pr_number: string; requester_employee_id: ID; branch_id: ID; department_id?: ID; expected_date: ISODate; currency: Currency; notes?: string;
  items: PurchaseRequestItem[]; estimated_total: Money; status: PRStatus; approval: ApprovalInstance; procurement_notified_at?: ISODateTime; ordered_at?: ISODateTime; received_at?: ISODateTime; sync: SyncInfo /* always local */; }

// Reimbursements
export interface Reimbursement extends Audit { id: ID; reimbursement_number: string; employee_id: ID; currency: Currency; amount: Money; paid_amount: Money;
  status: "pending" | "approved" | "paid" | "partially_paid" | "failed" | "cancelled"; payment_method: "bank_transfer" | "cash" | "cheque" | "payroll";
  items: { report_id: ID; amount: Money }[]; payments: { id: ID; date: ISODate; amount: Money; payment_account_id: ID; reference?: string }[]; notes?: string; sync: SyncInfo; }

// Revolving funds (local only)
export interface RevolvingFund { id: ID; code: string; name: string; branch_id: ID; department_id: ID; custodian_employee_id: ID; currency: Currency; allocated_amount: Money; available_balance: Money; status: "active" | "suspended" | "closed"; }
export interface RevolvingFundTransaction { id: ID; fund_id: ID; date: ISODate; type: "allocation" | "replenishment" | "expense" | "withdrawal" | "adjustment"; direction: "credit" | "debit"; amount: Money; expense_id?: ID; payment_account_id?: ID; reference?: string; posted_by: ID; }

// Cards
export interface CorporateCard { id: ID; holder_employee_id: ID; masked_number: string; network: string; limit: Money; currency: Currency; status: "active" | "frozen"; }
export interface CardTransaction { id: ID; card_id: ID; date: ISODate; merchant: string; amount: Money; currency: Currency; status: "unmatched" | "matched" | "missing_receipt" | "personal"; matched_expense_id?: ID; }

// Policies
export interface Policy { id: ID; code: string; name: string; type: "category_limit" | "receipt_required" | "max_age" | "duplicate_expense" | "pr_process" | "overdue" | "receipt_mismatch" | "cash_advance_limit" | "per_diem_cap" | "other";
  config: Record<string, unknown>; severity: "info" | "warning" | "blocking"; scope?: { branch_ids?: ID[]; department_ids?: ID[]; job_levels?: JobLevel[] }; active: boolean; }
export interface PolicyViolation { id: ID; policy_id: ID; entity_type: string; entity_id: ID; severity: "info" | "warning" | "blocking"; message: string; status: "open" | "under_review" | "resolved" | "dismissed"; justification?: string; }

// Misc
export interface Comment { id: ID; author_id: ID; body: string; created_at: ISODateTime; mentions?: ID[]; }
export interface Notification { id: ID; type: string; title: string; body?: string; entity_type?: string; entity_id?: ID; read: boolean; created_at: ISODateTime; }
export interface AuditEvent { id: ID; at: ISODateTime; actor_id: ID | "system" | "zoho"; action: string; entity_type: string; entity_id: ID; summary: string; before?: unknown; after?: unknown; source: "web" | "mobile" | "zoho_webhook" | "system"; ip?: string; }
export interface SyncJob { id: ID; entity_type: string; entity_id: ID; action: "create" | "update" | "delete" | "submit" | "approve" | "reject" | "reimburse" | "upload_receipt"; zoho_org_id: ID; attempts: number; next_attempt_at?: ISODateTime; state: "queued" | "running" | "failed" | "done"; error_code?: string; error_message?: string; payload: unknown; }
export interface WebhookEvent { id: ID; received_at: ISODateTime; zoho_org_id: ID; module: string; event: "created" | "edited" | "deleted" | "submitted" | "approved" | "rejected"; zoho_entity_id: string; signature_valid: boolean; result: "applied" | "ignored_echo" | "conflict" | "error"; payload: unknown; }
export interface SyncConflict { id: ID; entity_type: string; entity_id: ID; zoho_org_id: ID; fields: { field: string; rare_value: unknown; zoho_value: unknown; rare_changed_at: ISODateTime; zoho_changed_at: ISODateTime }[]; status: "open" | "resolved"; }
```

---

## 12. Mock data (seed)

Create `/src/api/mock/seed.ts` with a seeded random generator (e.g., `seedrandom("rare-2026")`) so data is identical on every load. Persist changes to localStorage under `rare-expense-db-v1`, with a "Reset demo data" button in the dev panel and in Profile (dev only).

| Entity | Count | Notes |
|---|---|---|
| Organization | 1 | "RARE Global Food", base currency **AED** (placeholder, change in Settings; confirm with Finance) |
| Branches | 2 | RARE (B2B, Retail), MSSI (B2B, Supermarket) |
| Departments | 8 | Finance, Procurement, Sales B2B, Retail Ops, Supermarket Ops, Logistics, IT, Management |
| Employees | 60 | 2 Directors, 6 Managers, 10 Supervisors, 42 Associates; manager chain valid; 4 admins (Finance), 1 auditor; mixed names from the region |
| Zoho orgs | 10 | Z-01 to Z-10, placeholder names like "RARE Group HQ", "RARE B2B", "RARE Retail", "MSSI B2B", "MSSI Supermarket", "RARE Logistics", "RARE Procurement", "RARE Projects", "RARE Events", "RARE Sandbox". DCs mostly `.com`, one `.in`, one `.eu`. Z-07 token expiring, Z-09 disconnected |
| Categories | 22 | Meals, Client entertainment, Airfare, Hotel, Taxi & ride-hailing, Fuel, Mileage, Per diem, Parking & tolls, Office supplies, Courier, Telephone & internet, Software, Training, Visa fees, Samples & tasting, Packaging, Cold-chain supplies, Market visits, Gifts, Repairs & maintenance, Miscellaneous |
| Taxes | 3 | VAT 5%, Zero-rated 0%, Exempt |
| Currencies | 7 | AED, USD, EUR, GBP, INR, SAR, SGD with rates |
| Projects / Customers | 12 / 15 | |
| Merchants | 40 | realistic (airlines, hotels, taxi, restaurants, supermarkets, suppliers) |
| Reporting tags | 3 | Cost type (CapEx/OpEx), Channel (B2B/Retail/Supermarket), Event (Gulfood 2026, Ramadan campaign, none) |
| Payment accounts | 8 | Personal, Petty cash RARE, Petty cash MSSI, Bank ENBD ••3301, 3 corporate cards, Wallet |
| Expenses | 420 | last 6 months; ~30% unreported, statuses spread; 60 with policy warnings, 12 blocking, 8 duplicates pairs, 25 without receipts, 30 itemized, 20 mileage, 10 per diem; multi-currency 20% |
| Reports | 60 | all statuses incl. 12 awaiting approval at L1/L2, 4 returned, 3 recalled |
| Trips | 25 | domestic + international, with itineraries |
| Cash advances | 32 | all statuses; 6 overdue; 5 pending acknowledgement |
| Purchase requests | 18 | across 4 approval levels and procurement states |
| Reimbursements | 20 | incl. 3 partially paid |
| Revolving funds | 4 | RARE Logistics petty cash, MSSI Store float, Procurement fund, Events fund; with 80 ledger rows |
| Cards / transactions | 6 / 150 | 40 unmatched |
| Policies | 10 | see 7.19 Controls |
| Notifications | 50 per demo user | |
| Audit events | 600 | |
| Sync jobs / failures / conflicts / webhooks | 30 / 9 / 4 / 200 | |
| Receipt images | 12 | ship as static files in `/public/mock-receipts/` (generate simple receipt-like images or SVGs with merchant, items, total; include one Arabic receipt) |

**Demo logins (dev hint on login page)**: `admin@rare.demo` (Finance Admin, Director), `approver@rare.demo` (Manager, Sales B2B), `employee@rare.demo` (Associate, Retail Ops), `auditor@rare.demo`. Also a dev role switcher in the sidebar footer.

All names, org names and numbers are fake placeholders. No real employee data in Phase 1.

---

## 13. API layer contract (what the backend will implement later)

Folder: `/src/api`. Components call **only** these functions through TanStack Query hooks in `/src/hooks`. Each module exports functions with the same signatures for the mock and the future HTTP implementation, chosen by `VITE_API_MODE=mock|http`.

```ts
// /src/api/client.ts
export interface ListParams { page?: number; per_page?: number; sort?: string; q?: string; filters?: Record<string, unknown>; zoho_org_id?: ID | "all"; }
export interface Page<T> { items: T[]; page: number; per_page: number; total: number; has_more: boolean; }
export class ApiError extends Error { constructor(public status: number, public code: string, message: string, public details?: unknown) { super(message); } }
```

Mock behavior: random latency 200 to 700ms; `?fail=1` in URL makes the next call fail; enforce permissions per role and throw `ApiError(403)`; bump `version` on every update and throw 409 on mismatch.

| Module file | Functions (future REST endpoint) |
|---|---|
| `auth.ts` | `login(email)` (POST /auth/login), `loginWithMicrosoft()`, `me()` (GET /me), `logout()` |
| `expenses.ts` | `list(params)` GET /expenses · `get(id)` · `create(input)` POST · `update(id, input, version)` PUT · `remove(id)` DELETE · `bulkUpdate(ids, patch)` · `split(id, parts)` POST /expenses/:id/split · `merge(keepId, dropId)` · `checkDuplicates(id)` GET /expenses/:id/duplicates · `skipDuplicate(id)` · `uploadDocument(id, file)` · `setPrimaryDocument(id, docId)` · `addComment(id, body)` · `history(id)` · `addToReport(id, reportId)` · `import(file)` · `export(params)` |
| `reports.ts` | `list` · `get` · `create` · `update` · `remove` · `addExpenses(id, ids)` · `removeExpenses(id, ids)` · `applyAdvance(id, advanceId, amount)` · `removeAdvance` · `validate(id)` · `submit(id)` · `recall(id)` · `approve(id, comment)` · `reject(id, reason, mode: "reject"|"return")` · `forward(id, approverId, note)` · `rejectExpense(id, expenseId, reason)` · `reimburse(id, payment)` · `cancelReimbursement(id)` · `archive/unarchive(id)` · `approvalHistory(id)` · `exportPdf(id)` · `buildWithAI(expenseIds?)` |
| `trips.ts` | `list/get/create/update/remove/submit/approve/reject/cancel/close` |
| `advances.ts` | `list/get/create/update/remove/submit/recall/approve(amount)/reject/void` · `recordDisbursement` · `recordRepayment` · `recordAdjustment` · `acknowledge(id)` |
| `purchaseRequests.ts` | `list/get/create/update/submit/recall/approve/reject/return/markOrdered/markReceived/close/cancel` |
| `approvals.ts` | `inbox(params)` · `history(params)` · `bulkApprove(items)` |
| `reimbursements.ts` | `toPay()` · `toCollect()` · `list` · `get` · `createBatch` · `addPayment` · `cancel` |
| `funds.ts` | `list/get/ledger/recordExpense/requestReplenishment/approveReplenishment/adjust/suspend/close` |
| `cards.ts` | `cards()` · `transactions(params)` · `match(txId, expenseId)` · `createExpenseFromTx` · `markPersonal` |
| `analytics.ts` | `overview(params)` · `spendBy(dimension, params)` · `approvalsStats` · `policyStats` · `accountingView(name)` · `customReport(def)` · `insights()` |
| `settings.ts` | CRUD for branches, departments, cost centers, payment accounts, users, roles, delegations, categories, taxes, currencies/rates, projects, customers, merchants, tags, custom fields, mileage/per diem rates, policies, workflows, procurement recipients, automation rules |
| `zoho.ts` | `orgs()` · `org(id)` · `upsertOrg` · `connect(id)` · `pause/resume(id)` · `syncNow(id)` · `queue(params)` · `failures(params)` · `retry(jobId|ids)` · `conflicts()` · `resolveConflict(id, choices)` · `webhooks(params)` · `mappings(entityType)` · `updateMapping` · `autoMatch(entityType, orgId)` · `pullReference(orgId, entityType)` · `usage(orgId)` |
| `ai.ts` | `extractReceipt(file)` · `suggestCategory(input)` · `itemize(docId)` · `policyCheck(draft)` · `reviewForApproval(entityType, id)` · `buildReports(expenseIds)` · `parseQuery(text)` · `chat(messages, context)` (async iterator for streaming) · `insights(scope)` · `explainConflict(id)` · `matchCardTx(txId)` |
| `notifications.ts` | `list` · `markRead` · `markAllRead` · `preferences` · `updatePreferences` |
| `audit.ts` | `list(params)` · `get(id)` |

---

## 14. Project structure

```
/docs/PRD.md                      ← this file
/public/mock-receipts/*.png|svg
/src
  main.tsx, App.tsx, routes.tsx
  /styles  globals.css (tokens), motion.css
  /lib     money.ts, dates.ts, cn.ts, permissions.ts, ease.ts, keyboard.ts
  /types   index.ts (Section 11)
  /api     client.ts + one file per module (Section 13)
  /api/mock  db.ts (localStorage store), seed.ts, handlers/*.ts, syncSimulator.ts, aiMock.ts, latency.ts
  /hooks   useExpenses.ts, useReports.ts, … (TanStack Query), useRole.ts, useZohoScope.ts, useHotkeys.ts
  /store   ui.ts (density, theme, cursor, sidebar), session.ts (user, role, org scope)
  /components
    /ui         (restyled shadcn primitives)
    /layout     AppShell, Sidebar, Topbar, MobileTabBar, PageHeader, FullscreenMenu
    /data       DataTable, FilterBar, BulkBar, SavedViews, EmptyState, ErrorState
    /status     StatusPill, SyncChip, PolicyPill, AITag, ConfidenceRing
    /money      MoneyInput, Amount, FxHint
    /receipt    ReceiptDropzone, ReceiptViewer, ScanLine, BoundingBoxes
    /approval   ApprovalStepper, ApprovalTimeline, AIReviewCard, DecisionBar
    /motion     RevealText, CountUp, Marquee, StudioCursor
    /assistant  AssistantPanel, MessageList, ToolCards
    /charts     MonoLine, MonoBars, MonoStacked (Recharts wrappers with hatch patterns)
  /features
    /home /expenses /reports /trips /advances /purchase-requests /approvals
    /reimbursements /funds /cards /analytics /assistant /notifications
    /settings /sync /audit /profile /auth
  /i18n    en.ts
```

---

## 15. Non-functional requirements
- TypeScript strict, ESLint + Prettier. No `any` in `/src/types` or `/src/api`.
- Lighthouse (desktop) ≥ 90 performance and ≥ 95 accessibility on Home and Expenses.
- First load < 2.5s on a normal connection; route chunks < 250KB gzipped.
- Works in latest Chrome, Edge, Safari, Firefox; iOS Safari and Android Chrome (for the wrapped app).
- PWA manifest + icons (black `r.` mark) so it can be installed and later wrapped like RareChain.
- No secrets in the frontend. Zoho credentials will live only on the backend.

---

## 16. Acceptance criteria (Phase 1 done when…)
1. All routes in Section 6 render for the right roles; nav hides modules a role can't use.
2. An Employee can: scan a receipt → see AI fields with confidence → fix one → save → see QUEUED → SYNCED chip; build a report with AI from unreported expenses; apply an advance; submit; recall.
3. An Approver can: open the inbox, read the AI pre-check, approve one report at L1 and see it move to L2, reject one with a reason, bulk-approve low-risk items, use J/K/A/R shortcuts.
4. An Admin can: reimburse an approved report (full and partial), record an advance disbursement and see the employee asked to acknowledge, post a revolving fund adjustment and see the balance change, resolve a sync conflict field by field, retry a failed sync, fix a missing category mapping, configure a 4-level PR workflow.
5. A Purchase Request goes through 4 levels and triggers a procurement notification.
6. Settlement math on reports is correct in every case: reimburse, return, zero; multi-currency converts to report currency.
7. Every list has loading, empty, filtered-empty, and error states; every form has validation messages.
8. Works at 375px for: scan, new expense, approvals, report detail.
9. Studio cursor is off by default in the app and on at login; reduced motion disables reveals and marquee.
10. No direct `fetch` in components; switching `VITE_API_MODE` is the only change needed for Phase 2.

---

## 17. Build prompts for Replit (paste one at a time)

**Prompt 1: Foundation**
```
Follow /docs/PRD.md. Set up the stack from Section 0. Implement the design tokens (4.1–4.4) in Tailwind and globals.css, Inter + JetBrains Mono, the motion utilities (RevealText, CountUp, Marquee, StudioCursor), and restyle shadcn primitives per 4.6. Build the AppShell (4.9) with dark sidebar, topbar (search, Zoho org switcher placeholder, + New menu, bell, AI button, avatar), mobile bottom tab bar, and routes from Section 6 as placeholder pages with editorial page headers ("Expenses." ( _0 )). Add the Login page (7.1) exactly as described, with studio cursor on.
```

**Prompt 2: Types, mock DB, API layer**
```
Follow /docs/PRD.md Sections 11, 12, 13. Create /src/types, the localStorage mock DB with seeded data (exact counts in Section 12), the /src/api modules with mock implementations, latency, permission checks, version conflicts, and TanStack Query hooks. Add session store with demo logins and a dev role switcher. Add the dev SIM panel (9.5) and syncSimulator.
```

**Prompt 3: Core components**
```
Follow /docs/PRD.md 4.6–4.8 and 9.3. Build DataTable (sorting, column chooser, saved views, density, bulk bar, keyboard nav, mobile card mode, virtualization), FilterBar with chips and "Ask AI" toggle, StatusPill, SyncChip, PolicyPill, AITag, ConfidenceRing, MoneyInput with FX hint, Drawer, EmptyState/ErrorState, Skeletons, Command palette (⌘K).
```

**Prompt 4: Expenses + receipt AI**
```
Follow /docs/PRD.md 7.3–7.6 and Section 8 (A1–A5, A9). Build the Expenses list, New/Edit expense drawer with all modes (standard, itemized, mileage, per diem), receipt pane with scan animation and bounding boxes, live policy panel, duplicate compare, split, expense detail tabs, and the bulk Scan flow.
```

**Prompt 5: Reports, advances, trips, PRs**
```
Follow /docs/PRD.md 7.7–7.11. Build Reports list and detail with settlement card, add/remove expenses, apply advances, validation modal, submit/recall, AI "Build with AI" (A6). Build Advances with amounts ladder, ledger, acknowledgement. Build Trips with itinerary builder. Build Purchase Requests with 4-level stepper and procurement block, tagged LOCAL ONLY.
```

**Prompt 6: Approvals + Home**
```
Follow /docs/PRD.md 7.2 and 7.12 and Section 8 A7. Build the two-pane Approvals inbox with AI pre-check, decision bar, shortcuts, bulk approve rules, undo, delegation banner. Build the role-based Home dashboards with KPI cards (asymmetric radii), quick capture, approvals preview, sync health strip, live activity marquee.
```

**Prompt 7: Finance modules**
```
Follow /docs/PRD.md 7.13–7.15. Build Reimbursements (to pay, to collect, history, batch create, partial payments), Revolving Funds (cards grid, ledger, running balance, replenishment, adjustments), Cards (card strip, transactions, AI match).
```

**Prompt 8: Sync Center**
```
Follow /docs/PRD.md Section 9. Build the global Zoho org switcher with scoping, and the Sync Center with all 7 tabs: Overview org cards with API meters, Queue, Failures with Zoho error codes and fixes, Conflicts with field-by-field resolver and AI explainer, Webhooks log with signature status and setup helper, Mappings matrix with auto-match, Connections with OAuth mock and scopes.
```

**Prompt 9: Analytics + Assistant**
```
Follow /docs/PRD.md 7.16, 7.17 and Section 8 (A8, A10, A11). Build Analytics tabs with monochrome Recharts (hatch patterns), drill-downs, accounting views, custom report builder, AI insights strip. Build the Ask RARE assistant panel (⌘J) and /assistant page with streaming mock responses, tool-result cards and "Insert into form".
```

**Prompt 10: Admin, audit, profile, polish**
```
Follow /docs/PRD.md 7.18–7.21, Section 10, Section 15 and Section 16. Build all Admin settings pages including the policy builder and the approval workflow builder, the Audit log with diff view, Notifications, Profile with appearance settings. Then go through every acceptance criterion in Section 16, fix gaps, check 375px layouts, reduced motion, keyboard access, and TypeScript strictness.
```

---

## 18. Hand-off notes for Phase 2 (Claude Code backend)
- Database: start from our existing `Zoho_Expense_Complete_Database.sql` (44 tables, 6 views). Add tables the UI needs that the SQL does not have yet: `zoho_orgs`, `entity_mappings`, `sync_jobs`, `sync_conflicts`, `webhook_events`, `trips` itineraries detail, `comments`, `reporting_tags` + options, `custom_fields`, `mileage_rates`, `per_diem_rates`, `delegations`, `ai_extractions`.
- Write path: write to Postgres in a transaction, add an outbox row, worker pushes to Zoho with per-org token bucket (100/min, daily cap), exponential backoff on 429 (codes 44/45/1070), idempotency keys.
- Read path from Zoho: webhook endpoint per org, verify `X-Zoho-Webhook-Signature` (HMAC-SHA256 with the per-webhook secret), ignore echoes of our own writes, detect conflicts by comparing field timestamps.
- Local-only modules (PR, revolving funds, payment accounts, cards, policies, budgets) never sync to Zoho unless mapped to custom fields later.
- Auth: Microsoft Entra ID SSO (same as RareChain), role claims from our DB.
- AI: backend calls Claude for OCR (vision), categorization, policy Q&A, approval pre-checks and the assistant; the frontend contract is `/src/api/ai.ts`.

---

## 19. Open questions for Rishi (not blocking Phase 1)
1. Base currency and countries: is AED right, and which currencies do teams spend in most?
2. The ~10 Zoho orgs: real names, which data center each is in, and which branch/department maps to which org.
3. Should an expense ever go to more than one Zoho org (for example, a shared cost)? The PRD assumes exactly one.
4. Who wins by default in a conflict: RARE or Zoho? The PRD defaults to "ask".
5. Is Associate the final approver for Purchase Requests, or the procurement processor? (Open in the IT proposal too.)
6. Do you want a separate native mobile app later, or the same web app wrapped like RareChain?
