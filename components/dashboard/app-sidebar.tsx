"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "@/lib/auth-client";
import { IconBuilding, IconUsers, IconFileText, IconChartBar } from "@/components/ui/icons";
import type { AppSidebarProps } from "@/types/components";

export function AppSidebar({
  activeTab,
  onTabChange,
  customerCount,
  preventivoCount,
}: AppSidebarProps) {
  const router = useRouter();
  const { data: session } = useSession();

  const userName = session?.user?.name || "Tech&Minimal Team";
  const userEmail = session?.user?.email || "info@techandminimal.it";
  const initials =
    userName
      .split(" ")
      .map((part) => part[0])
      .filter(Boolean)
      .slice(0, 2)
      .join("")
      .toUpperCase() || "TM";

  const handleLogout = async () => {
    await signOut();
    router.replace("/login");
    router.refresh();
  };

  return (
    <aside className="w-full lg:w-64 flex flex-col shrink-0 border-b lg:border-b-0 lg:border-r">
      {/* Brand Header */}
      <div className="px-4 py-3 lg:px-5 lg:py-5 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="hidden lg:flex h-9 w-9 rounded-md border border-[#b89b68]/50 bg-[#b89b68]/10 items-center justify-center text-[#d0b989]">
            <IconBuilding className="w-[18px] h-[18px]" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-white tracking-tight">
              Tech&amp;Minimal
            </h1>
            <p className="hidden lg:block text-[10px] tracking-wide text-slate-400 mt-1">
              STUDIO DIGITALE · ITALIA
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="lg:hidden text-xs px-2.5 py-1 border border-white/15 rounded-md text-slate-200 hover:bg-white/10 transition-colors"
        >
          Esci
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Navigazione principale" className="flex-1 flex lg:block items-stretch gap-1 px-2 py-1.5 lg:p-4 lg:space-y-1">
        <div className="hidden lg:block px-3 py-2 text-[10px] font-medium tracking-[.16em] text-slate-500 uppercase">
          Area di lavoro
        </div>

        <button
          type="button"
          aria-current={activeTab === "clienti" ? "page" : undefined}
          onClick={() => onTabChange("clienti")}
          className={`flex-1 lg:w-full flex items-center justify-center lg:justify-between gap-1 lg:gap-0 px-2 lg:px-3.5 py-2 lg:py-2.5 rounded-md lg:rounded-lg text-[11px] lg:text-sm font-medium transition-colors cursor-pointer ${
            activeTab === "clienti"
              ? "bg-white text-slate-950 shadow-sm"
              : "text-slate-300 hover:bg-white/8 hover:text-white"
          }`}
        >
          <div className="flex items-center gap-1.5 lg:gap-3">
            <IconUsers className="w-4 h-4 shrink-0" />
            <span>Clienti</span>
          </div>
          <span
            className={`hidden lg:inline text-xs px-2 py-0.5 rounded-full tabular-nums ${
              activeTab === "clienti"
                ? "bg-slate-100 text-slate-700"
                : "bg-white/10 text-slate-300"
            }`}
          >
            {customerCount}
          </span>
        </button>

        <button
          type="button"
          aria-current={activeTab === "preventivi" ? "page" : undefined}
          onClick={() => onTabChange("preventivi")}
          className={`flex-1 lg:w-full flex items-center justify-center lg:justify-between gap-1 lg:gap-0 px-2 lg:px-3.5 py-2 lg:py-2.5 rounded-md lg:rounded-lg text-[11px] lg:text-sm font-medium transition-colors cursor-pointer ${
            activeTab === "preventivi"
              ? "bg-white text-slate-950 shadow-sm"
              : "text-slate-300 hover:bg-white/8 hover:text-white"
          }`}
        >
          <div className="flex items-center gap-1.5 lg:gap-3">
            <IconFileText className="w-4 h-4 shrink-0" />
            <span>Preventivi</span>
          </div>
          <span
            className={`hidden lg:inline text-xs px-2 py-0.5 rounded-full tabular-nums ${
              activeTab === "preventivi"
                ? "bg-slate-100 text-slate-700"
                : "bg-white/10 text-slate-300"
            }`}
          >
            {preventivoCount}
          </span>
        </button>

        <button
          type="button"
          aria-current={activeTab === "analytics" ? "page" : undefined}
          onClick={() => onTabChange("analytics")}
          className={`flex-1 lg:w-full flex items-center justify-center lg:justify-between gap-1.5 lg:gap-0 px-2 lg:px-3.5 py-2 lg:py-2.5 rounded-md lg:rounded-lg text-[11px] lg:text-sm font-medium transition-colors cursor-pointer ${
            activeTab === "analytics"
              ? "bg-white text-slate-950 shadow-sm"
              : "text-slate-300 hover:bg-white/8 hover:text-white"
          }`}
        >
          <div className="flex items-center gap-1.5 lg:gap-3">
            <IconChartBar className="w-4 h-4 shrink-0" />
            <span>Fatturato</span>
          </div>
        </button>
      </nav>

      {/* User / Agency Profile in Footer */}
      <div className="hidden lg:block p-4 border-t border-white/10 mt-auto space-y-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-white/10 text-white flex items-center justify-center font-semibold text-xs shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-white truncate">
              {userName}
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              {userEmail}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full text-xs font-medium px-3 py-2 border border-white/10 rounded-md text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
        >
          Esci dall&apos;account
        </button>
      </div>
    </aside>
  );
}
