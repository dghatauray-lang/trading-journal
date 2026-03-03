"use client";

import { useState } from "react";
import { useTrades, type Outcome } from "@/context/TradeContext";

// ── Constants ──────────────────────────────────────────────────────────────────

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

// ── Helpers ────────────────────────────────────────────────────────────────────

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function toDateStr(year: number, month: number, day: number) {
  return `${year}-${pad(month + 1)}-${pad(day)}`;
}

function outcomeDot(outcome: Outcome | null): string {
  if (outcome === "WIN")       return "bg-emerald-500";
  if (outcome === "LOSS")      return "bg-red-500";
  if (outcome === "BREAKEVEN") return "bg-amber-500";
  return "bg-gray-600";
}

// ── Calendar Page ──────────────────────────────────────────────────────────────

export default function CalendarPage() {
  const { trades, hydrated } = useTrades();

  const today = new Date();
  const [viewYear, setViewYear]   = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth()); // 0-indexed

  const todayStr = toDateStr(today.getFullYear(), today.getMonth(), today.getDate());

  function prevMonth() {
    if (viewMonth === 0) { setViewYear((y) => y - 1); setViewMonth(11); }
    else setViewMonth((m) => m - 1);
  }

  function nextMonth() {
    if (viewMonth === 11) { setViewYear((y) => y + 1); setViewMonth(0); }
    else setViewMonth((m) => m + 1);
  }

  function goToday() {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
  }

  // Build grid cells (null = padding cell before month starts)
  const daysInMonth  = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstDayOfWeek = new Date(viewYear, viewMonth, 1).getDay(); // 0=Sun
  const mondayOffset  = (firstDayOfWeek + 6) % 7; // Mon=0, Tue=1, ... Sun=6

  const cells: (number | null)[] = [
    ...Array<null>(mondayOffset).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  // Group trades by date string
  const tradesByDay = new Map<string, typeof trades>();
  trades.forEach((t) => {
    const ds = t.tradeDate?.substring(0, 10);
    if (!ds) return;
    const arr = tradesByDay.get(ds) ?? [];
    arr.push(t);
    tradesByDay.set(ds, arr);
  });

  // Month stats
  const monthTrades = trades.filter((t) => {
    const ds = t.tradeDate?.substring(0, 10);
    if (!ds) return false;
    const [y, m] = ds.split("-").map(Number);
    return y === viewYear && m === viewMonth + 1;
  });
  const monthWins    = monthTrades.filter((t) => t.outcome === "WIN").length;
  const monthLosses  = monthTrades.filter((t) => t.outcome === "LOSS").length;
  const monthDecisive = monthWins + monthLosses;
  const monthWinPct  = monthDecisive > 0 ? Math.round((monthWins / monthDecisive) * 100) : null;

  const isCurrentMonth = viewYear === today.getFullYear() && viewMonth === today.getMonth();

  return (
    <main className="min-h-screen bg-gray-950 text-gray-100 px-4 py-10">
      <div className="max-w-4xl mx-auto space-y-6">

        {/* Header row */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-white">
              {MONTHS[viewMonth]} {viewYear}
            </h1>
            {hydrated && monthTrades.length > 0 && (
              <p className="mt-1 text-sm text-gray-400">
                {monthTrades.length} trade{monthTrades.length !== 1 ? "s" : ""}
                {monthDecisive > 0 && (
                  <>
                    {" · "}
                    <span className={monthWinPct !== null && monthWinPct >= 55 ? "text-emerald-400" : monthWinPct !== null && monthWinPct >= 45 ? "text-yellow-400" : "text-red-400"}>
                      {monthWinPct}% WR
                    </span>
                    {" "}({monthWins}W / {monthLosses}L)
                  </>
                )}
              </p>
            )}
            {hydrated && monthTrades.length === 0 && (
              <p className="mt-1 text-sm text-gray-600">No trades this month.</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {!isCurrentMonth && (
              <button
                onClick={goToday}
                className="px-3 py-1.5 rounded-lg border border-gray-700 text-gray-400 hover:text-white hover:border-gray-600 text-sm transition"
              >
                Today
              </button>
            )}
            <div className="flex">
              <button
                onClick={prevMonth}
                className="flex items-center justify-center w-9 h-9 rounded-l-lg border border-gray-700 text-gray-400 hover:text-white hover:bg-gray-800 transition"
                aria-label="Previous month"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <button
                onClick={nextMonth}
                className="flex items-center justify-center w-9 h-9 rounded-r-lg border border-l-0 border-gray-700 text-gray-400 hover:text-white hover:bg-gray-800 transition"
                aria-label="Next month"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            </div>
          </div>
        </div>

        {/* Calendar grid */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
          {/* Weekday headers */}
          <div className="grid grid-cols-7 border-b border-gray-800">
            {WEEKDAYS.map((day) => (
              <div key={day} className="py-3 text-center text-xs font-semibold uppercase tracking-wider text-gray-600 select-none">
                {day}
              </div>
            ))}
          </div>

          {/* Day cells */}
          <div className="grid grid-cols-7">
            {cells.map((day, idx) => {
              const isLastRow = idx >= cells.length - 7;
              const isLastCol = (idx + 1) % 7 === 0;

              if (!day) {
                return (
                  <div
                    key={`pad-${idx}`}
                    className={`bg-gray-950/40 min-h-[72px] ${!isLastRow ? "border-b border-gray-800" : ""} ${!isLastCol ? "border-r border-gray-800" : ""}`}
                  />
                );
              }

              const dateStr = toDateStr(viewYear, viewMonth, day);
              const dayTrades = tradesByDay.get(dateStr) ?? [];
              const isToday = dateStr === todayStr;
              const hasWin  = dayTrades.some((t) => t.outcome === "WIN");
              const hasLoss = dayTrades.some((t) => t.outcome === "LOSS");

              return (
                <div
                  key={dateStr}
                  className={`relative min-h-[72px] p-2 flex flex-col gap-1 transition
                    ${!isLastRow ? "border-b border-gray-800" : ""}
                    ${!isLastCol ? "border-r border-gray-800" : ""}
                    ${isToday ? "bg-indigo-950/30" : "hover:bg-gray-800/30"}
                  `}
                >
                  {/* Day number */}
                  <span className={`text-sm font-medium leading-none self-start w-6 h-6 flex items-center justify-center rounded-full
                    ${isToday
                      ? "bg-indigo-600 text-white"
                      : dayTrades.length > 0
                        ? "text-gray-200"
                        : "text-gray-600"
                    }`}>
                    {day}
                  </span>

                  {/* Trade dots */}
                  {dayTrades.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-0.5">
                      {dayTrades.slice(0, 6).map((t) => (
                        <span
                          key={t.id}
                          className={`w-2 h-2 rounded-full flex-shrink-0 ${outcomeDot(t.outcome)}`}
                          title={`${t.pair} ${t.direction}${t.outcome ? ` · ${t.outcome}` : " · Open"}`}
                        />
                      ))}
                      {dayTrades.length > 6 && (
                        <span className="text-gray-600 text-xs leading-none self-center">+{dayTrades.length - 6}</span>
                      )}
                    </div>
                  )}

                  {/* Win/Loss mini summary for days with resolved trades */}
                  {(hasWin || hasLoss) && (
                    <div className="mt-auto flex items-center gap-1">
                      {hasWin  && <span className="text-emerald-500 text-xs leading-none">{dayTrades.filter((t) => t.outcome === "WIN").length}W</span>}
                      {hasLoss && <span className="text-red-500 text-xs leading-none">{dayTrades.filter((t) => t.outcome === "LOSS").length}L</span>}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-gray-500 select-none">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-500" /> Win
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-red-500" /> Loss
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500" /> Breakeven
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-gray-600" /> Open
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-6 h-6 rounded-full bg-indigo-600 flex items-center justify-center text-white" style={{ fontSize: "10px" }}>1</span>
            Today
          </div>
        </div>

      </div>
    </main>
  );
}
