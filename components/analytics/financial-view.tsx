"use client";

import React from "react";
import { usePreventivi } from "@/hooks/queries/use-preventivi";
import { QueryResult } from "@/components/query-state/query-result";
import { StatCard } from "@/components/dashboard/stat-card";
import {
  IconTrendingUp,
  IconCheckCircle,
  IconClock,
  IconChartBar,
} from "@/components/ui/icons";

export function FinancialView() {
  const preventiviQuery = usePreventivi();
  const preventivi = preventiviQuery.data || [];

  // -------------------------------------------------------------
  // Financial Calculations for Infissi & Serramenti Showroom
  // -------------------------------------------------------------
  const acceptedQuotes = preventivi.filter((p) => p.status === "accepted");
  const pendingQuotes = preventivi.filter(
    (p) => p.status === "sent" || p.status === "draft"
  );
  const rejectedQuotes = preventivi.filter((p) => p.status === "rejected");

  // Total Revenue from accepted orders
  const totalRevenue = acceptedQuotes.reduce(
    (acc, p) => acc + (parseFloat(p.totalAmount || "0") || 0),
    0
  );

  // Total Posa in opera from accepted orders
  const totalPosaRevenue = acceptedQuotes.reduce(
    (acc, p) => acc + (parseFloat(p.installationFee || "0") || 0),
    0
  );

  // Average Ticket (€ per commessa)
  const averageTicket =
    acceptedQuotes.length > 0 ? totalRevenue / acceptedQuotes.length : 0;

  // Pipeline in negotiation (Potential total volume from pending quotes)
  const pipelineValue = pendingQuotes.reduce(
    (acc, p) => acc + (parseFloat(p.totalAmount || "0") || 0),
    0
  );

  // Win Rate (%)
  const decidedQuotes = acceptedQuotes.length + rejectedQuotes.length;
  const winRate =
    decidedQuotes > 0
      ? Math.round((acceptedQuotes.length / decidedQuotes) * 100)
      : preventivi.length > 0
      ? Math.round((acceptedQuotes.length / preventivi.length) * 100)
      : 0;

  // -------------------------------------------------------------
  // Grouping by Month (Monthly Earnings Breakdown)
  // -------------------------------------------------------------
  interface MonthBucket {
    key: string;
    monthName: string;
    year: number;
    totalQuotes: number;
    acceptedQuotes: number;
    fornituraRevenue: number;
    posaRevenue: number;
    totalVolume: number;
  }

  const monthlyBucketsMap = new Map<string, MonthBucket>();

  preventivi.forEach((p) => {
    const date = p.createdAt ? new Date(p.createdAt) : new Date();
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
    const monthName = date.toLocaleDateString("it-IT", {
      month: "long",
      year: "numeric",
    });

    let bucket = monthlyBucketsMap.get(key);
    if (!bucket) {
      bucket = {
        key,
        monthName: monthName.charAt(0).toUpperCase() + monthName.slice(1),
        year: date.getFullYear(),
        totalQuotes: 0,
        acceptedQuotes: 0,
        fornituraRevenue: 0,
        posaRevenue: 0,
        totalVolume: 0,
      };
      monthlyBucketsMap.set(key, bucket);
    }

    bucket.totalQuotes += 1;
    const fornitura = parseFloat(p.setupFee || p.totalAmount || "0") || 0;
    const posa = parseFloat(p.installationFee || "0") || 0;
    const tot = parseFloat(p.totalAmount || "0") || fornitura + posa;
    bucket.totalVolume += tot;

    if (p.status === "accepted") {
      bucket.acceptedQuotes += 1;
      bucket.fornituraRevenue += fornitura;
      bucket.posaRevenue += posa;
    }
  });

  const monthlyBuckets = Array.from(monthlyBucketsMap.values()).sort((a, b) =>
    b.key.localeCompare(a.key)
  );

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
          Controllo Fatturato &amp; Andamento Mensile
        </h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Monitoraggio delle commesse chiuse, ripartizione tra fornitura serramenti e posa in opera, e valore delle trattative attive.
        </p>
      </div>

      {/* Financial Executive Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Fatturato Ordini Chiusi"
          value={`€ ${totalRevenue.toLocaleString("it-IT", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`}
          subtitle={`Da ${acceptedQuotes.length} commesse confermate`}
          icon={<IconCheckCircle className="w-5 h-5" />}
          iconBgColor="bg-emerald-50 text-emerald-600"
        />

        <StatCard
          title="Quota Posa in Opera & Smaltimento"
          value={`€ ${totalPosaRevenue.toLocaleString("it-IT", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`}
          subtitle="Manodopera certificata UNI 11673"
          icon={<IconTrendingUp className="w-5 h-5" />}
          iconBgColor="bg-blue-50 text-blue-600"
        />

        <StatCard
          title="Valore Medio Commessa"
          value={`€ ${averageTicket.toLocaleString("it-IT", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`}
          subtitle="Scontrino medio per cliente"
          icon={<IconChartBar className="w-5 h-5" />}
          iconBgColor="bg-indigo-50 text-indigo-600"
        />

        <StatCard
          title="Trattative in Corso (Pipeline)"
          value={`€ ${pipelineValue.toLocaleString("it-IT", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`}
          subtitle={`${pendingQuotes.length} preventivi in attesa (${winRate}% win rate)`}
          icon={<IconClock className="w-5 h-5" />}
          iconBgColor="bg-amber-50 text-amber-600"
        />
      </div>

      {/* ========================================================= */}
      {/* Monthly Earnings Breakdown (Mese per Mese)                */}
      {/* ========================================================= */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              Riepilogo Fatturato Mensile
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Storico delle commesse mese per mese: preventivi emessi, ordini chiusi, fornitura e posa in opera.
            </p>
          </div>
        </div>

        <QueryResult query={preventiviQuery}>
          {() => {
            if (monthlyBuckets.length === 0) {
              return (
                <div className="py-12 text-center text-slate-400 text-xs">
                  Nessun dato economico registrato.
                </div>
              );
            }

            return (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                      <th className="py-3 px-5">Mese di Riferimento</th>
                      <th className="py-3 px-4">Preventivi Emessi</th>
                      <th className="py-3 px-4">Commesse Chiuse</th>
                      <th className="py-3 px-4">Fornitura Serramenti</th>
                      <th className="py-3 px-4">Posa in Opera &amp; Smaltimento</th>
                      <th className="py-3 px-5 text-right">Totale Fatturato Mese</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {monthlyBuckets.map((bucket) => {
                      const conversionRate =
                        bucket.totalQuotes > 0
                          ? Math.round(
                              (bucket.acceptedQuotes / bucket.totalQuotes) * 100
                            )
                          : 0;

                      const totMese = bucket.fornituraRevenue + bucket.posaRevenue;

                      return (
                        <tr
                          key={bucket.key}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-3.5 px-5 font-bold text-slate-900">
                            {bucket.monthName}
                          </td>

                          <td className="py-3.5 px-4 font-medium text-slate-700 tabular-nums">
                            {bucket.totalQuotes} preventivi
                          </td>

                          <td className="py-3.5 px-4 tabular-nums">
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold text-[11px] border border-emerald-200/60">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              {bucket.acceptedQuotes} chiusi ({conversionRate}%)
                            </span>
                          </td>

                          <td className="py-3.5 px-4 font-semibold text-slate-900 tabular-nums">
                            €{" "}
                            {bucket.fornituraRevenue.toLocaleString("it-IT", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </td>

                          <td className="py-3.5 px-4 font-semibold text-blue-700 tabular-nums">
                            €{" "}
                            {bucket.posaRevenue.toLocaleString("it-IT", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </td>

                          <td className="py-3.5 px-5 text-right font-bold text-slate-950 tabular-nums text-sm">
                            €{" "}
                            {totMese.toLocaleString("it-IT", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            );
          }}
        </QueryResult>
      </div>
    </div>
  );
}
