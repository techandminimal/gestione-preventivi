"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { signOut, useSession } from "@/lib/auth-client";
import { IconBuilding, IconUsers, IconFileText, IconChartBar } from "@/components/ui/icons";

interface AppSidebarProps {
  activeTab: "clienti" | "preventivi" | "analytics";
  onTabChange: (tab: "clienti" | "preventivi" | "analytics") => void;
  customerCount: number;
  preventivoCount: number;
}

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
    <aside className="w-full lg:w-60 bg-white text-[#20211f] flex flex-col shrink-0 border-b lg:border-b-0 lg:border-r border-[#e5e5e0]">
      {/* Brand Header */}
      <div className="px-4 py-3 lg:p-6 border-b border-[#e5e5e0] flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="hidden lg:flex h-9 w-9 rounded-md bg-[#355b4c] items-center justify-center text-white">
            <IconBuilding className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-[#20211f] tracking-tight">
              Tech&amp;Minimal
            </h1>
            <p className="hidden lg:block text-[11px] text-[#74766f]">
              Software &amp; Automazioni PMI
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="lg:hidden text-xs px-2.5 py-1 border border-[#dedfd9] rounded-md text-[#4e514b] hover:bg-[#f5f5f2] transition-colors cursor-pointer"
        >
          Esci
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 flex lg:block items-stretch gap-1 px-2 py-1.5 lg:p-4 lg:space-y-1">
        <div className="hidden lg:block px-3 py-2 text-[10px] font-medium tracking-wider text-[#85877f] uppercase">
          Menu
        </div>

        <button
          type="button"
          onClick={() => onTabChange("clienti")}
          className={`flex-1 lg:w-full flex items-center justify-center lg:justify-between gap-1 lg:gap-0 px-2 lg:px-3.5 py-2 lg:py-2.5 rounded-md lg:rounded-lg text-[11px] lg:text-sm font-medium transition-colors cursor-pointer ${
            activeTab === "clienti"
              ? "bg-[#edf2ee] text-[#294b3e]"
              : "text-[#5d605a] hover:bg-[#f5f5f2] hover:text-[#20211f]"
          }`}
        >
          <div className="flex items-center gap-1.5 lg:gap-3">
            <IconUsers className="w-4 h-4 shrink-0" />
            <span>Clienti</span>
          </div>
          <span
            className={`hidden lg:inline text-xs px-2 py-0.5 rounded-full tabular-nums ${
              activeTab === "clienti"
                ? "bg-white text-[#355b4c]"
                : "bg-[#f1f1ed] text-[#74766f]"
            }`}
          >
            {customerCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange("preventivi")}
          className={`flex-1 lg:w-full flex items-center justify-center lg:justify-between gap-1 lg:gap-0 px-2 lg:px-3.5 py-2 lg:py-2.5 rounded-md lg:rounded-lg text-[11px] lg:text-sm font-medium transition-colors cursor-pointer ${
            activeTab === "preventivi"
              ? "bg-[#edf2ee] text-[#294b3e]"
              : "text-[#5d605a] hover:bg-[#f5f5f2] hover:text-[#20211f]"
          }`}
        >
          <div className="flex items-center gap-1.5 lg:gap-3">
            <IconFileText className="w-4 h-4 shrink-0" />
            <span>Preventivi</span>
          </div>
          <span
            className={`hidden lg:inline text-xs px-2 py-0.5 rounded-full tabular-nums ${
              activeTab === "preventivi"
                ? "bg-white text-[#355b4c]"
                : "bg-[#f1f1ed] text-[#74766f]"
            }`}
          >
            {preventivoCount}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onTabChange("analytics")}
          className={`flex-1 lg:w-full flex items-center justify-center lg:justify-between gap-1.5 lg:gap-0 px-2 lg:px-3.5 py-2 lg:py-2.5 rounded-md lg:rounded-lg text-[11px] lg:text-sm font-medium transition-colors cursor-pointer ${
            activeTab === "analytics"
              ? "bg-[#edf2ee] text-[#294b3e]"
              : "text-[#5d605a] hover:bg-[#f5f5f2] hover:text-[#20211f]"
          }`}
        >
          <div className="flex items-center gap-1.5 lg:gap-3">
            <IconChartBar className="w-4 h-4 shrink-0" />
            <span>Fatturato</span>
          </div>
        </button>
      </nav>

      {/* User / Agency Profile in Footer */}
      <div className="hidden lg:block p-4 border-t border-[#e5e5e0] mt-auto space-y-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-[#edf2ee] text-[#355b4c] flex items-center justify-center font-semibold text-xs shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-[#20211f] truncate">
              {userName}
            </p>
            <p className="text-[11px] text-[#74766f] truncate">
              {userEmail}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full text-xs font-medium px-3 py-1.5 border border-[#dedfd9] rounded-md text-[#4e514b] hover:bg-[#f5f5f2] hover:text-[#20211f] transition-colors cursor-pointer"
        >
          Esci dall&apos;account
        </button>
      </div>
    </aside>
  );
}
