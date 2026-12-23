# Expenses Module — Change Record

**Updated:** 22 December 2026  
**Route:** `/expenses`

## Summary

The Expenses page was extended to match the supplied reference screens while reusing the existing application shell, mock data, and expense actions. The main implementation is kept in the existing page file; the new UI pieces are inline React components rather than separate component files.

## Initial audit

Already present at the start:

- Application shell, sidebar navigation, and `/expenses` route
- Expense data and mock API operations
- A general expense list, search/filter behavior, detail view, and create flow
- Shared page-heading animation and general UI controls

Missing or incomplete against the requested screens, and subsequently added or expanded:

- Expense tabs, empty states, receipt drop zone, list/receipt/calendar views
- Reference-style list controls, filters, row actions, and overflow menus
- Full-screen expense, per-diem, bulk-add, and card workflows
- Advanced search dialog and responsive date-range picker
- Help/get-started content and related interactions
- The requested global header controls

## Components added or expanded

These components are declared inline in `src/features/expenses/ExpensesPage.tsx`:

- **Page and list:** `ExpensesPage`, `ExpenseTable`, `ReceiptView`, `CalendarView`, `DropZone`, `EmptyIllustration`
- **Forms and inputs:** `ExpenseModal`, `ExpenseFields`, `BulkRowView`, `Field`, `Required`, `SelectControl`, `SearchSelect`
- **Advanced search:** `AdvancedSearchModal`, `SearchSelectField`, `SearchDateRangeField`
- **Help and secondary flows:** `GetStartedOverlay`, `HeroCarousel`, `AutomateTabs`, `HowItWorksFlow`, `SeeWhatsMore`, `RightRail`, `SendDownloadModal`
- **Detail and confirmation flows:** `ExpenseDetailModal`, `ReportPickerModal`, `SubmitConfirmModal`

`RevealText` is reused for the Expenses heading; it was not added as a new component. The app-wide header is part of the existing `AppShell`, not a new `TopBar` component.

## What changed

### Expenses page

- Added the expense tabs, caret-only All Expenses menu, tab empty states, and unreported receipt drop zone.
- Added the expense table with selection, receipt/PDF display, details, merchant, amount, report, status, duplicate/policy actions, and a header search button.
- Added list, receipt, and calendar views; filter, view, sort, refresh, import, and export controls.
- Added an advanced-search dialog with Expenses, Trips, Reports, Advances, and Purchase Requests scopes.
- Matched each search field to its reference input type: searchable selectors, text/number inputs, checkboxes, and date ranges.
- Added responsive, screen-bounded two-month date selection with presets.
- Added **More fields** sections:
  - Expenses: Accounting Tags, Company Tags, Segment, Supplier classification
  - Reports: Check number, APV number
  - Advances: RCA No.
  - Purchase Requests: Mode of payment
- Added the bold, upward-revealing Expenses heading, using the existing `RevealText` animation.

### Expense workflows and help

- Added Add Expense, Add Per Diem, Bulk Add Expenses, and From Cards modal tabs.
- Added required-field handling, amount/date inputs, bulk rows, receipt attachment, and unsaved-change confirmation.
- Added get-started/help content, report assignment and submit confirmation dialogs, and the collapsible right rail.
- Updated Bulk Add Expenses sizing and layout to better match the supplied reference, including its report selector, expense rows, and fixed footer controls.
- Updated Add Per Diem's Total Expenses section to keep its table and empty state visible before dates are complete; the section is subdued until the required travel details are entered. Purchase Request remains in Add Expense and is omitted from Per Diem.
- Refined the Get Started with Expenses overlay to match the supplied reference layout. The main content is now 808px wide on desktop, with larger text, receipt preview, action buttons, automation panel, and How It Works flow; the See What's More section is wider and more readable.
- Kept the Get Started zoom limited to the overlay. Browser checks confirmed its content fits on a narrow viewport without horizontal overflow.

### App shell

- Added or extended the existing header controls for global search, organization selection/My View, quick create, notifications, Ask AI, settings, and profile.
- Preserved the existing route structure, sidebar, and header height.

## Files involved

### Active implementation

- `src/features/expenses/ExpensesPage.tsx` — expense page, tables, dialogs, search scopes, filters, and help components.
- `src/components/layout/AppShell.tsx` — app-wide header controls.
- `EXPENSES_MODULE_CHANGES.md` — this document.

### Initial implementation pass

Session history also records work in:

- `src/App.tsx`
- `src/lib/money.ts`
- `src/types/index.ts`
- `src/features/expenses/ExpenseWorkspace.tsx`

`ExpenseWorkspace.tsx` is **not present in the final tree**; the current route uses `ExpensesPage.tsx`. This workspace has no Git metadata, so a final baseline diff for the other three initial-pass files could not be confirmed.

## Current limitations

- Cloud receipt selection, external help/store links, and card-provider connection are mock interactions.
- The search dialog offers non-expense scopes, but this page displays expenses; searches in those scopes can only filter expense records where related data is available, not render separate trip/report/advance/request result lists.
- Some illustrations use existing icons and CSS rather than the exact original artwork.

## Validation performed

- `npm run lint` — passed.
- `npm run build` — passed. Vite reported existing configuration and large-bundle warnings.
- Browser checks covered dropdown transitions, advanced-search scopes and filters, date-picker layout at desktop and mobile widths, More fields contents, and Expenses title navigation animation.
- Latest Get Started overlay verification: desktop layout compared with the supplied reference; 480px viewport checked for horizontal overflow; `npm run lint` and `npm run build` passed.