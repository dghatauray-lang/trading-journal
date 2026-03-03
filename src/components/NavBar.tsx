"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useTrades } from "@/context/TradeContext";

const NAV_LINKS = [
  {
    href: "/",
    label: "Journal",
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
          d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    ),
  },
  {
    href: "/analytics",
    label: "Analytics",
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
  {
    href: "/calendar",
    label: "Calendar",
    icon: (
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
      </svg>
    ),
  },
];

const inputCls = "bg-gray-800 rounded-lg px-4 py-2.5 text-white placeholder-gray-600 border border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 transition w-full";

export default function NavBar() {
  const pathname = usePathname();
  const { settings, updateSettings } = useTrades();

  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState({ startingBalance: "", commissionPerLot: "" });
  const [errors, setErrors] = useState({ startingBalance: "", commissionPerLot: "" });

  function openModal() {
    setDraft({
      startingBalance:  String(settings.startingBalance),
      commissionPerLot: String(settings.commissionPerLot),
    });
    setErrors({ startingBalance: "", commissionPerLot: "" });
    setModalOpen(true);
  }

  function saveSettings() {
    const sb = parseFloat(draft.startingBalance);
    const cp = parseFloat(draft.commissionPerLot);
    const errs = { startingBalance: "", commissionPerLot: "" };
    if (isNaN(sb) || sb < 0) errs.startingBalance  = "Must be a positive number";
    if (isNaN(cp) || cp < 0) errs.commissionPerLot = "Must be a positive number";
    if (errs.startingBalance || errs.commissionPerLot) { setErrors(errs); return; }
    updateSettings({ startingBalance: sb, commissionPerLot: cp });
    setModalOpen(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter")  saveSettings();
    if (e.key === "Escape") setModalOpen(false);
  }

  return (
    <>
      <nav className="fixed top-0 inset-x-0 z-40 h-14 bg-gray-950/90 backdrop-blur border-b border-gray-800">
        <div className="max-w-4xl mx-auto px-4 h-full flex items-center justify-between">
          {/* Brand */}
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-md bg-indigo-600 flex items-center justify-center text-white text-xs font-bold">
              FX
            </span>
            <span className="text-white font-semibold text-sm tracking-tight hidden sm:block">
              Forex Journal
            </span>
          </div>

          {/* Links + Settings */}
          <div className="flex items-center gap-1">
            {NAV_LINKS.map(({ href, label, icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition ${
                    active
                      ? "bg-gray-800 text-white"
                      : "text-gray-400 hover:text-white hover:bg-gray-800/60"
                  }`}
                >
                  {icon}
                  <span>{label}</span>
                </Link>
              );
            })}

            {/* Divider */}
            <span className="w-px h-4 bg-gray-700 mx-1" />

            {/* Settings button */}
            <button
              onClick={openModal}
              className="flex items-center justify-center w-9 h-9 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800/60 transition"
              title="Account Settings"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
                  d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.75}
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </button>
          </div>
        </div>
      </nav>

      {/* ── Settings Modal ── */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-md shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            onKeyDown={handleKeyDown}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-800">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-md bg-indigo-600 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                  FX
                </span>
                <h2 className="text-base font-semibold text-white">Account Settings</h2>
              </div>
              <button
                onClick={() => setModalOpen(false)}
                className="text-gray-500 hover:text-white transition p-1 rounded-lg hover:bg-gray-800"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal body */}
            <div className="px-6 py-5 space-y-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Starting Account Balance
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-gray-500 text-sm">$</span>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    value={draft.startingBalance}
                    onChange={(e) => setDraft((p) => ({ ...p, startingBalance: e.target.value }))}
                    className={`${inputCls} pl-8 ${errors.startingBalance ? "border-red-500" : ""}`}
                    placeholder="10000"
                    autoFocus
                  />
                </div>
                {errors.startingBalance && (
                  <span className="text-red-400 text-xs">{errors.startingBalance}</span>
                )}
                <p className="text-xs text-gray-600">The balance your account started with.</p>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-medium text-gray-400 uppercase tracking-wider">
                  Commission per Standard Lot
                </label>
                <div className="relative">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-gray-500 text-sm">$</span>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={draft.commissionPerLot}
                    onChange={(e) => setDraft((p) => ({ ...p, commissionPerLot: e.target.value }))}
                    className={`${inputCls} pl-8 ${errors.commissionPerLot ? "border-red-500" : ""}`}
                    placeholder="7"
                  />
                </div>
                {errors.commissionPerLot && (
                  <span className="text-red-400 text-xs">{errors.commissionPerLot}</span>
                )}
                <p className="text-xs text-gray-600">
                  Win: <span className="font-mono text-gray-500">TP×Lots×$10−comm</span>
                  {" · "}Loss: <span className="font-mono text-gray-500">−(SL×Lots×$10)−comm</span>
                  {" · "}BE: <span className="font-mono text-gray-500">−comm</span>
                </p>
              </div>
            </div>

            {/* Modal footer */}
            <div className="px-6 pb-5 flex gap-3">
              <button
                onClick={saveSettings}
                className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 rounded-lg font-semibold text-white text-sm transition focus:outline-none focus:ring-2 focus:ring-indigo-400"
              >
                Save Settings
              </button>
              <button
                onClick={() => setModalOpen(false)}
                className="px-5 py-2.5 rounded-lg border border-gray-700 text-gray-400 hover:text-white hover:border-gray-600 text-sm transition"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
