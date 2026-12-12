"use client";

import React, { useState } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { usePreventivi } from "@/hooks/queries/use-preventivi";
import {
  usePayments,
  useCreatePayment,
  useUpdatePayment,
  useDeletePayment,
} from "@/hooks/queries/use-payments";
import { QueryResult } from "@/components/query-state/query-result";
import { StatCard } from "@/components/dashboard/stat-card";
import { Modal } from "@/components/ui/modal";
import type { MonthBucket } from "@/types/preventive";
import type { PaymentRecordWithRelations, PaymentStatus } from "@/types/payment";
import type { CreatePaymentRecordInput } from "@/schemas/payment";
import {
  IconTrendingUp,
  IconCheckCircle,
  IconClock,
  IconChartBar,
  IconPlus,
  IconTrash,
} from "@/components/ui/icons";

export function FinancialView() {
  const preventiviQuery = usePreventivi();
  const paymentsQuery = usePayments();

  const createPaymentMutation = useCreatePayment();
  const updatePaymentMutation = useUpdatePayment();
  const deletePaymentMutation = useDeletePayment();

  const preventivi = preventiviQuery.data || [];
  const payments = paymentsQuery.data || [];

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState<PaymentRecordWithRelations | null>(null);

  const [paymentForm, setPaymentForm] = useState<{
    preventiveId: number | "";
    installmentType: "acconto" | "saldo" | "rata";
    amountExpected: string;
    amountPaid: string;
    dueDate: string;
    paidAt: string;
    status: PaymentStatus;
    invoiceReference: string;
    paymentMethod: string;
    notes: string;
  }>({
    preventiveId: "",
    installmentType: "acconto",
    amountExpected: "0.00",
    amountPaid: "0.00",
    dueDate: "",
    paidAt: "",
    status: "in_attesa",
    invoiceReference: "",
    paymentMethod: "bonifico",
    notes: "",
  });

  // -------------------------------------------------------------
  // Calcoli Contabili e di Cassa
  // -------------------------------------------------------------
  const acceptedQuotes = preventivi.filter((p) => p.status === "accepted");

  // 1. Valore Preventivi Accettati (Contrattualizzato)
  const totalAcceptedValue = acceptedQuotes.reduce(
    (acc, p) => acc + (parseFloat(p.totalAmount || "0") || 0),
    0
  );

  // 2. Fatturato Registrato (Totale importi per cui è stata emessa/registrata fattura)
  const invoicedPayments = payments.filter((p) => Boolean(p.invoiceReference?.trim()));
  const totalInvoicedRegistered = invoicedPayments.reduce(
    (acc, p) => acc + (parseFloat(p.amountExpected || "0") || 0),
    0
  );

  // 3. Totale Effettivamente Incassato
  const totalCollected = payments.reduce(
    (acc, p) => acc + (parseFloat(p.amountPaid || "0") || 0),
    0
  );

  // 4. Residuo da Incassare (Totale Contratti Accettati - Totale Incassato)
  const totalResidual = Math.max(0, totalAcceptedValue - totalCollected);

  // -------------------------------------------------------------
  // Raggruppamento Mensile
  // -------------------------------------------------------------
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
        posaRevenue: 0,
        totalVolume: 0,
      };
      monthlyBucketsMap.set(key, bucket);
    }

    bucket.totalQuotes += 1;
    const posa = parseFloat(p.installationFee || "0") || 0;
    const tot = parseFloat(p.totalAmount || "0") || posa;
    bucket.totalVolume += tot;

    if (p.status === "accepted") {
      bucket.acceptedQuotes += 1;
      bucket.posaRevenue += posa;
    }
  });

  const monthlyBuckets = Array.from(monthlyBucketsMap.values()).sort((a, b) =>
    b.key.localeCompare(a.key)
  );

  const exportMonthlyCsv = () => {
    const escapeCsv = (value: string | number) =>
      `"${String(value).replaceAll('"', '""')}"`;

    const rows = [
      [
        "Mese",
        "Preventivi emessi",
        "Commesse accettate",
        "Posa (€)",
        "Valore Totale Accettato (€)",
      ],
      ...monthlyBuckets.map((bucket) => [
        bucket.monthName,
        bucket.totalQuotes,
        bucket.acceptedQuotes,
        bucket.posaRevenue.toFixed(2),
        bucket.posaRevenue.toFixed(2),
      ]),
      [],
      ["RIEPILOGO GENERALE CASSA E INCASSI"],
      ["Totale Valore Accettato (€)", totalAcceptedValue.toFixed(2)],
      ["Fatturato Registrato (€)", totalInvoicedRegistered.toFixed(2)],
      ["Totale Incassato Effettivo (€)", totalCollected.toFixed(2)],
      ["Residuo da Incassare (€)", totalResidual.toFixed(2)],
      [],
      ["DETTAGLIO RATE E INCASSI COMMESSE"],
      [
        "Commessa",
        "Cliente",
        "Tipo Rata",
        "Importo Previsto (€)",
        "Importo Incassato (€)",
        "Stato Incasso",
        "Riferimento Fattura",
        "Scadenza",
        "Data Incasso",
      ],
      ...payments.map((pay) => [
        pay.preventive?.quoteNumber || "N/A",
        pay.preventive?.customer?.name || "N/A",
        pay.installmentType,
        parseFloat(pay.amountExpected || "0").toFixed(2),
        parseFloat(pay.amountPaid || "0").toFixed(2),
        pay.status,
        pay.invoiceReference || "N/A",
        pay.dueDate ? new Date(pay.dueDate).toLocaleDateString("it-IT") : "-",
        pay.paidAt ? new Date(pay.paidAt).toLocaleDateString("it-IT") : "-",
      ]),
    ];

    const csv = rows
      .map((row) => row.map((value) => escapeCsv(value ?? "")).join(","))
      .join("\r\n");
    const blob = new Blob([`\ufeff${csv}`], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `controllo-fatturato-e-incassi-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const openNewPaymentModal = (prefillCommessaId?: number) => {
    setEditingPayment(null);
    setPaymentForm({
      preventiveId: prefillCommessaId || (preventivi[0]?.id ?? ""),
      installmentType: "acconto",
      amountExpected: "0.00",
      amountPaid: "0.00",
      dueDate: new Date().toISOString().slice(0, 10),
      paidAt: "",
      status: "in_attesa",
      invoiceReference: "",
      paymentMethod: "bonifico",
      notes: "",
    });
    setIsPaymentModalOpen(true);
  };

  const openEditPaymentModal = (p: PaymentRecordWithRelations) => {
    setEditingPayment(p);
    setPaymentForm({
      preventiveId: p.preventiveId,
      installmentType: p.installmentType as "acconto" | "saldo" | "rata",
      amountExpected: p.amountExpected,
      amountPaid: p.amountPaid,
      dueDate: p.dueDate ? new Date(p.dueDate).toISOString().slice(0, 10) : "",
      paidAt: p.paidAt ? new Date(p.paidAt).toISOString().slice(0, 10) : "",
      status: p.status as PaymentStatus,
      invoiceReference: p.invoiceReference || "",
      paymentMethod: p.paymentMethod || "bonifico",
      notes: p.notes || "",
    });
    setIsPaymentModalOpen(true);
  };

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentForm.preventiveId) return;

    const payload: CreatePaymentRecordInput = {
      preventiveId: Number(paymentForm.preventiveId),
      installmentType: paymentForm.installmentType,
      amountExpected: paymentForm.amountExpected,
      amountPaid: paymentForm.amountPaid,
      dueDate: paymentForm.dueDate ? new Date(paymentForm.dueDate) : null,
      paidAt: paymentForm.paidAt ? new Date(paymentForm.paidAt) : null,
      status: paymentForm.status,
      invoiceReference: paymentForm.invoiceReference || null,
      paymentMethod: paymentForm.paymentMethod || null,
      notes: paymentForm.notes || null,
    };

    try {
      if (editingPayment) {
        await updatePaymentMutation.mutateAsync({
          id: editingPayment.id,
          data: payload,
        });
      } else {
        await createPaymentMutation.mutateAsync(payload);
      }
      setIsPaymentModalOpen(false);
    } catch (err) {
      console.error("Errore salvataggio registrazione pagamento:", err);
    }
  };

  const [paymentToDelete, setPaymentToDelete] = useState<number | null>(null);

  const handleDeletePayment = (id: number) => {
    setPaymentToDelete(id);
  };

  const confirmDeletePayment = async () => {
    if (paymentToDelete === null) return;
    try {
      await deletePaymentMutation.mutateAsync(paymentToDelete);
      setIsPaymentModalOpen(false);
      setPaymentToDelete(null);
    } catch (err) {
      console.error("Errore cancellazione pagamento:", err);
      setPaymentToDelete(null);
    }
  };

  return (
    <div className="financial-section space-y-8">
      {/* Page Header */}
      <div className="page-heading">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              Controllo Finanziario, Fatturato &amp; Incassi
            </h2>
            <p className="text-sm text-slate-500 mt-0.5">
              Monitoraggio delle commesse: valore accettato, fatturato registrato, incassi effettivi e residuo di cassa.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openNewPaymentModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#3b82f6] text-white hover:bg-[#60a5fa] transition-colors cursor-pointer"
            >
              <IconPlus className="w-4 h-4" />
              Registra Pagamento / Rata
            </button>
            <button
              type="button"
              onClick={exportMonthlyCsv}
              disabled={monthlyBuckets.length === 0}
              className="ui-button-secondary shrink-0"
            >
              Esporta CSV
            </button>
          </div>
        </div>
      </div>

      {/* 4 Cards: Valore Accettato, Fatturato Registrato, Incassato, Residuo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Preventivi Accettati"
          value={`€ ${totalAcceptedValue.toLocaleString("it-IT", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`}
          subtitle={`Da ${acceptedQuotes.length} commesse contrattualizzate`}
          icon={<IconCheckCircle className="w-5 h-5" />}
          iconBgColor="bg-blue-50 text-blue-600"
        />

        <StatCard
          title="Fatturato Registrato"
          value={`€ ${totalInvoicedRegistered.toLocaleString("it-IT", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`}
          subtitle={`Da ${invoicedPayments.length} registrazioni con rif. fattura`}
          icon={<IconChartBar className="w-5 h-5" />}
          iconBgColor="bg-purple-50 text-purple-600"
        />

        <StatCard
          title="Totale Incassato"
          value={`€ ${totalCollected.toLocaleString("it-IT", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`}
          subtitle="Incassi effettivi registrati a bilancio"
          icon={<IconTrendingUp className="w-5 h-5" />}
          iconBgColor="bg-emerald-50 text-emerald-600"
        />

        <StatCard
          title="Residuo da Incassare"
          value={`€ ${totalResidual.toLocaleString("it-IT", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}`}
          subtitle="Credito residuo sulle commesse attive"
          icon={<IconClock className="w-5 h-5" />}
          iconBgColor="bg-amber-50 text-amber-600"
        />
      </div>

      {/* Tabella Rate, Scadenze e Incassi per Commessa */}
      <div className="surface-card overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              Scadenze, Rate &amp; Incassi Commesse
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Registrazioni contabili interne con riferimento testuale alla fattura. Non costituiscono emissione diretta di fattura fiscale.
            </p>
          </div>
        </div>

        <QueryResult query={paymentsQuery}>
          {() => {
            if (payments.length === 0) {
              return (
                <div className="py-8 text-center text-slate-400 text-xs">
                  Nessuna rata o incasso registrato. Clicca su &quot;Registra Pagamento / Rata&quot; per iniziare.
                </div>
              );
            }

            return (
              <>
              <div className="hidden overflow-x-auto md:block">
                <table className="surface-table text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                      <th className="py-3 px-5">Commessa / Cliente</th>
                      <th className="py-3 px-4">Tipo Rata</th>
                      <th className="py-3 px-4">Importo Previsto</th>
                      <th className="py-3 px-4">Incassato</th>
                      <th className="py-3 px-4">Stato</th>
                      <th className="py-3 px-4">Rif. Fattura</th>
                      <th className="py-3 px-4">Scadenza / Incasso</th>
                      <th className="py-3 px-5 text-right">Azioni</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payments.map((p) => {
                      const statusBadges = {
                        in_attesa: "bg-amber-50 text-amber-700 border-amber-200",
                        parziale: "bg-blue-50 text-blue-700 border-blue-200",
                        incassato: "bg-emerald-50 text-emerald-700 border-emerald-200",
                        scaduto: "bg-rose-50 text-rose-700 border-rose-200",
                      };
                      return (
                        <tr key={p.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3 px-5">
                            <div className="font-bold text-slate-900">{p.preventive?.quoteNumber}</div>
                            <div className="text-[11px] text-slate-500 truncate max-w-[150px]">
                              {p.preventive?.customer?.name || "Cliente"}
                            </div>
                          </td>
                          <td className="py-3 px-4 font-semibold capitalize text-slate-700">
                            {p.installmentType}
                          </td>
                          <td className="py-3 px-4 font-bold text-slate-900 tabular-nums">
                            € {parseFloat(p.amountExpected).toLocaleString("it-IT", { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3 px-4 font-bold text-emerald-700 tabular-nums">
                            € {parseFloat(p.amountPaid).toLocaleString("it-IT", { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${statusBadges[p.status as PaymentStatus] || statusBadges.in_attesa}`}>
                              {p.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-600 font-mono text-[11px]">
                            {p.invoiceReference || <span className="text-slate-400 italic">Non indicato</span>}
                          </td>
                          <td className="py-3 px-4 text-[11px] text-slate-600">
                            <div>Scad: {p.dueDate ? new Date(p.dueDate).toLocaleDateString("it-IT") : "-"}</div>
                            {p.paidAt && (
                              <div className="text-emerald-700 font-medium">
                                Incass: {new Date(p.paidAt).toLocaleDateString("it-IT")}
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-5 text-right">
                            <button
                              type="button"
                              onClick={() => openEditPaymentModal(p)}
                              className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                            >
                              Modifica
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="divide-y divide-[var(--border)] md:hidden">
                {payments.map((p) => (
                  <article key={p.id} className="financial-mobile-card p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono text-xs font-bold text-[var(--text-primary)]">{p.preventive?.quoteNumber || "N/A"}</p>
                        <p className="mt-1 truncate text-sm font-semibold text-[var(--text-primary)]">{p.preventive?.customer?.name || "Cliente"}</p>
                      </div>
                      <span className="shrink-0 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-2 py-1 text-[10px] font-semibold text-[var(--text-primary)]">{p.status}</span>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
                      <div><p className="text-[10px] uppercase tracking-wide text-[var(--text-muted)]">Previsto</p><p className="mt-0.5 font-semibold text-[var(--text-primary)]">€ {parseFloat(p.amountExpected).toLocaleString("it-IT", { minimumFractionDigits: 2 })}</p></div>
                      <div className="text-right"><p className="text-[10px] uppercase tracking-wide text-[var(--text-muted)]">Incassato</p><p className="mt-0.5 font-semibold text-emerald-600">€ {parseFloat(p.amountPaid).toLocaleString("it-IT", { minimumFractionDigits: 2 })}</p></div>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-3 text-[11px] text-[var(--text-muted)]">
                      <span className="capitalize">Rata: {p.installmentType}</span>
                      <span className="text-right">Scad.: {p.dueDate ? new Date(p.dueDate).toLocaleDateString("it-IT") : "-"}</span>
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs">
                      <span className="truncate font-mono text-[var(--text-muted)]">{p.invoiceReference || "Nessun rif. fattura"}</span>
                      <button type="button" onClick={() => openEditPaymentModal(p)} className="shrink-0 rounded-lg border border-blue-200 px-3 py-2 font-semibold text-blue-600 hover:bg-blue-50">Modifica</button>
                    </div>
                  </article>
                ))}
              </div>
              </>
            );
          }}
        </QueryResult>
      </div>

      {/* Riepilogo Fatturato Mensile */}
      <div className="financial-summary-card surface-card overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900 tracking-tight">
              Riepilogo Preventivi Mensile
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Storico delle commesse mese per mese: preventivi emessi, ordini chiusi e posa in opera.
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
              <>
              <div className="hidden overflow-x-auto md:block">
                <table className="surface-table text-left text-xs">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                      <th className="py-3 px-5">Mese di Riferimento</th>
                      <th className="py-3 px-4">Preventivi Emessi</th>
                      <th className="py-3 px-4">Commesse Chiuse</th>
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

                      const totMese = bucket.posaRevenue;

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
              <div className="divide-y divide-[var(--border)] md:hidden">
                {monthlyBuckets.map((bucket) => {
                  const conversionRate = bucket.totalQuotes > 0 ? Math.round((bucket.acceptedQuotes / bucket.totalQuotes) * 100) : 0;
                  return (
                    <article key={bucket.key} className="financial-mobile-card p-4">
                      <div className="flex items-center justify-between gap-3">
                        <h4 className="font-semibold text-[var(--text-primary)]">{bucket.monthName}</h4>
                        <span className="font-bold tabular-nums text-[var(--text-primary)]">€ {bucket.posaRevenue.toLocaleString("it-IT", { minimumFractionDigits: 2 })}</span>
                      </div>
                      <div className="mt-3 grid grid-cols-2 gap-3 text-xs text-[var(--text-muted)]">
                        <span>{bucket.totalQuotes} preventivi</span>
                        <span className="text-right text-emerald-600">{bucket.acceptedQuotes} chiusi ({conversionRate}%)</span>
                        <span>Posa e smaltimento</span>
                        <span className="text-right font-semibold text-blue-600">€ {bucket.posaRevenue.toLocaleString("it-IT", { minimumFractionDigits: 2 })}</span>
                      </div>
                    </article>
                  );
                })}
              </div>
              </>
            );
          }}
        </QueryResult>
      </div>

      {/* Modal Registrazione Pagamento / Rata */}
      {isPaymentModalOpen && (
        <Modal
          isOpen={true}
          onClose={() => setIsPaymentModalOpen(false)}
          title={editingPayment ? "Modifica Registrazione Pagamento" : "Nuova Registrazione Pagamento / Rata"}
        >
          <form onSubmit={handleSavePayment} className="space-y-4 text-xs">
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Commessa Collegata *
              </label>
              <select
                required
                value={paymentForm.preventiveId}
                onChange={(e) =>
                  setPaymentForm((prev) => ({
                    ...prev,
                    preventiveId: Number(e.target.value),
                  }))
                }
                className="ui-input w-full"
              >
                <option value="">Seleziona preventivo...</option>
                {preventivi.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.quoteNumber} — € {p.totalAmount}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Tipologia Rata *
                </label>
                <select
                  value={paymentForm.installmentType}
                  onChange={(e) =>
                    setPaymentForm((prev) => ({
                      ...prev,
                      installmentType: e.target.value as "acconto" | "saldo" | "rata",
                    }))
                  }
                  className="ui-input w-full"
                >
                  <option value="acconto">Acconto (conferma ordine)</option>
                  <option value="rata">Stato Avanzamento / Consegna</option>
                  <option value="saldo">Saldo finale collaudo</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Stato Incasso *
                </label>
                <select
                  value={paymentForm.status}
                  onChange={(e) =>
                    setPaymentForm((prev) => ({
                      ...prev,
                      status: e.target.value as PaymentStatus,
                    }))
                  }
                  className="ui-input w-full"
                >
                  <option value="in_attesa">In attesa</option>
                  <option value="parziale">Parzialmente incassato</option>
                  <option value="incassato">Completamente incassato</option>
                  <option value="scaduto">Scaduto</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Importo Previsto (€) *
                </label>
                <input
                  type="text"
                  required
                  value={paymentForm.amountExpected}
                  onChange={(e) =>
                    setPaymentForm((prev) => ({ ...prev, amountExpected: e.target.value }))
                  }
                  className="ui-input w-full font-mono"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Importo Effettivamente Incassato (€)
                </label>
                <input
                  type="text"
                  value={paymentForm.amountPaid}
                  onChange={(e) =>
                    setPaymentForm((prev) => ({ ...prev, amountPaid: e.target.value }))
                  }
                  className="ui-input w-full font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Data Scadenza
                </label>
                <input
                  type="date"
                  value={paymentForm.dueDate}
                  onChange={(e) =>
                    setPaymentForm((prev) => ({ ...prev, dueDate: e.target.value }))
                  }
                  className="ui-input w-full"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Data Incasso Effettivo
                </label>
                <input
                  type="date"
                  value={paymentForm.paidAt}
                  onChange={(e) =>
                    setPaymentForm((prev) => ({ ...prev, paidAt: e.target.value }))
                  }
                  className="ui-input w-full"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Riferimento Testuale Fattura
                </label>
                <input
                  type="text"
                  value={paymentForm.invoiceReference}
                  onChange={(e) =>
                    setPaymentForm((prev) => ({ ...prev, invoiceReference: e.target.value }))
                  }
                  placeholder="Es. Fattura acconto n. 14/2026"
                  className="ui-input w-full"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Metodo di Pagamento
                </label>
                <select
                  value={paymentForm.paymentMethod}
                  onChange={(e) =>
                    setPaymentForm((prev) => ({ ...prev, paymentMethod: e.target.value }))
                  }
                  className="ui-input w-full"
                >
                  <option value="bonifico">Bonifico Bancario</option>
                  <option value="pos">POS / Carta</option>
                  <option value="contanti">Contanti</option>
                  <option value="riba">Ri.Ba.</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Note Interne
              </label>
              <textarea
                rows={2}
                value={paymentForm.notes}
                onChange={(e) =>
                  setPaymentForm((prev) => ({ ...prev, notes: e.target.value }))
                }
                placeholder="Es. CRO bonifico, saldo con assegno circolare..."
                className="ui-input w-full"
              />
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200">
              {editingPayment ? (
                <button
                  type="button"
                  onClick={() => handleDeletePayment(editingPayment.id)}
                  className="text-red-600 hover:text-red-700 text-xs font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <IconTrash className="w-3.5 h-3.5" />
                  Elimina
                </button>
              ) : <div />}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  className="cancel-button px-3 py-1.5 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Annulla
                </button>
                <button
                  type="submit"
                  disabled={createPaymentMutation.isPending || updatePaymentMutation.isPending}
                  className="px-4 py-1.5 font-semibold rounded-md bg-[#3b82f6] text-white hover:bg-[#60a5fa] disabled:opacity-50 cursor-pointer"
                >
                  {createPaymentMutation.isPending || updatePaymentMutation.isPending
                    ? "Salvataggio..."
                    : "Salva Pagamento"}
                </button>
              </div>
            </div>
          </form>
        </Modal>
      )}

      <ConfirmDialog
        isOpen={paymentToDelete !== null}
        title="Rimuovi pagamento"
        description="Rimuovere questa registrazione di pagamento?"
        confirmLabel="Rimuovi"
        onCancel={() => setPaymentToDelete(null)}
        onConfirm={confirmDeletePayment}
        loading={deletePaymentMutation.isPending}
      />
    </div>
  );
}
