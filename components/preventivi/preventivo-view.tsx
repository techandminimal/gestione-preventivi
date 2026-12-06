"use client";

import React, { useEffect, useState } from "react";
import { downloadCsv } from "@/lib/csv-export";
import {
  usePreventivi,
  useCreatePreventivo,
  useUpdatePreventivo,
  useDeletePreventivo,
} from "@/hooks/queries/use-preventivi";
import { useCustomers } from "@/hooks/queries/use-customers";
import { useSendEmail } from "@/hooks/queries/use-emails";
import { useSession } from "@/lib/auth-client";
import { QueryResult } from "@/components/query-state/query-result";
import { Modal } from "@/components/ui/modal";
import { PreventivoDocument } from "./preventivo-document";
import { Preventivo } from "@/types/preventive";
import type { PreventiveStatus } from "@/lib/preventive-workflow";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  IconPlus,
  IconSearch,
  IconTrash,
  IconEdit,
  IconMail,
} from "@/components/ui/icons";

import type { PreventivoViewProps } from "@/types/components";

const DEFAULT_COMPANY = "SG Serramenti S.n.c.";
const DEFAULT_CLAIM =
  "Infissi ad Alta Efficienza, Grate e Sistemi di Sicurezza su Misura";
const DEFAULT_OBJECTIVE =
  "Fornitura e posa in opera qualificata di nuovi serramenti ad alta efficienza termoacustica, comprensiva di smontaggio e smaltimento dei vecchi telai, sigillatura perimetrale certificata e predisposizione della documentazione tecnica per l'accesso alle detrazioni fiscali vigenti.";
const DEFAULT_TIMELINE =
  "Rilievo misure esecutivo in cantiere con tecnico specializzato\nProduzione su misura e controllo qualità in stabilimento (3–4 settimane)\nPosa in opera certificata (norma UNI 11673) e smaltimento vecchi infissi";
const DEFAULT_PAYMENT =
  "30% alla conferma dell'ordine e rilievo misure esecutivo, 40% alla consegna dei materiali, 30% a saldo ad ultimazione posa e collaudo.";

const STATUSES = [
  { id: "sent", label: "Inviato", dot: "bg-sky-500" },
  { id: "accepted", label: "Accettato", dot: "bg-emerald-500" },
  { id: "rejected", label: "Rifiutato", dot: "bg-red-400" },
] as const;

const eur = (n: number) =>
  n.toLocaleString("it-IT", { style: "currency", currency: "EUR" });

/* ------------------------------------------------------------------ */
/* Primitive UI                                                        */
/* ------------------------------------------------------------------ */

const inputCls =
  "ui-input";

function Field({
  label,
  hint,
  children,
  className = "",
  labelClassName = "",
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
  labelClassName?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className={`mb-2 block text-base font-bold text-black ${labelClassName}`}>{label}</span>
      {children}
      {hint && <span className="mt-1 block text-sm text-neutral-800">{hint}</span>}
    </label>
  );
}

