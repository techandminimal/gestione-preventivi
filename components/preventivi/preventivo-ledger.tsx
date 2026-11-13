"use client";

import React, { useState } from "react";
import {
  usePreventivi,
  useCreatePreventivo,
  useUpdatePreventivo,
  useDeletePreventivo,
} from "@/hooks/queries/use-preventivi";
import { useCustomers } from "@/hooks/queries/use-customers";
import { QueryResult } from "@/components/query-state/query-result";

interface PreventivoLedgerProps {
  onCountChange?: (count: number) => void;
}

export function PreventivoLedger({ onCountChange }: PreventivoLedgerProps) {
  const [search, setSearch] = useState("");
  const [quoteNumber, setQuoteNumber] = useState("");
  const [customerId, setCustomerId] = useState<number | "">("");
  const [totalAmount, setTotalAmount] = useState("0.00");
  const [status, setStatus] = useState("draft");

  const preventiviQuery = usePreventivi();
  const customersQuery = useCustomers();
  const createMutation = useCreatePreventivo();
  const updateMutation = useUpdatePreventivo();
  const deleteMutation = useDeletePreventivo();

  React.useEffect(() => {
    if (preventiviQuery.data && onCountChange) {
      onCountChange(preventiviQuery.data.length);
    }
  }, [preventiviQuery.data, onCountChange]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteNumber.trim() || !customerId) return;

    createMutation.mutate(
      {
        quoteNumber: quoteNumber.trim().toUpperCase(),
        customerId: Number(customerId),
        commercialId: "admin", // standard commercial fallback
        status,
        totalAmount,
        followupDays: 3,
        autoFollowup: false,
      },
      {
        onSuccess: () => {
          setQuoteNumber("");
          setCustomerId("");
          setTotalAmount("0.00");
        },
      }
    );
  };

  const cycleStatus = (id: number, currentStatus: string) => {
    const nextStatusMap: Record<string, string> = {
      draft: "sent",
      sent: "accepted",
      accepted: "rejected",
      rejected: "draft",
    };
    const nextStatus = nextStatusMap[currentStatus] || "draft";
    updateMutation.mutate({
      id,
      data: { status: nextStatus },
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[calc(100vh-65px)]">
      {/* ---------------- Left Rail: Create Quote ---------------- */}
      <aside className="lg:col-span-4 border-b lg:border-b-0 lg:border-r border-neutral-200 dark:border-neutral-850 p-6 sm:p-8 bg-neutral-50/50 dark:bg-neutral-950/40">
        <div className="lg:sticky lg:top-24 space-y-8">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-widest text-neutral-400 dark:text-neutral-500 mb-1">
              // SEZIONE 02
            </div>
            <h2 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 uppercase">
              Emissione Preventivo
            </h2>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 mt-2 font-mono leading-relaxed">
              Generazione protocollo economico e associazione con scheda anagrafica cliente.
            </p>
          </div>

          <form onSubmit={handleCreate} className="space-y-5 font-mono text-xs">
            <div>
              <label
                htmlFor="quote-number"
                className="block uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5"
              >
                Numero Protocollo / Preventivo *
              </label>
              <input
                id="quote-number"
                type="text"
                required
                value={quoteNumber}
                onChange={(e) => setQuoteNumber(e.target.value)}
                placeholder="ES. PREV-2026-001"
                className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:border-neutral-900 dark:focus:border-neutral-100 transition-colors uppercase"
              />
            </div>

            <div>
              <label
                htmlFor="quote-customer"
                className="block uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5"
              >
                Cliente Associato *
              </label>
              <select
                id="quote-customer"
                required
                value={customerId}
                onChange={(e) => setCustomerId(Number(e.target.value) || "")}
                className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-neutral-900 dark:text-neutral-100 focus:border-neutral-900 dark:focus:border-neutral-100 transition-colors"
              >
                <option value="">-- SELEZIONA ANAGRAFICA --</option>
                {customersQuery.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    #{c.id} - {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="quote-amount"
                  className="block uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5"
                >
                  Importo (€)
                </label>
                <input
                  id="quote-amount"
                  type="text"
                  value={totalAmount}
                  onChange={(e) => setTotalAmount(e.target.value)}
                  placeholder="0.00"
                  className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-neutral-900 dark:text-neutral-100 tabular-nums focus:border-neutral-900 dark:focus:border-neutral-100 transition-colors"
                />
              </div>

              <div>
                <label
                  htmlFor="quote-status"
                  className="block uppercase tracking-wider text-neutral-500 dark:text-neutral-400 mb-1.5"
                >
                  Stato Iniziale
                </label>
                <select
                  id="quote-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="w-full bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 px-3 py-2 text-neutral-900 dark:text-neutral-100 uppercase focus:border-neutral-900 dark:focus:border-neutral-100 transition-colors"
                >
                  <option value="draft">DRAFT</option>
                  <option value="sent">SENT</option>
                  <option value="accepted">ACCEPTED</option>
                  <option value="rejected">REJECTED</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={createMutation.isPending}
              className="w-full mt-2 border border-neutral-900 dark:border-neutral-100 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-950 py-3 uppercase tracking-widest font-semibold hover:bg-transparent hover:text-neutral-900 dark:hover:bg-transparent dark:hover:text-neutral-100 transition-colors duration-150 disabled:opacity-40"
            >
              {createMutation.isPending ? "EMISSIONE IN CORSO..." : "[EMETTI PREVENTIVO]"}
            </button>
          </form>

          {/* Quick Metrics */}
          <div className="pt-6 border-t border-neutral-200 dark:border-neutral-850 font-mono text-[11px] text-neutral-500 space-y-2">
            <div className="flex justify-between">
              <span>TOTALE ARCHIVIO:</span>
              <span className="text-neutral-900 dark:text-neutral-100 tabular-nums font-semibold">
                {preventiviQuery.data?.length ?? 0} PREVENTIVI
              </span>
            </div>
            <div className="flex justify-between">
              <span>CONTROVALORE:</span>
              <span className="text-neutral-900 dark:text-neutral-100 tabular-nums">
                €{" "}
                {(
                  preventiviQuery.data?.reduce(
                    (acc, p) => acc + (parseFloat(p.totalAmount) || 0),
                    0
                  ) || 0
                ).toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      </aside>

      {/* ---------------- Right Canvas: Quotes Ledger Table ---------------- */}
      <section className="lg:col-span-8 p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-900 dark:border-neutral-100">
          <div>
            <div className="text-[11px] font-mono uppercase tracking-widest text-neutral-400 dark:text-neutral-500 mb-1">
              // REGISTRO ECONOMICO
            </div>
            <h1 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-neutral-100 uppercase">
              Elenco Preventivi Emessi
            </h1>
          </div>

          <div className="flex items-center gap-3 font-mono text-xs">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="FILTRA PROTOCOLLO..."
              className="bg-transparent border-b border-neutral-400 dark:border-neutral-600 px-2 py-1 uppercase text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:border-neutral-900 dark:focus:border-neutral-100 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => void preventiviQuery.refetch()}
              disabled={preventiviQuery.isFetching}
              className="border border-neutral-300 dark:border-neutral-700 px-3 py-1 uppercase tracking-wider text-neutral-700 dark:text-neutral-300 hover:border-neutral-900 dark:hover:border-neutral-100 transition-colors disabled:opacity-40"
            >
              [SYNC]
            </button>
          </div>
        </div>

        <QueryResult query={preventiviQuery}>
          {(preventivi) => {
            const filtered = preventivi.filter(
              (p) =>
                p.quoteNumber.toLowerCase().includes(search.toLowerCase()) ||
                p.status.toLowerCase().includes(search.toLowerCase())
            );

            if (filtered.length === 0) {
              return (
                <div className="py-20 border-y border-neutral-200 dark:border-neutral-800 text-center font-mono text-xs text-neutral-500 uppercase tracking-widest">
                  Nessun preventivo corrispondente al filtro
                </div>
              );
            }

            return (
              <div className="overflow-x-auto">
                <table className="w-full text-left font-mono border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-900 dark:border-neutral-100 text-[11px] uppercase tracking-widest text-neutral-400 dark:text-neutral-500">
                      <th className="py-3 pr-4 font-normal w-12">#</th>
                      <th className="py-3 px-4 font-normal">Protocollo</th>
                      <th className="py-3 px-4 font-normal">ID Cliente</th>
                      <th className="py-3 px-4 font-normal">Importo</th>
                      <th className="py-3 px-4 font-normal">Stato</th>
                      <th className="py-3 px-4 font-normal">Data</th>
                      <th className="py-3 pl-4 text-right font-normal">Azioni</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200 dark:divide-neutral-850 text-xs">
                    {filtered.map((item, index) => {
                      const formattedIndex = String(index + 1).padStart(2, "0");
                      const dateStr = item.createdAt
                        ? new Date(item.createdAt).toLocaleDateString("it-IT", {
                            year: "numeric",
                            month: "2-digit",
                            day: "2-digit",
                          })
                        : "--/--/----";

                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-neutral-50 dark:hover:bg-neutral-900/30 transition-colors duration-150"
                        >
                          <td className="py-4 pr-4 text-neutral-400 dark:text-neutral-600 tabular-nums">
                            {formattedIndex}
                          </td>
                          <td className="py-4 px-4 font-semibold text-neutral-900 dark:text-neutral-100">
                            {item.quoteNumber}
                          </td>
                          <td className="py-4 px-4 text-neutral-600 dark:text-neutral-400 tabular-nums">
                            CLIENTE #{item.customerId}
                          </td>
                          <td className="py-4 px-4 font-medium text-neutral-900 dark:text-neutral-100 tabular-nums">
                            € {parseFloat(item.totalAmount || "0").toFixed(2)}
                          </td>
                          <td className="py-4 px-4">
                            <button
                              type="button"
                              onClick={() => cycleStatus(item.id, item.status)}
                              title="Clicca per avanzare lo stato"
                              className="border border-neutral-400 dark:border-neutral-600 px-2 py-0.5 text-[10px] uppercase font-mono hover:bg-neutral-900 hover:text-white dark:hover:bg-neutral-100 dark:hover:text-black transition-colors"
                            >
                              [{item.status}]
                            </button>
                          </td>
                          <td className="py-4 px-4 text-neutral-500 tabular-nums">
                            {dateStr}
                          </td>
                          <td className="py-4 pl-4 text-right space-x-3 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                if (confirm(`Rimuovere il preventivo ${item.quoteNumber}?`)) {
                                  deleteMutation.mutate(item.id);
                                }
                              }}
                              className="text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 transition-colors"
                            >
                              [ELIMINA]
                            </button>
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
      </section>
    </div>
  );
}
