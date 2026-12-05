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
  IconBriefcase,
  IconCalendar,
} from "@/components/ui/icons";
import type { AppSidebarProps } from "@/types/components";

export function AppSidebar({
  activeTab,
  onTabChange,
  customerCount,
  preventivoCount,
  commessaCount = 0,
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
    { id: "commesse", label: "Commesse", icon: IconBriefcase, count: commessaCount },
    { id: "calendario", label: "Calendario", icon: IconCalendar, count: appointmentCount },
    { id: "listino", label: "Listino Prezzi", icon: IconFileText, count: 0 },
    { id: "analytics", label: "Fatturato", icon: IconChartBar, count: 0 },
    { id: "settings", label: "Impostazioni", icon: IconBuilding, count: 0 },
  ] as const;

  const visibleNavItems = navItems.filter((item) =>
    canAccessSection(userRole, item.id)
  );

  return (
    <aside className="w-full lg:w-64 flex flex-col shrink-0 bg-[#111317] text-[#94969c] border-b lg:border-b-0 lg:border-r border-[#232731]">
      {/* Brand Header */}
      <div className="px-5 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-md border border-[#b89b68]/50 bg-[#b89b68]/10 flex items-center justify-center text-[#d0b989]">
            <IconBuilding className="w-[18px] h-[18px]" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-white tracking-tight">
              Tech&amp;Minimal
            </h1>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="lg:hidden text-xs px-2.5 py-1 border border-[#232731] rounded-full text-slate-300 hover:bg-white/10 transition-colors"
        >
          Esci
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Navigazione principale" className="flex-1 overflow-x-auto lg:overflow-visible flex lg:block items-stretch gap-1 px-3 py-2 lg:px-4 lg:space-y-1.5">
        <div className="hidden lg:block px-3 pt-3 pb-1.5 text-[10px] font-bold tracking-[.18em] text-[#636773] uppercase">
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
              className={`group flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs lg:text-[13px] font-medium transition-all duration-200 cursor-pointer w-full ${
                isActive
                  ? "bg-[#1f232b] text-white shadow-sm border-l-4 border-[#b89b68]"
                  : "text-[#94969c] hover:bg-[#181a20] hover:text-[#f8f9fa]"
              }`}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={`w-4 h-4 shrink-0 transition-colors ${
                    isActive ? "text-[#d0b989]" : "text-[#717684] group-hover:text-white"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </div>
              {item.count > 0 && (
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full tabular-nums font-semibold ${
                    isActive
                      ? "bg-[#b89b68] text-[#11141a]"
                      : "bg-[#232731] text-[#94969c] group-hover:text-white"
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
      <div className="hidden lg:block p-4 border-t border-[#232731] bg-[#111317]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-full bg-[#b89b68] text-[#11141a] flex items-center justify-center font-bold text-xs shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">
                {userName}
              </p>
              <p className="text-[10px] text-[#717684] truncate">
                {userEmail}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Esci"
            className="p-1.5 text-[#717684] hover:text-white hover:bg-[#1f232b] rounded-lg transition-colors"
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
