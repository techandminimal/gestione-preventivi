"use client";

import React, { useState } from "react";
import { AppSidebar } from "./app-sidebar";
import { CustomerView } from "@/components/customers/customer-view";
import { PreventivoView } from "@/components/preventivi/preventivo-view";
import { FinancialView } from "@/components/analytics/financial-view";

export function DashboardView() {
  const [activeTab, setActiveTab] = useState<"clienti" | "preventivi" | "analytics">("clienti");
  const [customerCount, setCustomerCount] = useState(0);
  const [preventivoCount, setPreventivoCount] = useState(0);

  return (
    <div className="min-h-screen bg-[#f7f7f5] flex flex-col lg:flex-row font-sans text-[#20211f]">
      <AppSidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        customerCount={customerCount}
        preventivoCount={preventivoCount}
      />

      {/* Main Content Area */}
      <main className="flex-1 p-3 sm:p-8 lg:px-12 lg:py-10 max-w-[1480px] mx-auto w-full">
        {activeTab === "clienti" && (
          <CustomerView onCountChange={setCustomerCount} />
        )}
        {activeTab === "preventivi" && (
          <PreventivoView onCountChange={setPreventivoCount} />
        )}
        {activeTab === "analytics" && <FinancialView />}
      </main>
    </div>
  );
}
