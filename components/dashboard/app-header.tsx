"use client";

import React from "react";

interface AppHeaderProps {
  activeTab: "clienti" | "preventivi";
  onTabChange: (tab: "clienti" | "preventivi") => void;
  recordCount: number;
}

export function AppHeader({
  activeTab,
  onTabChange,
  recordCount,
}: AppHeaderProps) {
  return (
    <header className="border-b border-neutral-900 dark:border-neutral-100 bg-white dark:bg-neutral-950 font-mono sticky top-0 z-30">
      <div className="max-w-[1520px] mx-auto px-4 sm:px-8 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Masthead Title */}
        <div className="flex items-baseline gap-4">
          <span className="text-xs tracking-widest uppercase font-semibold text-neutral-900 dark:text-neutral-100">
            SISTEMA GESTIONE PREVENTIVI
          </span>
          <span className="text-[11px] text-neutral-400 dark:text-neutral-600 hidden sm:inline">
            // REGISTRO COMMERCIALE 2026
          </span>
        </div>

        {/* Architectural Navigation Tabs */}
        <nav className="flex items-center gap-1 text-xs tracking-wider uppercase">
          <button
            type="button"
            onClick={() => onTabChange("clienti")}
            className={`px-3 py-1.5 transition-colors duration-150 border ${
              activeTab === "clienti"
                ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950 font-semibold"
                : "border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
            }`}
          >
            [01] Anagrafica Clienti
          </button>
          <button
            type="button"
            onClick={() => onTabChange("preventivi")}
            className={`px-3 py-1.5 transition-colors duration-150 border ${
              activeTab === "preventivi"
                ? "border-neutral-900 bg-neutral-900 text-white dark:border-neutral-100 dark:bg-neutral-100 dark:text-neutral-950 font-semibold"
                : "border-transparent text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100"
            }`}
          >
            [02] Registro Preventivi
          </button>
        </nav>

        {/* Live Index Status */}
        <div className="hidden lg:flex items-center gap-4 text-[11px] text-neutral-500 uppercase tracking-widest tabular-nums">
          <span>INDICE: {String(recordCount).padStart(2, "0")} RECORD</span>
          <span className="inline-block w-1.5 h-1.5 bg-neutral-900 dark:bg-neutral-100" />
          <span>STATO: ATTIVO</span>
        </div>
      </div>
    </header>
  );
}
