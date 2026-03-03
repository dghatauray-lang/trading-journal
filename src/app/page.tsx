"use client";

import { useEffect, useRef, useState } from "react";
import {
  useTrades,
  SESSIONS,
  SESSION_COLORS,
  confidenceColor,
  computeRR,
  estimatePnL,
  formatTradeDate,
  formatMoney,
  nowDateTimeLocal,
  type Direction,
  type Outcome,
  type Session,
  type Trade,
} from "@/context/TradeContext";

// ── Constants ──────────────────────────────────────────────────────────────────

const FOREX_PAIRS = [
  "EUR/USD", "GBP/USD", "USD/JPY", "USD/CHF", "AUD/USD", "USD/CAD", "NZD/USD",
  "EUR/GBP", "EUR/JPY", "EUR/CHF", "EUR/AUD", "EUR/CAD",
  "GBP/JPY", "GBP/CHF", "GBP/AUD", "GBP/CAD",
  "AUD/JPY", "CAD/JPY", "CHF/JPY", "NZD/JPY",
];

// ── Types ──────────────────────────────────────────────────────────────────────

interface FormState {
  pair: string;
  direction: Direction;
  lotSize: string;
  slPips: string;
  tpPips: string;
  confidence: number;
  strategies: string[];
  session: Session;
  notes: string;
  imageUrl: string;
  tradeDate: string;
  outcome: Outcome | null;
  pnl: string;
}

type FormErrors = Partial<Record<"pair" | "lotSize" | "slPips" | "tpPips", string>>;

const emptyForm: FormState = {
  pair: "",
  direction: "BUY",
  lotSize: "",
  slPips: "",
  tpPips: "",
  confidence: 5,
  strategies: [],
  session: "London",
  notes: "",
  imageUrl: "",
  tradeDate: "",
  outcome: null,
  pnl: "",
};

// ── Helpers ────────────────────────────────────────────────────────────────────

const fieldCls = (err?: string) =>
  `bg-gray-800 rounded-lg px-4 py-2.5 text-white placeholder-gray-600 border focus:outline-none focus:ring-2 focus:ring-indigo-500 transition w-full ${
    err ? "border-red-500" : "border-gray-700"
  }`;

// ── Tag Input ──────────────────────────────────────────────────────────────────

