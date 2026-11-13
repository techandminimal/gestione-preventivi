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
import { Modal } from "@/components/ui/modal";
import { StatCard } from "@/components/dashboard/stat-card";
import {
  IconFileText,
  IconTrendingUp,
  IconCheckCircle,
  IconClock,
  IconPlus,
  IconSearch,
  IconTrash,
  IconRefresh,
} from "@/components/ui/icons";

interface PreventivoViewProps {
  onCountChange?: (count: number) => void;
}

export function PreventivoView({ onCountChange }: PreventivoViewProps) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form state
  const [quoteNumber, setQuoteNumber] = useState("");
  const [customerId, setCustomerId] = useState<number | "">("");
  const [totalAmount, setTotalAmount] = useState("0.00");
  const [status, setStatus] = useState("draft");
  const [followupDays, setFollowupDays] = useState(3);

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

  const openCreateModal = () => {
    // Generate an automatic professional quote reference
    const currentYear = new Date().getFullYear();
    const count = (preventiviQuery.data?.length || 0) + 1;
    setQuoteNumber(`PREV-${currentYear}-${String(count).padStart(3, "0")}`);
    setCustomerId(customersQuery.data?.[0]?.id || "");
    setTotalAmount("500.00");
    setStatus("draft");
    setFollowupDays(3);
    setIsModalOpen(true);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteNumber.trim() || !customerId) return;

    createMutation.mutate(
      {
        quoteNumber: quoteNumber.trim().toUpperCase(),
        customerId: Number(customerId),
        commercialId: "admin",
        status,
        totalAmount: Number(totalAmount).toFixed(2),
        followupDays: Number(followupDays) || 3,
        autoFollowup: false,
      },
      {
        onSuccess: () => setIsModalOpen(false),
      }
    );
  };

  const handleStatusChange = (id: number, newStatus: string) => {
    updateMutation.mutate({
      id,
      data: { status: newStatus },
    });
  };

  const preventivi = preventiviQuery.data || [];
  const customers = customersQuery.data || [];

  const customerMap = new Map(customers.map((c) => [c.id, c.name]));

  const filteredPreventivi = preventivi.filter((p) => {
    const matchesSearch =
      p.quoteNumber.toLowerCase().includes(search.toLowerCase()) ||
      (customerMap.get(p.customerId) || "").toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Calculate metrics
  const totalValue = preventivi.reduce(
    (acc, p) => acc + (parseFloat(p.totalAmount) || 0),
    0
  );
  const acceptedValue = preventivi
    .filter((p) => p.status === "accepted")
    .reduce((acc, p) => acc + (parseFloat(p.totalAmount) || 0), 0);
  const pendingCount = preventivi.filter(
    (p) => p.status === "sent" || p.status === "draft"
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            Registro Preventivi
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Emissione, monitoraggio stati e controllo economico delle proposte commerciali.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => void preventiviQuery.refetch()}
            disabled={preventiviQuery.isFetching}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors shadow-2xs disabled:opacity-50"
          >
            <IconRefresh className={`w-3.5 h-3.5 ${preventiviQuery.isFetching ? "animate-spin" : ""}`} />
            <span>Sincronizza</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors shadow-xs"
          >
            <IconPlus className="w-4 h-4" />
            <span>Nuovo Preventivo</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Preventivi Emessi"
          value={preventivi.length}
          subtitle="Documenti registrati"
          icon={<IconFileText className="w-5 h-5" />}
          iconBgColor="bg-blue-50 text-blue-600"
        />
        <StatCard
          title="Volume Preventivato"
          value={`€ ${totalValue.toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtitle="Valore lordo complessivo"
          icon={<IconTrendingUp className="w-5 h-5" />}
          iconBgColor="bg-indigo-50 text-indigo-600"
        />
        <StatCard
          title="Preventivi Accettati"
          value={`€ ${acceptedValue.toLocaleString("it-IT", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
          subtitle={`${preventivi.filter((p) => p.status === "accepted").length} preventivi confermati`}
          icon={<IconCheckCircle className="w-5 h-5" />}
          iconBgColor="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          title="In Attesa di Riscontro"
          value={pendingCount}
          subtitle="Bozze o inviati al cliente"
          icon={<IconClock className="w-5 h-5" />}
          iconBgColor="bg-amber-50 text-amber-600"
        />
      </div>

      {/* Main Table Card */}
      <div className="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden">
        {/* Table Filters & Toolbar */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
          {/* Status Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 text-xs">
            {[
              { id: "all", label: "Tutti" },
              { id: "draft", label: "Bozze" },
              { id: "sent", label: "Inviati" },
              { id: "accepted", label: "Accettati" },
              { id: "rejected", label: "Rifiutati" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-medium transition-colors whitespace-nowrap ${
                  statusFilter === tab.id
                    ? "bg-slate-900 text-white shadow-xs"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:max-w-xs">
            <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400">
              <IconSearch className="w-4 h-4" />
            </span>
            <input
              type="text"
              placeholder="Cerca per protocollo o cliente..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* Query Result Wrapper */}
        <QueryResult query={preventiviQuery}>
          {() => {
            if (filteredPreventivi.length === 0) {
              return (
                <div className="py-16 text-center text-slate-500">
                  <div className="inline-flex p-3 rounded-full bg-slate-100 mb-3 text-slate-400">
                    <IconFileText className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-semibold text-slate-800">
                    Nessun preventivo presente
                  </h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Nessun record corrisponde ai filtri selezionati.
                  </p>
                </div>
              );
            }

            return (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                      <th className="py-3 px-5">Numero Preventivo</th>
                      <th className="py-3 px-4">Cliente Intestatario</th>
                      <th className="py-3 px-4">Importo Totale</th>
                      <th className="py-3 px-4">Stato Documento</th>
                      <th className="py-3 px-4">Data Emissione</th>
                      <th className="py-3 px-5 text-right">Azioni</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredPreventivi.map((item) => {
                      const clientName =
                        customerMap.get(item.customerId) ||
                        `Cliente #${item.customerId}`;

                      return (
                        <tr
                          key={item.id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-3.5 px-5 font-semibold text-slate-900">
                            <span className="font-mono bg-slate-100 px-2 py-1 rounded text-slate-800 text-[11px]">
                              {item.quoteNumber}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 font-medium text-slate-800">
                            {clientName}
                          </td>

                          <td className="py-3.5 px-4 font-semibold text-slate-900 tabular-nums">
                            €{" "}
                            {parseFloat(item.totalAmount || "0").toLocaleString(
                              "it-IT",
                              { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                            )}
                          </td>

                          <td className="py-3.5 px-4">
                            <select
                              value={item.status}
                              onChange={(e) =>
                                handleStatusChange(item.id, e.target.value)
                              }
                              className={`text-[11px] font-semibold px-2.5 py-1 rounded-full border focus:outline-none transition-colors cursor-pointer ${
                                item.status === "accepted"
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : item.status === "sent"
                                  ? "bg-blue-50 text-blue-700 border-blue-200"
                                  : item.status === "rejected"
                                  ? "bg-rose-50 text-rose-700 border-rose-200"
                                  : "bg-slate-100 text-slate-700 border-slate-200"
                              }`}
                            >
                              <option value="draft">Bozza</option>
                              <option value="sent">Inviato</option>
                              <option value="accepted">Accettato</option>
                              <option value="rejected">Rifiutato</option>
                            </select>
                          </td>

                          <td className="py-3.5 px-4 text-slate-500 tabular-nums">
                            {item.createdAt
                              ? new Date(item.createdAt).toLocaleDateString("it-IT", {
                                  day: "2-digit",
                                  month: "short",
                                  year: "numeric",
                                })
                              : "—"}
                          </td>

                          <td className="py-3.5 px-5 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  confirm(
                                    `Eliminare definitivamente il preventivo ${item.quoteNumber}?`
                                  )
                                ) {
                                  deleteMutation.mutate(item.id);
                                }
                              }}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                              title="Elimina preventivo"
                            >
                              <IconTrash className="w-4 h-4" />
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
      </div>

      {/* Preventivo Create Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Nuovo Preventivo Professionale"
        subtitle="Compila i dati economici per generare una nuova proposta per il cliente."
      >
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Numero Protocollo / Riferimento *
            </label>
            <input
              type="text"
              required
              value={quoteNumber}
              onChange={(e) => setQuoteNumber(e.target.value)}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors font-mono font-medium"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Cliente Intestatario *
            </label>
            <select
              required
              value={customerId}
              onChange={(e) => setCustomerId(Number(e.target.value) || "")}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors bg-white"
            >
              <option value="">-- Seleziona un cliente registrato --</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.vatNumber ? `(P.IVA: ${c.vatNumber})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Importo Totale (€) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Stato Iniziale
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors bg-white"
              >
                <option value="draft">Bozza</option>
                <option value="sent">Inviato al cliente</option>
                <option value="accepted">Accettato</option>
                <option value="rejected">Rifiutato</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Giorni per Follow-up Commerciale
            </label>
            <input
              type="number"
              min="1"
              value={followupDays}
              onChange={(e) => setFollowupDays(Number(e.target.value))}
              className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-colors"
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 mt-6">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Annulla
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-xs transition-colors disabled:opacity-50"
            >
              {createMutation.isPending ? "Generazione..." : "Crea Preventivo"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
