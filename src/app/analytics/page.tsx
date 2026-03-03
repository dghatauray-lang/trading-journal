"use client";

import {
  useTrades,
  SESSIONS,
  SESSION_COLORS,
  confidenceColor,
  formatMoney,
  type Session,
} from "@/context/TradeContext";

// ── Section Header ─────────────────────────────────────────────────────────────

function SectionHeader({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-gray-500">{title}</h2>
      <div className="flex-1 h-px bg-gray-800" />
    </div>
  );
}

// ── Stat Card ──────────────────────────────────────────────────────────────────

function StatCard({ label, value, sub, accentClass, icon }: {
  label: string; value: React.ReactNode; sub: React.ReactNode;
  accentClass: string; icon: React.ReactNode;
}) {
  return (
    <div className="relative flex flex-col gap-3 rounded-2xl border border-gray-800 bg-gray-900 p-5 overflow-hidden">
      <div className={`absolute inset-x-0 top-0 h-0.5 ${accentClass}`} />
      <div className="flex items-start justify-between">
        <span className="text-xs font-semibold uppercase tracking-widest text-gray-500">{label}</span>
        <span className="text-gray-700">{icon}</span>
      </div>
      <div className="text-3xl font-bold tracking-tight text-white leading-none">{value}</div>
      <div className="text-xs text-gray-500 leading-snug">{sub}</div>
    </div>
  );
}

// ── Legend Item ────────────────────────────────────────────────────────────────

