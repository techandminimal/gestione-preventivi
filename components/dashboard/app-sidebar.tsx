"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  FileText,
  CalendarDays,
  Tags,
  TrendingUp,
  Settings,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { signOut, useSession } from "@/lib/auth-client";
import { canAccessSection, normalizeRole } from "@/lib/permissions";
import { cn } from "@/lib/utils";
import type { AppSidebarProps } from "@/types/components";

export function AppSidebar({
  activeTab,
  onTabChange,
  customerCount,
  preventivoCount,
  appointmentCount = 0,
}: AppSidebarProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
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
    { id: "clienti", label: "Clienti", icon: Users, count: customerCount },
    { id: "preventivi", label: "Preventivi", icon: FileText, count: preventivoCount },
    { id: "calendario", label: "Calendario", icon: CalendarDays, count: appointmentCount },
    { id: "listino", label: "Listino Prezzi", icon: Tags, count: 0 },
    { id: "analytics", label: "Fatturato", icon: TrendingUp, count: 0 },
    { id: "settings", label: "Impostazioni", icon: Settings, count: 0 },
  ] as const;

  const visibleNavItems = navItems.filter((item) =>
    canAccessSection(userRole, item.id)
  );

  return (
    <aside className="relative sticky top-0 z-30 w-full lg:w-64 lg:h-screen lg:overflow-y-auto flex flex-col shrink-0 bg-[#0B1022]/90 backdrop-blur-xl text-[var(--text-primary)] border-b lg:border-b-0 lg:border-r border-[var(--border)]">
      {/* Brand Header */}
      <div className="px-5 py-5 flex items-center justify-between border-b border-[var(--border)]">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl border border-[#7C9CF5]/35 bg-[#4F7FEA]/20 flex items-center justify-center shadow-[0_0_20px_rgba(79,127,234,0.28)]">
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M12 3L4 20H8.5L12 12.2L15.5 20H20L12 3Z"
                fill="url(#tmBrandGrad)"
              />
              <defs>
                <linearGradient
                  id="tmBrandGrad"
                  x1="4"
                  y1="3"
                  x2="20"
                  y2="20"
                  gradientUnits="userSpaceOnUse"
                >
                  <stop stopColor="#93B4FF" />
                  <stop offset="1" stopColor="#4F7FEA" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <div>
            <h1 className="text-sm font-semibold text-[var(--text-primary)] tracking-tight">
              Tech&amp;Minimal
            </h1>
            <p className="text-[11px] font-medium text-[var(--text-muted)] leading-tight">
              Gestione Preventivi
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="lg:hidden text-xs px-2.5 py-1 border border-[var(--border)] bg-[var(--surface)] rounded-lg text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] transition-colors"
        >
          Esci
        </button>
        <button
          type="button"
          onClick={() => setIsMobileMenuOpen((open) => !open)}
          aria-label={isMobileMenuOpen ? "Chiudi menu" : "Apri menu"}
          aria-expanded={isMobileMenuOpen}
          className="lg:hidden rounded-lg border border-[var(--border)] bg-[var(--surface)] p-2 text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] transition-colors"
        >
          {isMobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Navigation */}
      <nav
        aria-label="Navigazione principale"
        className={cn(
          "lg:static lg:flex-1 lg:overflow-visible lg:block items-stretch gap-1 px-3 py-2 lg:px-3.5 lg:py-3 lg:space-y-1",
          "absolute left-0 right-0 top-full border-b border-[var(--border)] bg-[#0B1022]/[.98] shadow-xl backdrop-blur-xl lg:border-0 lg:bg-transparent lg:shadow-none",
          isMobileMenuOpen ? "flex flex-col" : "hidden lg:block"
        )}
      >
        <div className="hidden lg:block px-3 pt-2 pb-1.5 text-[10px] font-semibold tracking-[.16em] text-[var(--text-muted)] uppercase">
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
              onClick={() => {
                onTabChange(item.id);
                setIsMobileMenuOpen(false);
              }}
              className={cn(
                "group flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs lg:text-[13px] font-medium transition-all duration-150 ease-out cursor-pointer shrink-0 whitespace-nowrap lg:w-full",
                isActive
                  ? "bg-[var(--surface-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)] shadow-[0_6px_20px_rgba(0,0,0,0.22)]"
                  : "text-[var(--text-muted)] border border-transparent hover:bg-[var(--surface)] hover:text-[var(--text-primary)]"
              )}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={cn(
                    "w-4 h-4 shrink-0 transition-colors",
                    isActive
                      ? "text-[#93B4FF]"
                      : "text-[var(--text-muted)] group-hover:text-[var(--text-primary)]"
                  )}
                  strokeWidth={1.5}
                />
                <span className="truncate">{item.label}</span>
              </div>
              {item.count > 0 && (
                <span
                  className={cn(
                    "text-[11px] px-2 py-0.5 rounded-full tabular-nums font-semibold",
                    isActive
                      ? "bg-[#4F7FEA] text-white shadow-[0_2px_10px_rgba(79,127,234,0.4)]"
                      : "bg-white/[0.06] text-[var(--text-muted)] group-hover:text-[var(--text-primary)]"
                  )}
                >
                  {item.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* User profile footer */}
      <div className="hidden lg:block p-4 border-t border-[var(--border)] bg-white/[0.02]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="h-8 w-8 rounded-full bg-gradient-to-br from-[#4F7FEA] to-[#3B2A8F] text-white flex items-center justify-center font-semibold text-xs shrink-0 ring-1 ring-white/20">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[var(--text-primary)] truncate">
                {userName}
              </p>
              <p className="text-[10px] font-medium text-[var(--text-muted)] truncate">
                {userEmail}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            title="Esci"
            aria-label="Esci"
            className="p-1.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-elevated)] rounded-lg transition-colors"
          >
            <LogOut className="w-4 h-4" strokeWidth={1.6} />
          </button>
        </div>
      </div>
    </aside>
  );
}
