"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "@/lib/auth-client";
import { canAccessSection, normalizeRole } from "@/lib/permissions";
import {
  IconBuilding,
  IconUsers,
  IconFileText,
  IconChartBar,
  IconCalendar,
} from "@/components/ui/icons";
import type { AppSidebarProps } from "@/types/components";

export function AppSidebar({
  activeTab,
  onTabChange,
  customerCount,
  preventivoCount,
  appointmentCount = 0,
}: AppSidebarProps) {
  const router = useRouter();
  const { data: session } = useSession();

  const userName = session?.user?.name || "Tech&Minimal Team";
  const userEmail = session?.user?.email || "info@techandminimal.it";
  const userRole = normalizeRole(
    (session?.user as { role?: string | null } | undefined)?.role
  );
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

  const navItems = [
    { id: "clienti", label: "Clienti", icon: IconUsers, count: customerCount },
    { id: "preventivi", label: "Preventivi", icon: IconFileText, count: preventivoCount },
    { id: "calendario", label: "Calendario", icon: IconCalendar, count: appointmentCount },
    { id: "listino", label: "Listino Prezzi", icon: IconFileText, count: 0 },
    { id: "analytics", label: "Fatturato", icon: IconChartBar, count: 0 },
    { id: "settings", label: "Impostazioni", icon: IconBuilding, count: 0 },
  ] as const;

  const visibleNavItems = navItems.filter((item) =>
    canAccessSection(userRole, item.id)
  );

  return (
    <aside className="w-full lg:w-64 flex flex-col shrink-0 bg-[#0a192f] text-slate-200 border-b lg:border-b-0 lg:border-r border-[#1d3861]">
      {/* Brand Header */}
      <div className="px-5 py-5 flex items-center justify-between border-b border-[#1d3861]">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-md border border-[#3b82f6]/50 bg-[#3b82f6]/15 flex items-center justify-center text-[#93c5fd]">
            <IconBuilding className="w-[18px] h-[18px]" />
          </div>
          <div>
            <h1 className="text-sm font-bold text-white tracking-tight">
              Tech&amp;Minimal
            </h1>
            <p className="text-[10px] font-medium text-[#93b4dc] leading-tight">
              Gestione Preventivi
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="lg:hidden text-xs px-2.5 py-1 border border-[#254675] rounded-lg text-slate-200 hover:bg-[#152e54] transition-colors"
        >
          Esci
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Navigazione principale" className="flex-1 overflow-x-auto lg:overflow-visible flex lg:block items-stretch gap-1 px-3 py-2 lg:px-3.5 lg:py-3 lg:space-y-1">
        <div className="hidden lg:block px-3 pt-2 pb-1.5 text-[10px] font-bold tracking-[.16em] text-[#7fa3cf] uppercase">
          Menu
        </div>

        {visibleNavItems.map((item) => {
          const isActive = activeTab === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={isActive ? "page" : undefined}
              onClick={() => onTabChange(item.id)}
              className={`group flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-xs lg:text-[13px] font-medium transition-all duration-150 cursor-pointer shrink-0 whitespace-nowrap lg:w-full ${
                isActive
                  ? "bg-[#153e75] text-white shadow-sm border-l-4 border-[#3b82f6]"
                  : "text-[#a9c0c5] hover:bg-[#0d3048] hover:text-[#f4fbfa]"
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    isActive ? "text-[#93c5fd]" : "text-[#76949d] group-hover:text-white"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </div>
              {item.count > 0 && (
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full tabular-nums font-semibold ${
                    isActive
                      ? "bg-[#3b82f6] text-white"
                      : "bg-[#244b61] text-[#a9c0c5] group-hover:text-white"
                  }`}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* User profile footer */}
      <div className="hidden lg:block p-4 border-t border-[#1d3861] bg-[#081426]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-full bg-[#3b82f6] text-white flex items-center justify-center font-bold text-xs shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">
                {userName}
              </p>
              <p className="text-[10px] font-medium text-[#8fb2de] truncate">
                {userEmail}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Esci"
            className="p-1.5 text-[#8fb2de] hover:text-white hover:bg-[#132a4d] rounded-lg transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
          </button>
        </div>
      </div>
    </aside>
  );
}