function TagInput({ tags, onChange }: { tags: string[]; onChange: (t: string[]) => void }) {
  const [inputValue, setInputValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  function commit(raw: string) {
    const trimmed = raw.replace(/,/g, "").trim();
    if (!trimmed || tags.includes(trimmed)) { setInputValue(""); return; }
    onChange([...tags, trimmed]);
    setInputValue("");
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") { e.preventDefault(); commit(inputValue); }
    else if (e.key === "Backspace" && inputValue === "" && tags.length > 0) onChange(tags.slice(0, -1));
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const val = e.target.value;
    if (val.includes(",")) commit(val); else setInputValue(val);
  }

  return (
    <div
      className="min-h-[42px] flex flex-wrap items-center gap-1.5 bg-gray-800 rounded-lg px-3 py-2 border border-gray-700 focus-within:ring-2 focus-within:ring-indigo-500 transition cursor-text"
      onClick={() => inputRef.current?.focus()}
    >
      {tags.map((tag) => (
        <span key={tag} className="flex items-center gap-1 pl-2.5 pr-1.5 py-0.5 bg-indigo-600/25 border border-indigo-500/40 text-indigo-300 text-xs font-medium rounded-full select-none">
          {tag}
          <button type="button" onClick={(e) => { e.stopPropagation(); onChange(tags.filter((t) => t !== tag)); }}
            className="flex items-center justify-center w-3.5 h-3.5 rounded-full text-indigo-400 hover:text-white hover:bg-indigo-500/50 transition">×</button>
        </span>
      ))}
      <input ref={inputRef} type="text" value={inputValue} onChange={handleChange} onKeyDown={handleKeyDown}
        placeholder={tags.length === 0 ? "Type a strategy, press Enter or ," : ""}
        className="flex-1 min-w-[160px] bg-transparent text-white placeholder-gray-600 text-sm focus:outline-none py-0.5" />
    </div>
  );
}

// ── Pair Autocomplete ──────────────────────────────────────────────────────────

function PairAutocomplete({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: string }) {
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = query.trim()
    ? FOREX_PAIRS.filter((p) => p.replace("/","").toLowerCase().includes(query.replace("/","").toLowerCase()))
    : FOREX_PAIRS;

  useEffect(() => { setQuery(value); }, [value]);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  function select(pair: string) { onChange(pair); setQuery(pair); setOpen(false); inputRef.current?.blur(); }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open) { if (e.key === "ArrowDown" || e.key === "Enter") setOpen(true); return; }
    if      (e.key === "ArrowDown") { e.preventDefault(); setHighlighted((h) => Math.min(h+1, filtered.length-1)); }
    else if (e.key === "ArrowUp")   { e.preventDefault(); setHighlighted((h) => Math.max(h-1, 0)); }
    else if (e.key === "Enter")     { e.preventDefault(); if (filtered[highlighted]) select(filtered[highlighted]); }
    else if (e.key === "Escape")    setOpen(false);
  }

  return (
    <div ref={containerRef} className="relative flex flex-col gap-1">
      <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Currency Pair</label>
      <div className="relative">
        <input ref={inputRef} type="text" value={query} placeholder="e.g. EUR/USD" autoComplete="off"
          onChange={(e) => { setQuery(e.target.value); onChange(e.target.value); setOpen(true); setHighlighted(0); }}
          onFocus={() => { setOpen(true); setHighlighted(0); }}
          onKeyDown={handleKeyDown} className={fieldCls(error)} />
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-gray-500">
          <svg className={`w-4 h-4 transition-transform ${open ? "rotate-180" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </span>
      </div>
      {open && filtered.length > 0 && (
        <ul className="absolute top-full left-0 right-0 z-30 mt-1 max-h-52 overflow-y-auto rounded-xl border border-gray-700 bg-gray-800 shadow-xl">
          {filtered.map((pair, idx) => (
            <li key={pair} onMouseDown={() => select(pair)} onMouseEnter={() => setHighlighted(idx)}
              className={`flex items-center justify-between px-4 py-2.5 cursor-pointer text-sm transition ${
                idx === highlighted ? "bg-indigo-600 text-white" : "text-gray-200 hover:bg-gray-700"
              }`}>
              <span className="font-medium tracking-wide">{pair}</span>
              {idx < 7 && <span className="text-xs text-gray-500">Major</span>}
            </li>
          ))}
        </ul>
      )}
      {error && <span className="text-red-400 text-xs">{error}</span>}
    </div>
  );
}

// ── Lightbox ───────────────────────────────────────────────────────────────────

function Lightbox({ url, onClose }: { url: string; onClose: () => void }) {
  useEffect(() => {
    function handler(e: KeyboardEvent) { if (e.key === "Escape") onClose(); }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/85 backdrop-blur-sm p-4" onClick={onClose}>
      <div className="flex items-center justify-between w-full max-w-5xl mb-3" onClick={(e) => e.stopPropagation()}>
        <a href={url} target="_blank" rel="noopener noreferrer"
          className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
          Open original ↗
        </a>
        <button onClick={onClose} className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition">
          Close
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <div className="w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={url} alt="Chart" className="w-full rounded-xl border border-gray-700 shadow-2xl object-contain max-h-[80vh]" />
      </div>
    </div>
  );
}

// ── Outcome Button Row ─────────────────────────────────────────────────────────

const OUTCOME_STYLES: Record<Outcome, { active: string; inactive: string; label: string }> = {
  WIN:       { active: "bg-emerald-500/20 border-emerald-500 text-emerald-300", inactive: "border-gray-700 text-gray-500 hover:border-emerald-700 hover:text-emerald-400", label: "✓ Win" },
  LOSS:      { active: "bg-red-500/20 border-red-500 text-red-300",             inactive: "border-gray-700 text-gray-500 hover:border-red-700 hover:text-red-400",         label: "✕ Loss" },
  BREAKEVEN: { active: "bg-amber-500/20 border-amber-500 text-amber-300",       inactive: "border-gray-700 text-gray-500 hover:border-amber-700 hover:text-amber-400",     label: "↔ Breakeven" },
};

function OutcomeButtons({
  value,
  onChange,
}: {
  value: Outcome | null;
  onChange: (o: Outcome | null) => void;
}) {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {(Object.keys(OUTCOME_STYLES) as Outcome[]).map((o) => {
        const active = value === o;
        const s = OUTCOME_STYLES[o];
        return (
          <button
            key={o}
            type="button"
            onClick={() => onChange(value === o ? null : o)}
            className={`px-3.5 py-1 rounded-full text-xs font-semibold border transition ${active ? s.active : s.inactive}`}
          >
            {s.label}
          </button>
        );
      })}
      {value && <span className="text-xs text-gray-600">· click again to clear</span>}
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────────

export default function Home() {
  const { trades, hydrated, settings, addTrade, editTrade, toggleOutcome } = useTrades();

  const [form, setForm]               = useState<FormState>(emptyForm);
  const [errors, setErrors]           = useState<FormErrors>({});
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [editingId, setEditingId]     = useState<number | null>(null);

  // pnlTouched: true = user has manually overridden the PnL field; skip field-change auto-calc.
  // Resets to false whenever the Outcome selection changes (fresh estimate for new outcome).
  const pnlTouched = useRef(false);
  const formRef    = useRef<HTMLElement>(null);

  // ── Balance stats ──────────────────────────────────────────────────────────
  const tradesWithPnL  = trades.filter((t) => t.pnl != null);
  const totalNetPnL    = tradesWithPnL.reduce((s, t) => s + (t.pnl as number), 0);
  const currentBalance = settings.startingBalance + totalNetPnL;
  const decisive       = trades.filter((t) => t.outcome === "WIN" || t.outcome === "LOSS").length;
  const wins           = trades.filter((t) => t.outcome === "WIN").length;
  const winPct         = decisive > 0 ? Math.round((wins / decisive) * 100) : null;

  // Set tradeDate once hydrated (avoids SSR mismatch)
  useEffect(() => {
    if (hydrated) setForm((prev) => ({ ...prev, tradeDate: nowDateTimeLocal() }));
  }, [hydrated]);

  // When outcome changes → always recalculate PnL and reset the touched flag
  // so the new outcome produces a fresh estimate that the user can still override.
  useEffect(() => {
    pnlTouched.current = false;
    const est = estimatePnL(form.outcome, form.slPips, form.tpPips, form.lotSize, settings.commissionPerLot);
    setForm((p) => ({ ...p, pnl: est !== null ? String(est) : "" }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.outcome]);

  // When pips/lots/commission change → recalculate only if user hasn't manually typed
  useEffect(() => {
    if (pnlTouched.current) return;
    const est = estimatePnL(form.outcome, form.slPips, form.tpPips, form.lotSize, settings.commissionPerLot);
    setForm((p) => ({ ...p, pnl: est !== null ? String(est) : "" }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.slPips, form.tpPips, form.lotSize, settings.commissionPerLot]);

  const liveRR = computeRR(form.slPips, form.tpPips);

  // ── Form Handlers ──────────────────────────────────────────────────────────
  function validate(): FormErrors {
    const errs: FormErrors = {};
    if (!form.pair.trim())                           errs.pair    = "Required";
    if (!form.lotSize || Number(form.lotSize) <= 0)  errs.lotSize = "Must be > 0";
    if (!form.slPips  || Number(form.slPips)  <= 0)  errs.slPips  = "Must be > 0";
    if (!form.tpPips  || Number(form.tpPips)  <= 0)  errs.tpPips  = "Must be > 0";
    return errs;
  }

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;
    if (name === "pnl") pnlTouched.current = true;
    setForm((prev) => ({ ...prev, [name]: name === "confidence" ? Number(value) : value }));
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function resetForm() {
    pnlTouched.current = false;
    setForm({ ...emptyForm, tradeDate: nowDateTimeLocal() });
    setErrors({});
    setEditingId(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length > 0) { setErrors(errs); return; }

    const dt       = form.tradeDate || nowDateTimeLocal();
    const rawPnl   = parseFloat(form.pnl);
    const pnlValue = form.pnl !== "" && !isNaN(rawPnl) ? rawPnl : null;

    const payload = {
      pair:       form.pair.trim().toUpperCase(),
      direction:  form.direction,
      lotSize:    Number(form.lotSize),
      slPips:     Number(form.slPips),
      tpPips:     Number(form.tpPips),
      rr:         computeRR(form.slPips, form.tpPips) ?? "—",
      confidence: form.confidence,
      strategies: form.strategies,
      session:    form.session,
      outcome:    form.outcome,
      pnl:        pnlValue,
      notes:      form.notes.trim(),
      imageUrl:   form.imageUrl.trim() || null,
      tradeDate:  dt,
      date:       formatTradeDate(dt),
    };

    if (editingId !== null) {
      const original = trades.find((t) => t.id === editingId);
      if (original) editTrade({ ...original, ...payload });
    } else {
      addTrade({ id: Date.now(), ...payload });
    }
    resetForm();
  }

  function handleEdit(trade: Trade) {
    pnlTouched.current = true; // preserve existing pnl, don't overwrite on load
    setEditingId(trade.id);
    setForm({
      pair:       trade.pair,
      direction:  trade.direction,
      lotSize:    String(trade.lotSize),
      slPips:     String(trade.slPips),
      tpPips:     String(trade.tpPips),
      confidence: trade.confidence,
      strategies: [...trade.strategies],
      session:    trade.session,
      notes:      trade.notes,
      imageUrl:   trade.imageUrl ?? "",
      tradeDate:  trade.tradeDate ?? "",
      outcome:    trade.outcome,
      pnl:        trade.pnl != null ? String(trade.pnl) : "",
    });
    setErrors({});
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <main className="min-h-screen bg-gray-950 text-gray-100 px-4 py-10">
      <div className="max-w-4xl mx-auto space-y-8">

        {/* ── Account Stats Strip ── */}
        {hydrated && (
          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-2.5 bg-gray-900 border border-gray-800 rounded-xl px-4 py-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Balance</span>
              <span className={`text-sm font-bold tabular-nums ${
                tradesWithPnL.length === 0 ? "text-gray-400" :
                currentBalance >= settings.startingBalance ? "text-emerald-400" : "text-red-400"
              }`}>
                {formatMoney(currentBalance)}
              </span>
            </div>
            <div className="flex items-center gap-2.5 bg-gray-900 border border-gray-800 rounded-xl px-4 py-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Net PnL</span>
              <span className={`text-sm font-bold tabular-nums ${
                tradesWithPnL.length === 0 ? "text-gray-400" :
                totalNetPnL >= 0 ? "text-emerald-400" : "text-red-400"
              }`}>
                {tradesWithPnL.length === 0 ? "—" : formatMoney(totalNetPnL, true)}
              </span>
            </div>
            {winPct !== null && (
              <div className="flex items-center gap-2.5 bg-gray-900 border border-gray-800 rounded-xl px-4 py-2.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Win Rate</span>
                <span className={`text-sm font-bold tabular-nums ${
                  winPct >= 55 ? "text-emerald-400" : winPct >= 45 ? "text-yellow-400" : "text-red-400"
                }`}>
                  {winPct}%
                </span>
              </div>
            )}
            <div className="flex items-center gap-2.5 bg-gray-900 border border-gray-800 rounded-xl px-4 py-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">Trades</span>
              <span className="text-sm font-bold tabular-nums text-white">{trades.length}</span>
            </div>
          </div>
        )}

        {/* ── Log / Edit Trade Form ── */}
        <section ref={formRef} className={`rounded-2xl p-6 border shadow-lg transition ${
          editingId !== null
            ? "bg-gray-900 border-indigo-800/60 ring-1 ring-indigo-700/30"
            : "bg-gray-900 border-gray-800"
        }`}>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-semibold text-white">
              {editingId !== null ? "Edit Trade" : "Log a Trade"}
            </h2>
            {editingId !== null && (
              <button type="button" onClick={resetForm}
                className="flex items-center gap-1.5 text-sm text-gray-400 hover:text-white transition">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} noValidate>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

              <PairAutocomplete value={form.pair}
                onChange={(val) => { setForm((p) => ({ ...p, pair: val })); setErrors((p) => ({ ...p, pair: undefined })); }}
                error={errors.pair} />

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Direction</label>
                <select name="direction" value={form.direction} onChange={handleChange}
                  className="bg-gray-800 rounded-lg px-4 py-2.5 text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition appearance-none cursor-pointer w-full">
                  <option value="BUY">Buy (Long)</option>
                  <option value="SELL">Sell (Short)</option>
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Lot Size</label>
                <input name="lotSize" type="number" min="0" step="0.01" value={form.lotSize}
                  onChange={handleChange} placeholder="e.g. 0.10" className={fieldCls(errors.lotSize)} />
                {errors.lotSize && <span className="text-red-400 text-xs">{errors.lotSize}</span>}
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">Session</label>
                <select name="session" value={form.session} onChange={handleChange}
                  className="bg-gray-800 rounded-lg px-4 py-2.5 text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition appearance-none cursor-pointer w-full">
                  {SESSIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">SL Size (Pips)</label>
                <input name="slPips" type="number" min="0" step="0.1" value={form.slPips}
                  onChange={handleChange} placeholder="e.g. 25" className={fieldCls(errors.slPips)} />
                {errors.slPips && <span className="text-red-400 text-xs">{errors.slPips}</span>}
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider flex items-baseline justify-between">
                  <span>Take Profit (Pips)</span>
                  {liveRR
                    ? <span className="flex items-center gap-1 text-xs font-semibold text-indigo-300 normal-case">
                        <span className="text-gray-600 font-normal">R:R</span>
                        <span className="bg-indigo-500/15 border border-indigo-500/30 px-2 py-0.5 rounded-full">{liveRR}</span>
                      </span>
                    : <span className="text-gray-700 text-xs font-normal normal-case">enter SL + TP to calculate</span>
                  }
                </label>
                <input name="tpPips" type="number" min="0" step="0.1" value={form.tpPips}
                  onChange={handleChange} placeholder="e.g. 50" className={fieldCls(errors.tpPips)} />
                {errors.tpPips && <span className="text-red-400 text-xs">{errors.tpPips}</span>}
              </div>

              <div className="flex flex-col gap-2 sm:col-span-2">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider flex justify-between">
                  <span>Confidence / Emotion</span>
                  <span className={`font-bold text-sm ${confidenceColor(form.confidence)}`}>{form.confidence} / 10</span>
                </label>
                <input name="confidence" type="range" min="1" max="10" step="1" value={form.confidence}
                  onChange={handleChange}
                  className="w-full h-2 rounded-lg appearance-none cursor-pointer accent-indigo-500 bg-gray-700" />
                <div className="flex justify-between text-gray-600 text-xs select-none">
                  <span>Low</span><span>High</span>
                </div>
              </div>
            </div>

            {/* Strategy Tags */}
            <div className="mt-5 flex flex-col gap-2">
              <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                Strategy Tags
                <span className="normal-case font-normal text-gray-600 ml-1">(Enter or , to add · Backspace to remove)</span>
              </label>
              <TagInput tags={form.strategies} onChange={(tags) => setForm((p) => ({ ...p, strategies: tags }))} />
            </div>

            {/* Trade Notes */}
            <div className="mt-5 flex flex-col gap-2">
              <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                Trade Rationale / Notes
                <span className="normal-case font-normal text-gray-600 ml-1">(optional)</span>
              </label>
              <textarea name="notes" value={form.notes} onChange={handleChange}
                placeholder="Why did you take this trade? What was the setup? Any observations..."
                rows={3}
                className="bg-gray-800 rounded-lg px-4 py-2.5 text-white placeholder-gray-600 border border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition w-full resize-none leading-relaxed" />
            </div>

            {/* TradingView Image URL */}
            <div className="mt-5 flex flex-col gap-2">
              <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                TradingView Image URL
                <span className="normal-case font-normal text-gray-600 ml-1">(optional)</span>
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                  <svg className="w-4 h-4 text-gray-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                      d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
                <input name="imageUrl" type="url" value={form.imageUrl} onChange={handleChange}
                  placeholder="https://www.tradingview.com/x/..."
                  className="bg-gray-800 rounded-lg pl-10 pr-4 py-2.5 text-white placeholder-gray-600 border border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition w-full" />
              </div>
              {form.imageUrl.trim() && (
                <div className="mt-1 flex items-center gap-3 p-2 bg-gray-800/60 rounded-lg border border-gray-700">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={form.imageUrl} alt="Preview"
                    onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                    className="h-12 w-20 object-cover rounded border border-gray-700 flex-shrink-0" />
                  <span className="text-xs text-gray-500 truncate">{form.imageUrl}</span>
                </div>
              )}
            </div>

            {/* Date & Time of Trade */}
            <div className="mt-5 flex flex-col gap-2">
              <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                Date &amp; Time of Trade
              </label>
              <div className="flex gap-2">
                <input name="tradeDate" type="datetime-local" value={form.tradeDate} onChange={handleChange}
                  className="flex-1 bg-gray-800 rounded-lg px-4 py-2.5 text-white border border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition [color-scheme:dark]" />
                <button type="button" onClick={() => setForm((p) => ({ ...p, tradeDate: nowDateTimeLocal() }))}
                  className="flex-shrink-0 px-4 py-2.5 rounded-lg border border-gray-700 text-gray-400 hover:text-white hover:border-gray-600 text-sm transition">
                  Set to Now
                </button>
              </div>
            </div>

            {/* ── Trade Result ── */}
            <div className="mt-5 rounded-xl border border-gray-700 bg-gray-800/40 overflow-hidden">
              {/* Outcome row */}
              <div className="px-4 pt-4 pb-3 border-b border-gray-700/60">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider block mb-2.5">
                  Outcome
                  <span className="normal-case font-normal text-gray-600 ml-1">(optional — drives PnL estimate)</span>
                </label>
                <OutcomeButtons
                  value={form.outcome}
                  onChange={(o) => setForm((p) => ({ ...p, outcome: o }))}
                />
              </div>

              {/* PnL row */}
              <div className="px-4 py-4 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                    Trade Result ($)
                  </label>
                  <span className="text-xs text-gray-600">
                    {form.outcome === "WIN"       && "TP × lots × $10 − commission"}
                    {form.outcome === "LOSS"      && "−(SL × lots × $10) − commission"}
                    {form.outcome === "BREAKEVEN" && "−(commission × lots)"}
                    {form.outcome === null        && "select outcome above to auto-estimate"}
                  </span>
                </div>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-gray-500">$</span>
                  <input
                    name="pnl"
                    type="number"
                    step="0.01"
                    value={form.pnl}
                    onChange={handleChange}
                    placeholder={form.outcome ? "calculating…" : "0.00"}
                    className={`bg-gray-800 rounded-lg pl-8 pr-4 py-2.5 border border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition w-full ${
                      form.pnl === "" ? "text-gray-600" :
                      parseFloat(form.pnl) >= 0 ? "text-emerald-300" : "text-red-300"
                    }`}
                  />
                </div>
                <p className="text-xs text-gray-600">
                  Override for slippage, exotic pairs, or partial closes.
                </p>
              </div>
            </div>

            {/* Submit */}
            <div className="mt-6 flex items-center gap-3">
              <button type="submit"
                className={`px-8 py-2.5 rounded-lg font-semibold text-white transition focus:outline-none focus:ring-2 ${
                  editingId !== null
                    ? "bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 focus:ring-emerald-400"
                    : "bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 focus:ring-indigo-400"
                }`}>
                {editingId !== null ? "Save Changes" : "Add Trade"}
              </button>
              {editingId !== null && (
                <button type="button" onClick={resetForm}
                  className="px-5 py-2.5 rounded-lg border border-gray-700 text-gray-400 hover:text-white hover:border-gray-600 text-sm transition">
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        {/* ── Trade History ── */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-white">
              Trade History{" "}
              <span className="text-gray-500 font-normal text-sm">
                ({trades.length} {trades.length === 1 ? "entry" : "entries"})
              </span>
            </h2>
          </div>

          {trades.length === 0 ? (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-10 text-center text-gray-600">
              No trades logged yet. Add one above to get started.
            </div>
          ) : (
            <div className="space-y-3">
              {trades.map((trade) => {
                const leftBorder =
                  trade.outcome === "WIN"       ? "border-l-emerald-500" :
                  trade.outcome === "LOSS"      ? "border-l-red-500"     :
                  trade.outcome === "BREAKEVEN" ? "border-l-amber-500"   :
                  "border-l-gray-800";
                const isEditing = trade.id === editingId;

                return (
                  <div key={trade.id}
                    className={`bg-gray-900 border border-l-4 ${leftBorder} rounded-2xl p-4 transition ${
                      isEditing ? "border-indigo-700" : "border-gray-800 hover:border-gray-700"
                    }`}>

                    {/* Row 1: core metrics */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                      <div className="flex items-center gap-2">
                        <span className="text-white font-bold tracking-wide text-base">{trade.pair}</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          trade.direction === "BUY" ? "bg-emerald-500/20 text-emerald-400" : "bg-red-500/20 text-red-400"
                        }`}>{trade.direction}</span>
                      </div>

                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${SESSION_COLORS[trade.session]}`}>
                        {trade.session}
                      </span>

                      <span className="hidden sm:block text-gray-700">|</span>

                      <div className="text-sm">
                        <span className="text-gray-600 text-xs mr-1">Lots</span>
                        <span className="text-gray-200">{trade.lotSize.toFixed(2)}</span>
                      </div>

                      <div className="flex items-center gap-1 text-sm">
                        <span className="text-gray-600 text-xs">SL</span>
                        <span className="text-gray-200">{trade.slPips}</span>
                        <span className="text-gray-700 mx-0.5">/</span>
                        <span className="text-gray-600 text-xs">TP</span>
                        <span className="text-gray-200">{trade.tpPips}</span>
                        <span className="text-gray-600 text-xs ml-0.5">pips</span>
                      </div>

                      <span className="inline-flex items-center bg-indigo-500/15 text-indigo-300 text-xs font-semibold px-2.5 py-0.5 rounded-full">
                        {trade.rr}
                      </span>

                      <div className="text-sm">
                        <span className="text-gray-600 text-xs mr-1">Conf.</span>
                        <span className={`font-semibold ${confidenceColor(trade.confidence)}`}>
                          {trade.confidence}<span className="text-gray-600 font-normal">/10</span>
                        </span>
                      </div>

                      {/* PnL badge */}
                      {trade.pnl != null && (
                        <span className={`text-sm font-bold tabular-nums ${trade.pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                          {formatMoney(trade.pnl, true)}
                        </span>
                      )}

                      {/* Timestamp + Edit button */}
                      <div className="ml-auto flex items-center gap-2">
                        <span className="text-gray-500 text-xs whitespace-nowrap font-mono">{trade.date}</span>
                        <button type="button" onClick={() => handleEdit(trade)} title="Edit trade"
                          className={`p-1 rounded-md transition ${
                            isEditing
                              ? "text-indigo-400 bg-indigo-500/10"
                              : "text-gray-600 hover:text-gray-300 hover:bg-gray-800"
                          }`}>
                          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                              d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    {/* Row 2: strategy tags + chart thumbnail */}
                    {(trade.strategies.length > 0 || trade.imageUrl) && (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        {trade.strategies.map((tag) => (
                          <span key={tag} className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-800 border border-gray-700 text-gray-400">
                            {tag}
                          </span>
                        ))}
                        {trade.imageUrl && (
                          <button type="button" onClick={() => setLightboxUrl(trade.imageUrl)}
                            className="group relative ml-auto flex-shrink-0 rounded-lg overflow-hidden border border-gray-700 hover:border-indigo-400 transition"
                            title="View chart">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={trade.imageUrl} alt="Chart" className="h-12 w-20 object-cover block" />
                            <span className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition bg-black/50">
                              <svg className="w-5 h-5 text-white drop-shadow" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M11 19a8 8 0 100-16 8 8 0 000 16z" />
                              </svg>
                            </span>
                          </button>
                        )}
                      </div>
                    )}

                    {/* Row 3: trade notes */}
                    {trade.notes && (
                      <div className="mt-3 px-3 py-2.5 bg-gray-800/50 rounded-lg border border-gray-800">
                        <p className="text-sm text-gray-400 leading-relaxed whitespace-pre-wrap">{trade.notes}</p>
                      </div>
                    )}

                    {/* Row 4: outcome toggle */}
                    <div className="mt-3 pt-3 border-t border-gray-800 flex items-center gap-2 flex-wrap">
                      <span className="text-xs text-gray-600 mr-1">Outcome</span>
                      {(Object.keys(OUTCOME_STYLES) as Outcome[]).map((outcome) => {
                        const active = trade.outcome === outcome;
                        const s = OUTCOME_STYLES[outcome];
                        return (
                          <button key={outcome} type="button" onClick={() => toggleOutcome(trade.id, outcome)}
                            className={`px-3.5 py-1 rounded-full text-xs font-semibold border transition ${
                              active
                                ? `${s.active} shadow-sm`
                                : s.inactive.replace("hover:border", "hover:border").replace("bg-transparent", "bg-transparent")
                            }`}>
                            {s.label}
                          </button>
                        );
                      })}
                      {trade.outcome && <span className="ml-1 text-xs text-gray-600">· click again to clear</span>}
                    </div>

                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {lightboxUrl && <Lightbox url={lightboxUrl} onClose={() => setLightboxUrl(null)} />}
    </main>
  );
}
