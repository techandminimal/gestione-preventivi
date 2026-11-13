"use client";

import React, { useState } from "react";
import { AppSidebar } from "./app-sidebar";
import { CustomerView } from "@/components/customers/customer-view";
import { PreventivoView } from "@/components/preventivi/preventivo-view";

export function DashboardView() {
  const [activeTab, setActiveTab] = useState<"clienti" | "preventivi">("clienti");
  const [customerCount, setCustomerCount] = useState(0);
  const [preventivoCount, setPreventivoCount] = useState(0);

  return (
    <div className="min-h-screen bg-slate-50/70 flex flex-col lg:flex-row font-sans text-slate-900">
      {/* Professional Sidebar */}
      <AppSidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        customerCount={customerCount}
        preventivoCount={preventivoCount}
      />

      {/* Main Content Area */}
      <main className="flex-1 p-5 sm:p-8 lg:p-10 max-w-7xl mx-auto w-full">
        {activeTab === "clienti" ? (
          <CustomerView onCountChange={setCustomerCount} />
        ) : (
          <PreventivoView onCountChange={setPreventivoCount} />
        )}
      </main>
    </div>
  );
}
