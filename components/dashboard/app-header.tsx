"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { signOut } from "@/lib/auth-client";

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
  const router = useRouter();
  return (
    <header className="border-b border-[#e5e5e0] bg-white sticky top-0 z-30">
      <div className="max-w-[1520px] mx-auto px-4 sm:px-8 py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Masthead Title */}
        <div className="flex items-baseline gap-4">
          <span className="text-xs tracking-wide uppercase font-semibold text-[#20211f]">
            SISTEMA GESTIONE PREVENTIVI
          </span>
          <span className="text-[11px] text-[#85877f] hidden sm:inline">
            Registro commerciale
          </span>
        </div>

        {/* Architectural Navigation Tabs */}
        <nav className="flex items-center gap-1 text-xs">
          <button
            type="button"
            onClick={() => onTabChange("clienti")}
            className={`px-3 py-1.5 transition-colors duration-150 border ${
              activeTab === "clienti"
                ? "border-[#355b4c] bg-[#355b4c] text-white font-medium"
                : "border-transparent text-[#5d605a] hover:bg-[#f5f5f2] hover:text-[#20211f]"
            }`}
          >
            Clienti
          </button>
          <button
            type="button"
            onClick={() => onTabChange("preventivi")}
            className={`px-3 py-1.5 transition-colors duration-150 border ${
              activeTab === "preventivi"
                ? "border-[#355b4c] bg-[#355b4c] text-white font-medium"
                : "border-transparent text-[#5d605a] hover:bg-[#f5f5f2] hover:text-[#20211f]"
            }`}
          >
            Registro Preventivi
          </button>
        </nav>

        {/* Live Index Status */}
        <div className="hidden lg:flex items-center gap-3 text-[11px] text-[#74766f] tabular-nums">
          <span>INDICE: {String(recordCount).padStart(2, "0")} RECORD</span>
          <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#648271]" />
          <span>STATO: ATTIVO</span>
        </div>

        <button
          type="button"
          onClick={async () => {
            await signOut();
            router.replace("/login");
            router.refresh();
          }}
          className="text-xs px-3 py-1.5 border border-[#dedfd9] rounded-md text-[#4e514b] hover:bg-[#f5f5f2] transition-colors"
        >
          Esci
        </button>
      </div>
    </header>
  );
}