function FormSection({
  title,
  aside,
  children,
}: {
  title?: string;
  aside?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="py-6 first:pt-0 border-t border-neutral-200 first:border-t-0">
      {title && (
        <div className="mb-4 flex items-center justify-between">
          <h4 className="text-base font-bold text-black">{title}</h4>
          {aside}
        </div>
      )}
      <div className="space-y-4">{children}</div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

export function PreventivoView({
  onCountChange,
  initialPreventivoId,
  onClearInitialPreventivo,
}: PreventivoViewProps & {
  initialPreventivoId?: number | null;
  onClearInitialPreventivo?: () => void;
}) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPreventivo, setEditingPreventivo] = useState<Preventivo | null>(null);
  const [previewPreventivo, setPreviewPreventivo] = useState<Preventivo | null>(null);

  const [quoteNumber, setQuoteNumber] = useState("");
  const [customerId, setCustomerId] = useState<number | "">("");
  const [recipientContact, setRecipientContact] = useState("");
  const [recipientAddress, setRecipientAddress] = useState("");
  const [objective, setObjective] = useState("");
  const [timeline, setTimeline] = useState("");
  const [fornituraFee, setFornituraFee] = useState("");
  const [posaFee, setPosaFee] = useState("");
  const [discountRate, setDiscountRate] = useState<number>(0);
  const [taxDeductionRate, setTaxDeductionRate] = useState(50);
  const [paymentTerms, setPaymentTerms] = useState("");
  const [notes, setNotes] = useState("");
  const [status, setStatus] = useState<PreventiveStatus>("draft");
  const [followupDays, setFollowupDays] = useState("3");
  const [autoFollowup, setAutoFollowup] = useState(true);

  const { data: session } = useSession();
  const preventiviQuery = usePreventivi();
  const customersQuery = useCustomers();
  const createMutation = useCreatePreventivo();
  const updateMutation = useUpdatePreventivo();
  const deleteMutation = useDeletePreventivo();
  const sendEmailMutation = useSendEmail();
  const [sendingEmailId, setSendingEmailId] = useState<number | null>(null);
  const [sentSuccessId, setSentSuccessId] = useState<number | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [deleteCandidate, setDeleteCandidate] = useState<Preventivo | null>(null);

  React.useEffect(() => {
    if (preventiviQuery.data && onCountChange) {
      onCountChange(preventiviQuery.data.length);
    }
  }, [preventiviQuery.data, onCountChange]);

  const openCreateModal = () => {
    setEditingPreventivo(null);
    const year = new Date().getFullYear();
    const count = (preventiviQuery.data?.length || 0) + 1;
    setQuoteNumber(`INF-${year}-${String(count).padStart(3, "0")}`);

    const firstCust = customersQuery.data?.[0];
    setCustomerId(firstCust?.id ?? "");
    setRecipientAddress(firstCust?.address || "");
    setRecipientContact(firstCust?.contactPerson || "");

    setObjective(DEFAULT_OBJECTIVE);
    setTimeline(DEFAULT_TIMELINE);
    setFornituraFee("");
    setPosaFee("");
    setDiscountRate(0);
    setTaxDeductionRate(50);
    setPaymentTerms(DEFAULT_PAYMENT);
    setNotes("• Opere murarie, ponteggi e tinteggiatura a carico del committente.\n• Rilievo misure esecutivo vincolante solo a falsotelai/intonaci finiti.\n• Offerta valida 30 giorni.");
    setStatus("draft");
    setFollowupDays("3");
    setAutoFollowup(true);
    setIsModalOpen(true);
  };

  const openEditModal = (item: Preventivo) => {
    if (item.status === "accepted") {
      alert("Questo preventivo è già stato accettato e firmato: non può più essere modificato.");
      return;
    }
    setEditingPreventivo(item);
    setQuoteNumber(item.quoteNumber);
    setCustomerId(item.customerId);
    setRecipientContact(item.recipientContact || "");
    setRecipientAddress(item.recipientAddress || "");
    setObjective(item.objective || DEFAULT_OBJECTIVE);
    setTimeline(item.timeline || DEFAULT_TIMELINE);
    setFornituraFee(item.setupFee || item.totalAmount || "0.00");
    setPosaFee(item.installationFee || item.monthlyFee || "0.00");
    setDiscountRate(item.discountRate ? Number(item.discountRate) : 0);
    setTaxDeductionRate(item.taxDeductionRate ?? 50);
    setPaymentTerms(item.paymentTerms || DEFAULT_PAYMENT);
    setNotes(item.notes || "");
    setStatus((item.status || "draft") as PreventiveStatus);
    setFollowupDays(String(item.followupDays ?? 3));
    setAutoFollowup(Boolean(item.autoFollowup));
    setIsModalOpen(true);
  };

  const handleCustomerChange = (id: number | "") => {
    setCustomerId(id);
    const selected = id ? customersQuery.data?.find((c) => c.id === id) : undefined;
    if (selected?.address) setRecipientAddress(selected.address);
    if (selected?.contactPerson) setRecipientContact(selected.contactPerson);
  };

  const fornituraNumeric = parseFloat(fornituraFee || "0") || 0;
  const posaNumeric = parseFloat(posaFee || "0") || 0;
  const lordoImponibile = fornituraNumeric + posaNumeric;
  const scontoApplicato = Math.min(
    lordoImponibile,
    Math.max(0, (lordoImponibile * discountRate) / 100)
  );
  const totaleCalcolato = Math.max(0, lordoImponibile - scontoApplicato);
  const ivaStimata = totaleCalcolato * 0.1;
  const totaleConIva = totaleCalcolato + ivaStimata;
  const risparmioFiscale = (totaleConIva * taxDeductionRate) / 100;
  const costoNettoCliente = totaleConIva - risparmioFiscale;

  const handleSubmitPreventivo = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingPreventivo && editingPreventivo.status === "accepted") {
      alert("I preventivi accettati e firmati non possono essere modificati.");
      return;
    }
    if (!quoteNumber.trim()) {
      alert("Il numero del preventivo è obbligatorio.");
      return;
    }
    if (!customerId) {
      alert("Seleziona un cliente per il preventivo.");
      return;
    }
    if (!objective.trim()) {
      alert("L'oggetto dell'intervento è obbligatorio.");
      return;
    }
    if (fornituraNumeric <= 0 && posaNumeric <= 0) {
      alert("Inserisci un importo valido per fornitura o posa.");
      return;
    }

    const parsedFollowupDays = Number.parseInt(followupDays, 10);
    const resolvedFollowupDays = Number.isNaN(parsedFollowupDays)
      ? 3
      : Math.max(0, parsedFollowupDays);

    const payload = {
      quoteNumber: quoteNumber.trim().toUpperCase(),
      customerId: Number(customerId),
      commercialId: editingPreventivo?.commercialId || session?.user.id || "",
      status,
      totalAmount: totaleCalcolato.toFixed(2),
      setupFee: fornituraNumeric.toFixed(2),
      installationFee: posaNumeric.toFixed(2),
      monthlyFee: "0.00",
      discountRate: Number(discountRate || 0).toFixed(2),
      discountAmount: scontoApplicato.toFixed(2),
      taxDeductionRate: Number(taxDeductionRate) || 0,
      paymentTerms: paymentTerms.trim(),
      notes: notes.trim(),
      companyName: editingPreventivo?.companyName || DEFAULT_COMPANY,
      companyClaim: editingPreventivo?.companyClaim || DEFAULT_CLAIM,
      objective: objective.trim(),
      timeline: timeline.trim(),
      recipientAddress: recipientAddress.trim(),
      recipientContact: recipientContact.trim(),
      modules: [],
      followupDays: resolvedFollowupDays,
      autoFollowup,
    };

    if (editingPreventivo) {
      updateMutation.mutate(
        {
          id: editingPreventivo.id,
          data: {
            ...payload,
            resendEmail: editingPreventivo.status !== "draft",
          },
        },
        {
          onSuccess: (updated) => {
            setIsModalOpen(false);
            setEditingPreventivo(null);
            setPreviewPreventivo(updated);
          },
        }
      );
    } else {
      if (!payload.commercialId) return;
      createMutation.mutate(payload, {
        onSuccess: (created) => {
          setIsModalOpen(false);
          setPreviewPreventivo(created);
        },
      });
    }
  };

  const preventivi = preventiviQuery.data || [];

  useEffect(() => {
    if (!initialPreventivoId) return;
    const target = preventivi.find((p) => p.id === initialPreventivoId);
    if (!target) return;
    const timer = setTimeout(() => {
      openEditModal(target);
      onClearInitialPreventivo?.();
    }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPreventivoId, preventivi]);
  const customers = customersQuery.data || [];
  const customerMap = new Map(customers.map((c) => [c.id, c]));

  const q = search.toLowerCase();
  const filteredPreventivi = preventivi.filter((p) => {
    const clientName = customerMap.get(p.customerId)?.name || "";
    const matchesSearch =
      p.quoteNumber.toLowerCase().includes(q) || clientName.toLowerCase().includes(q);
    const matchesStatus = statusFilter === "all" || p.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const amountOf = (p: Preventivo) => parseFloat(p.totalAmount || "0") || 0;
  const totalVolume = preventivi.reduce((acc, p) => acc + amountOf(p), 0);
  const accepted = preventivi.filter((p) => p.status === "accepted");
  const acceptedVolume = accepted.reduce((acc, p) => acc + amountOf(p), 0);
  const pendingCount = preventivi.filter(
    (p) => p.status === "sent" || p.status === "draft"
  ).length;

  const stats = [
    { label: "Totale preventivi", value: String(preventivi.length) },
    { label: "Valore totale", value: eur(totalVolume) },
    { label: "Accettati", value: eur(acceptedVolume), note: `${accepted.length} ordini` },
    { label: "In trattativa", value: String(pendingCount) },
  ];

  const isSaving = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="preventivi-section space-y-8">
      {sendError && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <div className="flex items-start justify-between gap-3">
            <span>{sendError}</span>
            <button
              type="button"
              onClick={() => setSendError(null)}
              className="text-red-500 hover:text-red-700"
              aria-label="Chiudi messaggio"
            >
              ×
            </button>
          </div>
        </div>
      )}
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-[#11141a] tracking-tight">Preventivi</h1>
          <p className="text-xs lg:text-sm text-[#667085] mt-1">
            Crea, traccia e gestisci le offerte e i solleciti ai clienti.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                `preventivi-${new Date().toISOString().slice(0, 10)}.csv`,
                ["Numero", "ID Cliente", "Stato", "Totale (€)", "Data"],
                filteredPreventivi.map((p) => [
                  p.quoteNumber,
                  p.customerId,
                  p.status,
                  p.totalAmount ?? "0",
                  p.createdAt ? new Date(p.createdAt).toLocaleDateString("it-IT") : "",
                ])
              )
            }
            className="preventivi-export-button inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer"
          >
            Esporta CSV
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="ui-button-primary"
          >
            <IconPlus className="w-4 h-4" />
            <span>Nuovo preventivo</span>
          </button>
        </div>
      </div>

      {/* Riepilogo */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="surface-card p-5">
            <p className="text-xs font-semibold text-[#667085] uppercase tracking-wider">
              {stat.label}
            </p>
            <p className="text-xl lg:text-2xl font-bold text-[#11141a] mt-3 tabular-nums">
              {stat.value}
            </p>
            {stat.note && (
              <p className="text-xs text-[#667085] mt-1">{stat.note}</p>
            )}
          </div>
        ))}
      </div>

      {/* Elenco */}
      <div>
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-1.5 text-xs overflow-x-auto pb-1">
            {[{ id: "all", label: "Tutti" }, ...STATUSES].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`pill-tab ${statusFilter === tab.id ? "active" : ""}`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:max-w-xs">
            <IconSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085] pointer-events-none" />
            <input
              type="search"
              placeholder="Cerca numero o cliente..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="ui-search-input"
            />
          </div>
        </div>

        <div className="surface-card overflow-hidden">
        <QueryResult query={preventiviQuery}>
          {() =>
            filteredPreventivi.length === 0 ? (
              <div className="py-16 text-center border-t border-neutral-200">
                <p className="text-sm text-neutral-700">Nessun preventivo trovato</p>
                <p className="text-xs text-neutral-400 mt-1">
                  {preventivi.length === 0
                    ? "Crea il primo preventivo per iniziare."
                    : "Prova a cambiare filtro o ricerca."}
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="surface-table text-left text-sm">
                  <thead>
                    <tr className="border-y border-neutral-200 text-xs text-neutral-500">
                      <th className="py-2.5 pr-4 font-medium">Numero</th>
                      <th className="py-2.5 px-4 font-medium">Cliente</th>
                      <th className="py-2.5 px-4 font-medium text-right">Totale</th>
                      <th className="py-2.5 px-4 font-medium">Stato</th>
                      <th className="py-2.5 px-4 font-medium">Data &amp; Sollecito</th>
                      <th className="py-2.5 pl-4 text-right font-medium">Azioni</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {filteredPreventivi.map((item) => {
                      const client = customerMap.get(item.customerId);
                      const st = STATUSES.find((s) => s.id === item.status) ?? STATUSES[0];
                      return (
                        <tr
                          key={item.id}
                          onClick={() => setPreviewPreventivo(item)}
                          className="group hover:bg-neutral-50 cursor-pointer"
                        >
                          <td className="py-3 pr-4 font-mono text-xs text-neutral-900">
                            {item.quoteNumber}
                          </td>
                          <td className="py-3 px-4">
                            <p className="text-neutral-900">
                              {client?.name || `Cliente #${item.customerId}`}
                            </p>
                            {item.recipientAddress && (
                              <p className="text-xs text-neutral-400 truncate max-w-xs">
                                {item.recipientAddress}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-4 text-right tabular-nums text-neutral-900">
                            {eur(amountOf(item))}
                          </td>
                          <td className="py-3 px-4">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-[#344054] bg-[#f8f9fa] border border-[#eaecf0] rounded-full">
                              <span
                                className={`w-1.5 h-1.5 rounded-full ${st.dot}`}
                              />
                              {st.label}
                            </span>
                          </td>
                          <td
                            className="py-3 px-4 text-xs text-neutral-500 tabular-nums"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div>
                              {new Date(item.createdAt).toLocaleDateString("it-IT", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              })}
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                updateMutation.mutate({
                                  id: item.id,
                                  data: { autoFollowup: !item.autoFollowup },
                                })
                              }
                              title={
                                item.autoFollowup
                                  ? `Sollecito automatico attivo (${item.followupDays}gg) — clicca per disattivare`
                                  : "Sollecito automatico disattivato — clicca per attivare"
                              }
                              className={`mt-0.5 inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded border transition-colors cursor-pointer ${
                                item.autoFollowup
                                  ? "bg-sky-50 text-sky-700 border-sky-200 hover:bg-sky-100"
                                  : "bg-neutral-50 text-neutral-400 border-neutral-200 hover:text-neutral-600"
                              }`}
                            >
                              {item.autoFollowup
                                ? `Auto: dopo ${item.followupDays} gg`
                                : "Auto: disattivato"}
                            </button>
                          </td>
                          <td
                            className="py-3 pl-4 text-right whitespace-nowrap"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1.5">
                              {item.status !== "accepted" && (
                                <button
                                  type="button"
                                  disabled={sendingEmailId === item.id || !client?.email}
                                  onClick={() => {
                                    if (!client?.email) return;
                                    setSendingEmailId(item.id);
                                    setSentSuccessId(null);
                                    setSendError(null);
                                    sendEmailMutation.mutate(
                                      {
                                        preventiveId: item.id,
                                        commercialId:
                                          item.commercialId || session?.user.id || "system",
                                        destinatario: client.email,
                                        emailType:
                                          item.status === "sent"
                                            ? "followup"
                                            : "initial_quote",
                                        status: "queued",
                                      },
                                      {
                                        onSuccess: () => {
                                          setSentSuccessId(item.id);
                                          setTimeout(() => {
                                            setSentSuccessId((prev) =>
                                              prev === item.id ? null : prev
                                            );
                                          }, 4000);
                                        },
                                        onError: () => {
                                          setSendError(
                                            `Impossibile inviare il sollecito a ${client.email}.`
                                          );
                                        },
                                        onSettled: () => setSendingEmailId(null),
                                      }
                                    );
                                  }}
                                  title={
                                    client?.email
                                      ? `Invia sollecito email con PDF a ${client.email}`
                                      : "Email cliente non disponibile"
                                  }
                                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded border transition cursor-pointer disabled:opacity-40 ${
                                    sentSuccessId === item.id
                                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                      : "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                                  }`}
                                  aria-label="Invia sollecito email"
                                >
                                  <IconMail
                                    className={`w-3.5 h-3.5 ${
                                      sendingEmailId === item.id ? "animate-pulse" : ""
                                    }`}
                                  />
                                  <span>
                                    {sendingEmailId === item.id
                                      ? "Invio…"
                                      : sentSuccessId === item.id
                                      ? "Inviato ✓"
                                      : "Sollecita"}
                                  </span>
                                </button>
                              )}
                              {item.status !== "accepted" && (
                                <button
                                  type="button"
                                  onClick={() => openEditModal(item)}
                                  title="Modifica preventivo e rinvia versione aggiornata"
                                  className="p-1.5 text-neutral-400 hover:text-neutral-900 hover:bg-neutral-100 rounded transition cursor-pointer"
                                  aria-label="Modifica preventivo"
                                >
                                  <IconEdit className="w-4 h-4" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setDeleteCandidate(item)}
                                className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded transition cursor-pointer"
                                aria-label="Elimina preventivo"
                              >
                                <IconTrash className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          }
        </QueryResult>
        </div>
      </div>

      {/* ============ Modale creazione / modifica preventivo ============ */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingPreventivo(null);
        }}
        maxWidth="max-w-4xl"
        title={editingPreventivo ? "Modifica preventivo" : "Nuovo preventivo"}
        subtitle={quoteNumber}
      >
        <form onSubmit={handleSubmitPreventivo} className="space-y-1">
          <FormSection>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <Field label="Cliente" className="sm:col-span-2">
                <select
                  required
                  value={customerId}
                  onChange={(e) => handleCustomerChange(Number(e.target.value) || "")}
                  className={inputCls}
                >
                  <option value="">Seleziona…</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Numero">
                <input
                  type="text"
                  required
                  value={quoteNumber}
                  onChange={(e) => setQuoteNumber(e.target.value)}
                  className={`${inputCls} font-mono`}
                />
              </Field>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Referente">
                <input
                  type="text"
                  value={recipientContact}
                  onChange={(e) => setRecipientContact(e.target.value)}
                  placeholder="C.A. Sig. Mario Rossi"
                  className={inputCls}
                />
              </Field>
              <Field label="Indirizzo cantiere">
                <input
                  type="text"
                  value={recipientAddress}
                  onChange={(e) => setRecipientAddress(e.target.value)}
                  placeholder="Via, civico, città"
                  className={inputCls}
                />
              </Field>
            </div>
          </FormSection>

          <FormSection title="Oggetto">
            <Field label="Descrizione dell'intervento">
              <textarea
                rows={3}
                required
                value={objective}
                onChange={(e) => setObjective(e.target.value)}
                placeholder="Descrivi brevemente i lavori richiesti..."
                className={`${inputCls} leading-relaxed`}
              />
            </Field>
          </FormSection>

          <FormSection title="Tempistiche">
            <Field label="Una fase per riga">
              <textarea
                rows={3}
                required
                value={timeline}
                onChange={(e) => setTimeline(e.target.value)}
                className={`${inputCls} leading-relaxed`}
              />
            </Field>
          </FormSection>

          <FormSection title="Prezzi e pagamento">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Field label="Fornitura (€)" className="min-w-0" labelClassName="flex min-h-12 items-end">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={fornituraFee}
                  onChange={(e) => setFornituraFee(e.target.value)}
                  placeholder="es. 4500"
                  className={`${inputCls} tabular-nums`}
                />
              </Field>
              <Field label="Posa e smaltimento (€)" className="min-w-0" labelClassName="flex min-h-12 items-end">
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={posaFee}
                  onChange={(e) => setPosaFee(e.target.value)}
                  placeholder="es. 1200"
                  className={`${inputCls} tabular-nums`}
                />
              </Field>
              <Field label="Sconto commerciale (%)" className="min-w-0" labelClassName="flex min-h-12 items-end">
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  max="100"
                  value={discountRate === 0 ? "" : discountRate}
                  placeholder="0%"
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setDiscountRate(isNaN(val) ? 0 : Math.min(100, Math.max(0, val)));
                  }}
                  className={`${inputCls} tabular-nums`}
                />
              </Field>
              <Field label="Detrazione fiscale" className="min-w-0" labelClassName="flex min-h-12 items-end">
                <select
                  value={taxDeductionRate}
                  onChange={(e) => setTaxDeductionRate(Number(e.target.value))}
                  className={inputCls}
                >
                  <option value={50}>50% — Bonus Casa</option>
                  <option value={65}>65% — Ecobonus</option>
                  <option value={0}>Nessuna</option>
                </select>
              </Field>
            </div>

            <dl className="space-y-1 rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-3 text-sm tabular-nums">
              {discountRate > 0 && (
                <>
                  <div className="flex justify-between text-neutral-700">
                    <dt>Subtotale Lordo Imponibile</dt>
                    <dd>{eur(lordoImponibile)}</dd>
                  </div>
                  <div className="flex justify-between text-emerald-600 font-medium">
                    <dt>Sconto Commerciale ({discountRate}%)</dt>
                    <dd>- {eur(scontoApplicato)}</dd>
                  </div>
                </>
              )}
              <div className="flex justify-between text-neutral-800">
                <dt>Totale Imponibile Netto</dt>
                <dd>{eur(totaleCalcolato)}</dd>
              </div>
              <div className="flex justify-between text-neutral-800">
                <dt>IVA 10% (agevolata stimata)</dt>
                <dd>{eur(ivaStimata)}</dd>
              </div>
              <div className="flex justify-between border-t border-neutral-300 pt-2 font-bold text-neutral-950">
                <dt>Totale Documento (IVA incl.)</dt>
                <dd>{eur(totaleConIva)}</dd>
              </div>
              {taxDeductionRate > 0 && (
                <>
                  <div className="flex justify-between text-neutral-700 pt-1">
                    <dt>Recupero IRPEF {taxDeductionRate}% (10 anni)</dt>
                    <dd>{eur(risparmioFiscale)}</dd>
                  </div>
                  <div className="flex justify-between text-neutral-700">
                    <dt>Spesa netta stimata post-recupero</dt>
                    <dd>{eur(costoNettoCliente)}</dd>
                  </div>
                </>
              )}
            </dl>

            <Field label="Condizioni di pagamento">
              <textarea
                rows={2}
                value={paymentTerms}
                onChange={(e) => setPaymentTerms(e.target.value)}
                className={inputCls}
              />
            </Field>

            <Field
              label="Note e avvertenze"
            >
              <textarea
                rows={3}
                placeholder="• Opere murarie, ponteggi e tinteggiature a carico del committente.&#10;• Rilievo misure esecutivo vincolante solo a falsotelai finiti."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={inputCls}
              />
            </Field>
          </FormSection>

          <details open className="group rounded-lg border border-neutral-200 bg-neutral-50 px-4 py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between text-base font-bold text-black">
              Solleciti automatici
              <span className="text-sm font-medium text-neutral-700 group-open:hidden">
                mostra
              </span>
            </summary>
            <div className="mt-4 space-y-4 border-t border-neutral-200 pt-4">
              <Field label="Sollecito dopo (giorni)" hint="Imposta 0 per inviare il sollecito subito (utile per test)">
                <input
                  type="number"
                  min="0"
                  value={followupDays}
                  onChange={(e) => setFollowupDays(e.target.value)}
                  className={inputCls}
                />
              </Field>
              <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={autoFollowup}
                  onChange={(e) => setAutoFollowup(e.target.checked)}
                  className="w-4 h-4 rounded border-neutral-300 text-neutral-900 focus:ring-neutral-900"
                />
                <span className="text-sm font-medium text-neutral-900">
                  Invia sollecito automatico via email dopo {followupDays || "—"}{" "}
                  {followupDays === "1" ? "giorno" : "giorni"} se il preventivo resta in attesa
                </span>
              </label>
            </div>
          </details>

          {(createMutation.isError || updateMutation.isError) && (
            <p role="alert" className="text-sm text-red-600 mb-3">
              {createMutation.error?.message || updateMutation.error?.message}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-neutral-200">
            <button
              type="button"
              onClick={() => {
                setIsModalOpen(false);
                setEditingPreventivo(null);
              }}
              className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-black shadow-sm transition-colors hover:bg-gray-300 hover:text-black focus:outline-none focus:ring-2 focus:ring-neutral-400 focus:ring-offset-2 cursor-pointer"
            >
              Annulla
            </button>
            <button
              type="submit"
              disabled={isSaving || !session}
              className="px-4 py-2 text-sm font-medium text-white bg-neutral-900 hover:bg-neutral-700 rounded-md transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isSaving
                ? "Salvataggio…"
                : editingPreventivo
                ? editingPreventivo.status !== "draft"
                  ? "Salva e rinvia PDF via email"
                  : "Salva modifiche"
                : "Crea preventivo"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={deleteCandidate !== null}
        title="Elimina preventivo"
        description={
          deleteCandidate
            ? `Vuoi eliminare definitivamente il preventivo ${deleteCandidate.quoteNumber}?`
            : ""
        }
        confirmLabel="Elimina"
        loading={deleteMutation.isPending}
        onCancel={() => setDeleteCandidate(null)}
        onConfirm={() => {
          if (!deleteCandidate) return;
          deleteMutation.mutate(deleteCandidate.id, {
            onSuccess: () => setDeleteCandidate(null),
          });
        }}
      />

      {previewPreventivo && (
        <PreventivoDocument
          preventivo={previewPreventivo}
          customer={customerMap.get(previewPreventivo.customerId)}
          onClose={() => setPreviewPreventivo(null)}
          onEdit={
            previewPreventivo.status !== "accepted"
              ? () => {
                  const target = previewPreventivo;
                  setPreviewPreventivo(null);
                  openEditModal(target);
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
