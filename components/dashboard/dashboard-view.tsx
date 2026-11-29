"use client";

import React, { useState } from "react";
import { AppSidebar } from "./app-sidebar";
import { CustomerView } from "@/components/customers/customer-view";
import { PreventivoView } from "@/components/preventivi/preventivo-view";
import { CommessaView } from "@/components/commesse/commessa-view";
import { QuoteRequestView } from "@/components/requests/quote-request-view";
import { CalendarView } from "@/components/calendar/calendar-view";
import { FinancialView } from "@/components/analytics/financial-view";
import { useCustomers } from "@/hooks/queries/use-customers";
import { usePreventivi } from "@/hooks/queries/use-preventivi";
import { useCommesse } from "@/hooks/queries/use-commesse";
import { useQuoteRequests } from "@/hooks/queries/use-quote-requests";
import { useAppointments } from "@/hooks/queries/use-appointments";

export function DashboardView() {
  const [activeTab, setActiveTab] = useState<"clienti" | "preventivi" | "commesse" | "richieste" | "calendario" | "analytics">("clienti");

  // Fetch diretto dei conteggi per aggiornare subito i badge nella sidebar
  const customersQuery = useCustomers();
  const preventiviQuery = usePreventivi();
  const commesseQuery = useCommesse();
  const requestsQuery = useQuoteRequests({ status: "open" });
  const appointmentsQuery = useAppointments();

  const customerCount = customersQuery.data?.length ?? 0;
  const preventivoCount = preventiviQuery.data?.length ?? 0;
  const commessaCount = commesseQuery.data?.length ?? 0;
  const requestCount = requestsQuery.data?.length ?? 0;
  const appointmentCount = appointmentsQuery.data?.length ?? 0;

  return (
    <div className="app-shell min-h-screen flex flex-col lg:flex-row bg-[#f2f4f7]">
      <AppSidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        customerCount={customerCount}
        preventivoCount={preventivoCount}
        commessaCount={commessaCount}
        requestCount={requestCount}
        appointmentCount={appointmentCount}
      />

      <div className="flex-1 min-w-0">
        <main className="app-main">
          {activeTab === "clienti" && <CustomerView />}
          {activeTab === "preventivi" && <PreventivoView />}
          {activeTab === "commesse" && <CommessaView />}
          {activeTab === "richieste" && <QuoteRequestView />}
          {activeTab === "calendario" && <CalendarView />}
          {activeTab === "analytics" && <FinancialView />}
        </main>
      </div>
    </div>
  );
}
