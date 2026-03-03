"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";

// ── Shared Constants ───────────────────────────────────────────────────────────

export const SESSIONS = ["London", "New York", "Tokyo", "Sydney"] as const;
export type Session = (typeof SESSIONS)[number];

export const SESSION_COLORS: Record<Session, string> = {
  London:     "bg-blue-500/20 text-blue-400 border-blue-500/30",
  "New York": "bg-orange-500/20 text-orange-400 border-orange-500/30",
  Tokyo:      "bg-pink-500/20 text-pink-400 border-pink-500/30",
  Sydney:     "bg-teal-500/20 text-teal-400 border-teal-500/30",
};

export const LS_KEY          = "forex-journal-trades";
export const LS_KEY_SETTINGS = "forex-journal-settings";

// ── Shared Types ───────────────────────────────────────────────────────────────

export type Direction = "BUY" | "SELL";
export type Outcome   = "WIN" | "LOSS" | "BREAKEVEN";

export interface Trade {
  id: number;
  pair: string;
  direction: Direction;
  lotSize: number;
  slPips: number;
  tpPips: number;
  rr: string;
  confidence: number;
  strategies: string[];
  session: Session;
  outcome: Outcome | null;
  /** Actual or estimated PnL in USD. null = not recorded. */
  pnl: number | null;
  notes: string;
  imageUrl: string | null;
  /** ISO datetime-local string e.g. "2026-03-03T14:30" */
  tradeDate: string;
  /** Formatted display string e.g. "Mar 3, 2026 — 14:30" */
  date: string;
}

export interface Settings {
  startingBalance: number;
  commissionPerLot: number;
}

export const DEFAULT_SETTINGS: Settings = {
  startingBalance: 10000,
  commissionPerLot: 7,
};

// ── Shared Helpers ─────────────────────────────────────────────────────────────

export function confidenceColor(val: number) {
  if (val <= 3) return "text-red-400";
  if (val <= 6) return "text-yellow-400";
  return "text-emerald-400";
}

export function computeRR(slPips: string, tpPips: string): string | null {
  const sl = parseFloat(slPips);
  const tp = parseFloat(tpPips);
  if (!sl || sl <= 0 || !tp || tp <= 0) return null;
  return `1:${parseFloat((tp / sl).toFixed(2))}`;
}

/** Returns current time in datetime-local format: "YYYY-MM-DDTHH:mm" */
export function nowDateTimeLocal(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Parses datetime-local string and formats as "Mar 3, 2026 — 14:30" */
export function formatTradeDate(dtLocal: string): string {
  if (!dtLocal) return "—";
  const [datePart, timePart] = dtLocal.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const time = timePart ?? "00:00";
  return `${months[month - 1]} ${day}, ${year} — ${time}`;
}

/**
 * Formats a dollar amount with commas and two decimal places.
 * showSign=true prepends "+" for positive values.
 * Examples: formatMoney(1234.5) → "$1,234.50", formatMoney(-50, true) → "-$50.00"
 */
export function formatMoney(n: number, showSign = false): string {
  const neg = n < 0;
  const abs = Math.abs(n);
  const [int, dec] = abs.toFixed(2).split(".");
  const withCommas = int.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const sign = showSign && !neg ? "+" : neg ? "-" : "";
  return `${sign}$${withCommas}.${dec}`;
}

/**
 * Estimates PnL based on outcome using the simplified $10/pip/lot formula.
 *   WIN:       (tpPips × lotSize × 10) − (commission × lotSize)
 *   LOSS:    −(slPips × lotSize × 10) − (commission × lotSize)  ← negative
 *   BREAKEVEN: 0 − (commission × lotSize)                        ← just the cost
 * Returns null when outcome is null or required pips are missing.
 */
export function estimatePnL(
  outcome: Outcome | null,
  slPips: string,
  tpPips: string,
  lotSize: string,
  commissionPerLot: number,
): number | null {
  const lot = parseFloat(lotSize);
  if (!lot || lot <= 0) return null;
  const comm = commissionPerLot * lot;

  if (outcome === "WIN") {
    const tp = parseFloat(tpPips);
    if (!tp || tp <= 0) return null;
    return parseFloat((tp * lot * 10 - comm).toFixed(2));
  }
  if (outcome === "LOSS") {
    const sl = parseFloat(slPips);
    if (!sl || sl <= 0) return null;
    return parseFloat((-(sl * lot * 10) - comm).toFixed(2));
  }
  if (outcome === "BREAKEVEN") {
    return parseFloat((-comm).toFixed(2));
  }
  return null; // no outcome selected yet
}

function loadTrades(): Trade[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    return raw ? (JSON.parse(raw) as Trade[]) : [];
  } catch {
    return [];
  }
}

function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(LS_KEY_SETTINGS);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

// ── Context ────────────────────────────────────────────────────────────────────

interface TradeContextValue {
  trades: Trade[];
  hydrated: boolean;
  settings: Settings;
  addTrade: (trade: Trade) => void;
  editTrade: (trade: Trade) => void;
  toggleOutcome: (id: number, picked: Outcome) => void;
  updateSettings: (s: Settings) => void;
}

const TradeContext = createContext<TradeContextValue | null>(null);

export function TradeProvider({ children }: { children: ReactNode }) {
  const [trades,   setTrades]   = useState<Trade[]>([]);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);

  // Load from localStorage only after mount
  useEffect(() => {
    setTrades(loadTrades());
    setSettings(loadSettings());
    setHydrated(true);
  }, []);

  // Persist trades on every change — but only after the initial load
  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(LS_KEY, JSON.stringify(trades));
  }, [trades, hydrated]);

  // Persist settings
  useEffect(() => {
    if (!hydrated) return;
    localStorage.setItem(LS_KEY_SETTINGS, JSON.stringify(settings));
  }, [settings, hydrated]);

  const addTrade = useCallback((trade: Trade) => {
    setTrades((prev) => [trade, ...prev]);
  }, []);

  const editTrade = useCallback((updated: Trade) => {
    setTrades((prev) => prev.map((t) => t.id === updated.id ? updated : t));
  }, []);

  const toggleOutcome = useCallback((id: number, picked: Outcome) => {
    setTrades((prev) =>
      prev.map((t) => t.id === id ? { ...t, outcome: t.outcome === picked ? null : picked } : t)
    );
  }, []);

  const updateSettings = useCallback((s: Settings) => setSettings(s), []);

  return (
    <TradeContext.Provider value={{ trades, hydrated, settings, addTrade, editTrade, toggleOutcome, updateSettings }}>
      {children}
    </TradeContext.Provider>
  );
}

export function useTrades(): TradeContextValue {
  const ctx = useContext(TradeContext);
  if (!ctx) throw new Error("useTrades must be used inside <TradeProvider>");
  return ctx;
}
