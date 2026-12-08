"use client";

import React, { useState } from "react";
import { AppSidebar } from "./app-sidebar";
import { CustomerView } from "@/components/customers/customer-view";
import { PreventivoView } from "@/components/preventivi/preventivo-view";
import { CalendarView } from "@/components/calendar/calendar-view";
import { FinancialView } from "@/components/analytics/financial-view";
import { PriceListView } from "@/components/price-list/price-list-view";
import { SettingsView } from "@/components/settings/settings-view";
import { TodayOverview } from "./today-overview";
import { useCustomers } from "@/hooks/queries/use-customers";
import { usePreventivi } from "@/hooks/queries/use-preventivi";
import { useAppointments } from "@/hooks/queries/use-appointments";
import { useSession } from "@/lib/auth-client";
import { canAccessSection, normalizeRole } from "@/lib/permissions";

export function DashboardView() {
  const { data: session } = useSession();
  const userRole = normalizeRole(
    (session?.user as { role?: string | null } | undefined)?.role
  );
  const [activeTab, setActiveTab] = useState<
    "clienti" | "preventivi" | "calendario" | "listino" | "analytics" | "settings"
  >("clienti");
  const [selectedPreventivoId, setSelectedPreventivoId] = useState<number | null>(
    null
  );

  const effectiveTab = canAccessSection(userRole, activeTab)
    ? activeTab
    : userRole === "technician"
      ? "calendario"
      : "clienti";

  // Fetch diretto dei conteggi per aggiornare subito i badge nella sidebar
  const customersQuery = useCustomers();
  const preventiviQuery = usePreventivi();
  const appointmentsQuery = useAppointments();

  const customerCount = customersQuery.data?.length ?? 0;
  const preventivoCount = preventiviQuery.data?.length ?? 0;
  const appointmentCount = appointmentsQuery.data?.length ?? 0;

  return (
    <div className="app-shell min-h-screen flex flex-col lg:flex-row">
      <AppSidebar
        activeTab={effectiveTab}
        onTabChange={setActiveTab}
        customerCount={customerCount}
        preventivoCount={preventivoCount}
        appointmentCount={appointmentCount}
      />

      <div className="flex-1 min-w-0">
        <main className="app-main">
          {effectiveTab === "clienti" && (
            <>
              <TodayOverview
                preventivi={preventiviQuery.data ?? []}
                appointments={appointmentsQuery.data ?? []}
                onNavigate={setActiveTab}
                onOpenPreventivo={(id) => {
                  setSelectedPreventivoId(id);
                  setActiveTab("preventivi");
                }}
              />
              <CustomerView />
            </>
          )}
          {effectiveTab === "preventivi" && (
            <PreventivoView
              initialPreventivoId={selectedPreventivoId}
              onClearInitialPreventivo={() => setSelectedPreventivoId(null)}
            />
          )}
          {effectiveTab === "calendario" && <CalendarView />}
          {effectiveTab === "listino" && <PriceListView />}
          {effectiveTab === "analytics" && <FinancialView />}
          {effectiveTab === "settings" && <SettingsView />}
        </main>
      </div>
    </div>
  );
}
