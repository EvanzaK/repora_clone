# DESIGN.md: Cashly.

> **Design Read:** Reading this as: personal finance web app (PWA, mobile-first) for Indonesian general users, in a calm blue ledger visual language, dial **ENERGY 2 / RHYTHM 2 / MOTION 1**.

## Three Dials
- **ENERGY 2 (Balanced):** confident navy focal card on a calm pale-ice paper canvas. Clear enough to inspect daily finances in 5 seconds, restrained enough to feel trustworthy with real money.
- **RHYTHM 2 (Consistent with intentional breaks):** mixes full-width dark-navy hero ledger cards, borderless quick-action tiles sitting directly on the page canvas, hairline-divided transaction rows, and structured white planning panels instead of stacking identical floating cards.
- **MOTION 1 (Hover and press states only):** crisp 150ms state transitions on interactive controls, zero endless pulse/bounce loops, honors `prefers-reduced-motion: reduce`.

## Identity Motif
- **Navy Ledger Anchor + Cobalt Accent:** every primary financial screen (Dashboard, Net Worth) opens with a single deep-navy (`#0F2747` to `#1B437A`) summary card paired with geometric tabular figures (`Space Grotesk`), resting on a calm light-ice canvas (`#F4F7FB`).
- **One Deliberate Accent (`#1D5CC4`):** reserved strictly for the primary action trigger (the floating `+` dock button, active navigation state, primary form submit, and budget progress bar).

## Core Palette (WCAG AA Verified >= 4.5:1)
- **Core 1 (Deep Navy Ink & Hero):** `#0F2747` (14.98:1 on white, 13.94:1 on canvas)
- **Core 2 (Calm Ice Canvas & Surface):** `#F4F7FB` canvas, `#FFFFFF` paper cards, `#DCE6F2` 1px structural borders, `#DCE9FA` soft tile fill
- **Core 3 (Slate Secondary Text):** `#4A5B73` (6.44:1 on canvas, 6.92:1 on white)
- **Accent (Cobalt Blue):** `#1D5CC4` (6.21:1 white text on cobalt; 6.21:1 cobalt text on white)
- **Semantic Finance States:** Income `#157A52` (5.33:1), Expense `#C82832` (5.52:1), Warning `#8A5300` on `#FEF3C7` (>5.2:1)

## Typography (R-06 & R-31)
- **Plus Jakarta Sans (400, 500, 600, 700):** chosen for clean Indonesian legibility and warm, approachable humanist proportions in daily budgeting copy.
- **Space Grotesk (500, 600, 700, `tabular-nums`):** chosen specifically for monetary amounts and percentages so financial figures stand out cleanly and align vertically in transaction lists without looking like developer monospace.
- Self-hosted WOFF2 via `@fontsource` for offline PWA reliability.

## Radius, Elevation & Glass Budgets (R-10, R-11, R-12, R-13)
- **Radius scale (3 steps, never uniform pills everywhere):**
  - Major containers / cards: `16px` (`rounded-2xl`)
  - Interactive controls (buttons, inputs, selects, menu tiles): `12px` (`rounded-xl`)
  - Inline status tags / category chips: `6px` (`rounded-md`)
  - Circular FAB `+` only: `rounded-full`
- **Elevation (R-12):** default cards sit flat with crisp `1px solid #DCE6F2` borders (no floating page). Shadows are restricted strictly to 2 elevated layers: the floating bottom navigation dock (`shadow-nav`) and modal dialogs (`shadow-modal`).
- **Glassmorphism (R-10):** dose cap = 1 element (bottom navigation dock only). Header and modals are solid opaque surfaces.
- **Glow (R-13):** zero glow shadows anywhere.

## Iconography & Copywriting (R-02, R-04, R-15, R-16)
- **Zero em dashes** in UI copy.
- **Zero decorative emojis** in UI chrome, headings, badges, and buttons (user-editable category/wallet icons remain data-driven).
- **Zero generic AI icons** (`Sparkles`, `Zap`, `Rocket`, `Bot`) as feature decoration; use functional finance and messaging glyphs (`MessageSquareText`, `Wallet`, `SlidersHorizontal`, `ReceiptText`, `ShieldCheck`).
- **Specific Indonesian CTAs:** "Simpan Transaksi", "Catat Lewat Chat", "Konfirmasi & Simpan" instead of generic marketing copy.