function LegendDot({ color, label, count }: { color: string; label: string; count: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${color}`} />
      <span className="text-sm text-gray-400">{label}</span>
      <span className="text-sm font-medium text-white">{count}</span>
    </div>
  );
}

// ── Analytics Page ─────────────────────────────────────────────────────────────

export default function AnalyticsPage() {
  const { trades, hydrated, settings } = useTrades();

  if (!hydrated) {
    return (
      <main className="min-h-screen bg-gray-950 text-gray-100 px-4 py-10">
        <div className="max-w-4xl mx-auto">
          <div className="h-8 w-48 bg-gray-800 rounded-lg animate-pulse mb-2" />
          <div className="h-4 w-72 bg-gray-800 rounded-lg animate-pulse" />
        </div>
      </main>
    );
  }

  // ── Aggregate Stats ────────────────────────────────────────────────────────
  const total      = trades.length;
  const wins       = trades.filter((t) => t.outcome === "WIN").length;
  const losses     = trades.filter((t) => t.outcome === "LOSS").length;
  const breakevens = trades.filter((t) => t.outcome === "BREAKEVEN").length;
  const open       = total - wins - losses - breakevens;
  const decisive   = wins + losses;
  const winPct     = decisive > 0 ? Math.round((wins / decisive) * 100) : null;
  const avgConf    = total > 0
    ? (trades.reduce((s, t) => s + t.confidence, 0) / total).toFixed(1)
    : null;
  const wrColor    = winPct === null ? "text-white"
    : winPct >= 55 ? "text-emerald-400"
    : winPct >= 45 ? "text-yellow-400"
    : "text-red-400";

  // ── PnL / Balance Stats ────────────────────────────────────────────────────
  const tradesWithPnL = trades.filter((t) => t.pnl != null);
  const totalNetPnL   = tradesWithPnL.reduce((sum, t) => sum + (t.pnl as number), 0);
  const currentBalance = settings.startingBalance + totalNetPnL;
  const balanceColor = currentBalance >= settings.startingBalance ? "text-emerald-400" : "text-red-400";
  const pnlColor     = totalNetPnL >= 0 ? "text-emerald-400" : "text-red-400";

  // ── Session Stats ──────────────────────────────────────────────────────────
  const sessionStats = (SESSIONS as readonly Session[]).map((session) => {
    const st = trades.filter((t) => t.session === session);
    const sw = st.filter((t) => t.outcome === "WIN").length;
    const sl = st.filter((t) => t.outcome === "LOSS").length;
    const sd = sw + sl;
    const sessionPnL = st.filter((t) => t.pnl != null).reduce((sum, t) => sum + (t.pnl as number), 0);
    const hasPnL     = st.some((t) => t.pnl != null);
    return {
      session,
      total: st.length,
      wins: sw,
      losses: sl,
      breakevens: st.filter((t) => t.outcome === "BREAKEVEN").length,
      winPct: sd > 0 ? Math.round((sw / sd) * 100) : null,
      pnl: hasPnL ? sessionPnL : null,
    };
  }).filter((s) => s.total > 0);

  // ── Confidence Histogram ───────────────────────────────────────────────────
  const confCounts = Array.from({ length: 10 }, (_, i) => ({
    level: i + 1,
    count: trades.filter((t) => t.confidence === i + 1).length,
  }));
  const maxConfCount = Math.max(...confCounts.map((c) => c.count), 1);

  // ── Pair Leaderboard ───────────────────────────────────────────────────────
  const pairMap = new Map<string, { wins: number; losses: number; total: number; pnl: number }>();
  trades.forEach((t) => {
    const entry = pairMap.get(t.pair) ?? { wins: 0, losses: 0, total: 0, pnl: 0 };
    entry.total++;
    if (t.outcome === "WIN")  entry.wins++;
    if (t.outcome === "LOSS") entry.losses++;
    if (t.pnl != null)        entry.pnl += t.pnl;
    pairMap.set(t.pair, entry);
  });
  const pairStats = Array.from(pairMap.entries())
    .map(([pair, s]) => ({
      pair, ...s,
      winPct: s.wins + s.losses > 0 ? Math.round((s.wins / (s.wins + s.losses)) * 100) : null,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 6);

  return (
    <main className="min-h-screen bg-gray-950 text-gray-100 px-4 py-10">
      <div className="max-w-4xl mx-auto space-y-10">

        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-white">Analytics</h1>
          <p className="mt-1 text-gray-400 text-sm">Performance metrics across all logged trades.</p>
        </div>

        {total === 0 ? (
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-10 text-center text-gray-600">
            No trades logged yet.{" "}
            <a href="/" className="text-indigo-400 hover:text-indigo-300 transition">Head to the Journal</a>{" "}
            to log your first trade.
          </div>
        ) : (
          <>
            {/* ── Account Balance ── */}
            <section>
              <SectionHeader title="Account" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <StatCard
                  label="Current Balance"
                  accentClass={currentBalance >= settings.startingBalance ? "bg-emerald-500" : "bg-red-500"}
                  icon={
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                        d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                    </svg>
                  }
                  value={
                    <span className={balanceColor} style={{ fontSize: "1.6rem" }}>
                      {formatMoney(currentBalance)}
                    </span>
                  }
                  sub={
                    tradesWithPnL.length > 0
                      ? `Started at ${formatMoney(settings.startingBalance)} · ${tradesWithPnL.length} of ${total} trades have PnL`
                      : `Started at ${formatMoney(settings.startingBalance)} · no PnL recorded yet`
                  }
                />
                <StatCard
                  label="Net PnL"
                  accentClass={totalNetPnL >= 0 ? "bg-emerald-500" : "bg-red-500"}
                  icon={
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                        d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                    </svg>
                  }
                  value={
                    tradesWithPnL.length > 0
                      ? <span className={pnlColor} style={{ fontSize: "1.6rem" }}>{formatMoney(totalNetPnL, true)}</span>
                      : <span className="text-gray-600">—</span>
                  }
                  sub={
                    tradesWithPnL.length > 0
                      ? `Across ${tradesWithPnL.length} trade${tradesWithPnL.length !== 1 ? "s" : ""} with recorded PnL`
                      : "Log trades with PnL to see this"
                  }
                />
              </div>
            </section>

            {/* ── Overview Stat Cards ── */}
            <section>
              <SectionHeader title="Performance" />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <StatCard
                  label="Total Trades"
                  accentClass="bg-indigo-500"
                  icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17v-6m3 6V7m3 10v-4" /></svg>}
                  value={total}
                  sub={`${wins}W / ${losses}L${breakevens > 0 ? ` / ${breakevens}BE` : ""}${open > 0 ? ` / ${open} open` : ""}`}
                />
                <StatCard
                  label="Avg. Confidence"
                  accentClass="bg-amber-500"
                  icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M14.828 14.828a4 4 0 01-5.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
                  value={avgConf
                    ? <span className={confidenceColor(parseFloat(avgConf))}>{avgConf}<span className="text-lg text-gray-600 font-normal"> / 10</span></span>
                    : <span className="text-gray-600">—</span>}
                  sub={avgConf
                    ? parseFloat(avgConf) >= 7 ? "Disciplined execution"
                    : parseFloat(avgConf) >= 5 ? "Mixed emotional state"
                    : "High emotional interference"
                    : "No data"}
                />
                <StatCard
                  label="Win Rate"
                  accentClass="bg-emerald-500"
                  icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
                  value={winPct !== null
                    ? <span className={wrColor}>{winPct}<span className="text-lg text-gray-600 font-normal">%</span></span>
                    : <span className="text-gray-600">—</span>}
                  sub={decisive === 0
                    ? <span className="text-indigo-400/80">Mark trades as Win or Loss ↓</span>
                    : `${wins}W / ${losses}L (breakevens excluded)`}
                />
              </div>
            </section>

            {/* ── Outcome Distribution ── */}
            <section>
              <SectionHeader title="Outcome Distribution" />
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
                <div className="flex h-4 rounded-full overflow-hidden gap-px bg-gray-800">
                  {wins > 0 && (
                    <div className="bg-emerald-500 transition-all" style={{ width: `${(wins / total) * 100}%` }} title={`Win: ${wins}`} />
                  )}
                  {losses > 0 && (
                    <div className="bg-red-500 transition-all" style={{ width: `${(losses / total) * 100}%` }} title={`Loss: ${losses}`} />
                  )}
                  {breakevens > 0 && (
                    <div className="bg-amber-500 transition-all" style={{ width: `${(breakevens / total) * 100}%` }} title={`Breakeven: ${breakevens}`} />
                  )}
                  {open > 0 && (
                    <div className="bg-gray-600 flex-1" title={`Open: ${open}`} />
                  )}
                </div>
                <div className="mt-2 flex gap-px select-none" style={{ fontSize: "10px" }}>
                  {wins > 0     && <div className="text-emerald-600 transition-all" style={{ width: `${(wins / total) * 100}%` }}>{Math.round((wins / total) * 100)}%</div>}
                  {losses > 0   && <div className="text-red-600 transition-all"     style={{ width: `${(losses / total) * 100}%` }}>{Math.round((losses / total) * 100)}%</div>}
                  {breakevens > 0 && <div className="text-amber-600 transition-all" style={{ width: `${(breakevens / total) * 100}%` }}>{Math.round((breakevens / total) * 100)}%</div>}
                  {open > 0     && <div className="text-gray-600 flex-1">{Math.round((open / total) * 100)}%</div>}
                </div>
                <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
                  <LegendDot color="bg-emerald-500" label="Win"       count={wins} />
                  <LegendDot color="bg-red-500"     label="Loss"      count={losses} />
                  <LegendDot color="bg-amber-500"   label="Breakeven" count={breakevens} />
                  <LegendDot color="bg-gray-600"    label="Open"      count={open} />
                </div>
              </div>
            </section>

            {/* ── Session Breakdown ── */}
            {sessionStats.length > 0 && (
              <section>
                <SectionHeader title="Session Breakdown" />
                <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-5">
                  {sessionStats.map((s) => {
                    const decisive = s.wins + s.losses;
                    return (
                      <div key={s.session}>
                        <div className="flex items-center justify-between mb-2">
                          <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${SESSION_COLORS[s.session]}`}>
                            {s.session}
                          </span>
                          <div className="flex items-center gap-3 text-sm">
                            {s.pnl !== null && (
                              <span className={`font-medium tabular-nums ${s.pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                                {formatMoney(s.pnl, true)}
                              </span>
                            )}
                            {s.winPct !== null
                              ? <span className={s.winPct >= 55 ? "text-emerald-400" : s.winPct >= 45 ? "text-yellow-400" : "text-red-400"}>
                                  {s.winPct}% WR
                                </span>
                              : <span className="text-gray-600">No results yet</span>
                            }
                            <span className="text-gray-600">{s.total} trade{s.total !== 1 ? "s" : ""}</span>
                          </div>
                        </div>
                        <div className="flex h-2 rounded-full overflow-hidden gap-px bg-gray-800">
                          {s.wins > 0 && (
                            <div className="bg-emerald-500 transition-all" style={{ width: `${(s.wins / s.total) * 100}%` }} />
                          )}
                          {s.losses > 0 && (
                            <div className="bg-red-500 transition-all" style={{ width: `${(s.losses / s.total) * 100}%` }} />
                          )}
                          {s.breakevens > 0 && (
                            <div className="bg-amber-500 transition-all" style={{ width: `${(s.breakevens / s.total) * 100}%` }} />
                          )}
                          {decisive === 0 && <div className="bg-gray-600 flex-1" />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* ── Confidence Histogram ── */}
            <section>
              <SectionHeader title="Confidence Distribution" />
              <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
                <div className="flex items-end gap-1.5" style={{ height: "96px" }}>
                  {confCounts.map(({ level, count }) => {
                    const barH = count > 0 ? Math.max((count / maxConfCount) * 80, 6) : 3;
                    const bgClass =
                      level <= 3 ? "bg-red-500/80" :
                      level <= 6 ? "bg-yellow-500/80" :
                                   "bg-emerald-500/80";
                    return (
                      <div key={level} className="flex-1 flex flex-col items-center gap-1" title={`Confidence ${level}: ${count} trade${count !== 1 ? "s" : ""}`}>
                        <span className="text-gray-600 leading-none" style={{ fontSize: "10px" }}>
                          {count > 0 ? count : ""}
                        </span>
                        <div className="w-full flex items-end" style={{ height: "68px" }}>
                          <div
                            className={`w-full rounded-t transition-all ${count > 0 ? bgClass : "bg-gray-800"}`}
                            style={{ height: `${barH}px` }}
                          />
                        </div>
                        <span className={`text-xs leading-none ${confidenceColor(level)}`}>{level}</span>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 flex justify-between text-xs text-gray-600 select-none">
                  <span>Low confidence</span>
                  <span>High confidence</span>
                </div>
              </div>
            </section>

            {/* ── Pair Leaderboard ── */}
            {pairStats.length > 0 && (
              <section>
                <SectionHeader title="Top Pairs" />
                <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden">
                  {pairStats.map((p, idx) => (
                    <div key={p.pair}
                      className={`flex items-center gap-4 px-5 py-3.5 ${idx !== pairStats.length - 1 ? "border-b border-gray-800" : ""}`}>
                      <span className="text-gray-600 text-xs w-5 text-right select-none">{idx + 1}</span>
                      <span className="font-bold text-white tracking-wide w-20">{p.pair}</span>
                      <div className="flex-1 flex h-2 rounded-full overflow-hidden bg-gray-800">
                        {p.wins > 0 && (
                          <div className="bg-emerald-500" style={{ width: `${(p.wins / p.total) * 100}%` }} />
                        )}
                        {p.losses > 0 && (
                          <div className="bg-red-500" style={{ width: `${(p.losses / p.total) * 100}%` }} />
                        )}
                      </div>
                      <div className="flex items-center gap-3 text-sm justify-end">
                        {p.pnl !== 0 && (
                          <span className={`font-medium tabular-nums ${p.pnl >= 0 ? "text-emerald-400" : "text-red-400"}`}>
                            {formatMoney(p.pnl, true)}
                          </span>
                        )}
                        {p.winPct !== null
                          ? <span className={p.winPct >= 55 ? "text-emerald-400" : p.winPct >= 45 ? "text-yellow-400" : "text-red-400"}>
                              {p.winPct}%
                            </span>
                          : <span className="text-gray-600">—</span>
                        }
                        <span className="text-gray-600 w-16 text-right">{p.total} trade{p.total !== 1 ? "s" : ""}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
