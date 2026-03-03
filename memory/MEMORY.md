# Trading Journal - Project Memory

## Project Setup
- Framework: Next.js (App Router) with TypeScript + Tailwind CSS
- Package manager: npm
- Source directory: `src/app/`
- Start dev server: `npm run dev` (runs on http://localhost:3000)

## Current State
- Phase 9 complete: Settings modal, PnL tracking, edit mode, account balance on analytics
- Dark theme (gray-950 background, indigo accents, session-specific colors)

## Architecture
- Global state: `src/context/TradeContext.tsx` — trades + settings (both in localStorage)
- Layout: `src/app/layout.tsx` — wraps body with `<TradeProvider><NavBar /><div className="pt-14">`
- NavBar: `src/components/NavBar.tsx` — fixed top bar, active links, gear icon → Settings modal
- Pages: `/` (Journal), `/analytics`, `/calendar`
- localStorage keys: `"forex-journal-trades"` and `"forex-journal-settings"`

## Trade Shape
```
Trade { id, pair, direction, lotSize, slPips, tpPips, rr, confidence,
        strategies[], session, outcome (WIN|LOSS|BREAKEVEN|null),
        pnl (number|null), notes, imageUrl,
        tradeDate (ISO datetime-local), date (formatted) }
```

## Settings Shape
```
Settings { startingBalance: number, commissionPerLot: number }
DEFAULT_SETTINGS = { startingBalance: 10000, commissionPerLot: 7 }
```

## TradeContext Exports
- Constants: SESSIONS, SESSION_COLORS, LS_KEY, LS_KEY_SETTINGS, DEFAULT_SETTINGS
- Types: Direction, Outcome, Session, Trade, Settings, TradeContextValue
- Helpers: confidenceColor, computeRR, nowDateTimeLocal, formatTradeDate, formatMoney, estimatePnL
- Context: TradeProvider, useTrades()
- Context provides: trades, hydrated, settings, addTrade, editTrade, toggleOutcome, updateSettings
- Hydration: start [], useEffect loads both trades + settings, `hydrated` flag guards saves

## Key Patterns
- `estimatePnL(outcome, slPips, tpPips, lotSize, commissionPerLot)` → outcome-aware:
    WIN: tp×lot×10 − comm·lot | LOSS: −(sl×lot×10) − comm·lot | BE: −comm·lot | null: null
- `formatMoney(n, showSign?)` → "$1,234.50" or "+$50.00" (comma formatter, no locale)
- PnL auto-calc: TWO useEffects — outcome change ALWAYS recalcs + resets pnlTouched ref;
  sl/tp/lot/commission change only recalcs if pnlTouched is false (user hasn't manually overridden)
- Outcome selector is ALWAYS in the form (drives PnL calc for both new trades and edits)
- Edit mode: `editingId` state + `handleEdit(trade)` populates form, shows "Save Changes" button
- `OutcomeButtons` shared component used in both the form and card toggles
- Editing trade card has indigo border highlight + active pencil icon
- Old trades without `pnl` field: `trade.pnl != null` guards gracefully

## Settings Modal (NavBar)
- Gear icon button in NavBar → opens modal
- Two inputs: Starting Balance ($) and Commission per Standard Lot ($)
- Enter key = save, Escape = close, backdrop click = close
- draft state copies current settings on open; validated on save

## Home Page Stats Strip
- 4 compact pill-shaped stat chips at top: Balance, Net PnL, Win Rate (if any), Trade Count
- Computed in-component from context trades + settings
- Shows "—" for PnL until trades with pnl exist; balance always shows (starts at startingBalance)

## Analytics Page (/analytics)
- Account section: Current Balance + Net PnL stat cards (use formatMoney)
- Performance section: Total Trades, Avg Confidence, Win Rate
- Charts: Outcome stacked bar, Session breakdown with PnL, Confidence histogram
- Pair leaderboard with PnL column

## Calendar Page (/calendar)
- Monthly grid (Mon–Sun), prev/next + Today button
- Trade dots: emerald=WIN, red=LOSS, amber=BREAKEVEN, gray=Open
- Old trades without `tradeDate` skipped via `trade.tradeDate?.substring(0,10)`
