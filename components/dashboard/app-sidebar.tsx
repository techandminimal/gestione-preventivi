"use client";

import React from "react";
import { IconBuilding, IconUsers, IconFileText } from "@/components/ui/icons";

interface AppSidebarProps {
  activeTab: "clienti" | "preventivi";
  onTabChange: (tab: "clienti" | "preventivi") => void;
  customerCount: number;
  preventivoCount: number;
}

export function AppSidebar({
  activeTab,
  onTabChange,
  customerCount,
  preventivoCount,
}: AppSidebarProps) {
  return (
    <aside className="w-full lg:w-64 bg-slate-900 text-slate-100 flex flex-col shrink-0 border-r border-slate-800">
      {/* Brand Header */}
      <div className="p-6 border-b border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-xs">
            <IconBuilding className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-white tracking-tight">
              Studio Tributario
            </h1>
            <p className="text-[11px] text-slate-400">
              Gestione Preventivi & Clienti
            </p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1.5">
        <div className="px-3 py-2 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
          Menu Principale
        </div>

        <button
          type="button"
          onClick={() => onTabChange("clienti")}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
            activeTab === "clienti"
              ? "bg-blue-600 text-white shadow-xs"
              : "text-slate-300 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <div className="flex items-center gap-3">
            <IconUsers className="w-4 h-4" />
            <span>Anagrafica Clienti</span>
          </div>
          <span
            className={`text-xs px-2 py-0.5 rounded-full tabular-nums ${
              activeTab === "clienti"
                ? "bg-blue-700 text-blue-100"
                : "bg-slate-800 text-slate-400"
            }`}
          >
            {customerCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange("preventivi")}
          className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
            activeTab === "preventivi"
              ? "bg-blue-600 text-white shadow-xs"
              : "text-slate-300 hover:bg-slate-800 hover:text-white"
          }`}
        >
          <div className="flex items-center gap-3">
            <IconFileText className="w-4 h-4" />
            <span>Preventivi Emessi</span>
          </div>
          <span
            className={`text-xs px-2 py-0.5 rounded-full tabular-nums ${
              activeTab === "preventivi"
                ? "bg-blue-700 text-blue-100"
                : "bg-slate-800 text-slate-400"
            }`}
          >
            {preventivoCount}
          </span>
        </button>
      </nav>

      {/* User / Studio Profile in Footer */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/40">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-slate-700 text-slate-200 flex items-center justify-center font-semibold text-xs border border-slate-600">
            AM
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">
              Dott. A. Marino
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              Commercialista
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
