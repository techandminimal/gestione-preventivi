"use client";

import React, { useState, useMemo } from "react";
import {
  useQuoteRequests,
  useClaimQuoteRequest,
  useCloseQuoteRequest,
} from "@/hooks/queries/use-quote-requests";
import { QueryResult } from "@/components/query-state/query-result";
import { Modal } from "@/components/ui/modal";
import {
  IconChat,
  IconSearch,
  IconCheckCircle,
  IconCalendar,
} from "@/components/ui/icons";
import type {
  QuoteRequestStatus,
  QuoteRequestType,
  QuoteRequestWithRelations,
} from "@/types/quote-request";

const STATUS_LABELS: Record<
  QuoteRequestStatus,
  { label: string; badgeCls: string; dotCls: string }
> = {
  open: {
    label: "Aperta",
    badgeCls: "bg-amber-500/10 text-amber-700 border border-amber-500/20",
    dotCls: "bg-amber-500",
  },
  in_progress: {
    label: "Presa in carico",
    badgeCls: "bg-blue-500/10 text-blue-700 border border-blue-500/20",
    dotCls: "bg-blue-500",
  },
  closed: {
    label: "Chiusa",
    badgeCls: "bg-emerald-500/10 text-emerald-700 border border-emerald-500/20",
    dotCls: "bg-emerald-500",
  },
};

const TYPE_LABELS: Record<QuoteRequestType, { label: string; cls: string }> = {
  question: {
    label: "Domanda",
    cls: "bg-sky-50 text-sky-700 border-sky-200",
  },
  change_request: {
    label: "Richiesta Modifica",
    cls: "bg-purple-50 text-purple-700 border-purple-200",
  },
  survey: {
    label: "Sopralluogo",
    cls: "bg-amber-50 text-amber-700 border-amber-200",
  },
};

export function QuoteRequestView() {
  const [search, setSearch] = useState("");
  const [selectedStatus, setSelectedStatus] = useState<string>("all");
  const [selectedType, setSelectedType] = useState<string>("all");

  const [activeModalRequest, setActiveModalRequest] = useState<{
    request: QuoteRequestWithRelations;
    action: "claim" | "close" | "edit";
  } | null>(null);

  const [modalNotes, setModalNotes] = useState("");
  const [scheduledAtDate, setScheduledAtDate] = useState("");

  const requestsQuery = useQuoteRequests();
  const claimMutation = useClaimQuoteRequest();
  const closeMutation = useCloseQuoteRequest();

  const requests = useMemo(() => requestsQuery.data ?? [], [requestsQuery.data]);

  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      const matchStatus =
        selectedStatus === "all" || r.status === selectedStatus;
      const matchType = selectedType === "all" || r.type === selectedType;

      const q = search.toLowerCase();
      const matchSearch =
        !search ||
        r.text.toLowerCase().includes(q) ||
        r.preventive?.quoteNumber.toLowerCase().includes(q) ||
        (r.preventive?.customer?.name &&
          r.preventive.customer.name.toLowerCase().includes(q)) ||
        (r.commercial?.name && r.commercial.name.toLowerCase().includes(q));

      return matchStatus && matchType && matchSearch;
    });
  }, [requests, search, selectedStatus, selectedType]);

  const openClaimModal = (r: QuoteRequestWithRelations) => {
    setModalNotes("");
    setActiveModalRequest({ request: r, action: "claim" });
  };

  const openCloseModal = (r: QuoteRequestWithRelations) => {
    setModalNotes("");
    setScheduledAtDate(
      r.scheduledAt ? new Date(r.scheduledAt).toISOString().split("T")[0] : ""
    );
    setActiveModalRequest({ request: r, action: "close" });
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeModalRequest) return;

    const { request, action } = activeModalRequest;

    try {
      if (action === "claim") {
        await claimMutation.mutateAsync({
          id: request.id,
          data: { internalNotes: modalNotes || undefined },
        });
      } else if (action === "close") {
        await closeMutation.mutateAsync({
          id: request.id,
          data: {
            internalNotes: modalNotes || undefined,
            scheduledAt: scheduledAtDate ? new Date(scheduledAtDate) : null,
          },
        });
      }
      setActiveModalRequest(null);
    } catch (err) {
      console.error("Errore operazione richiesta:", err);
    }
  };

  const openCount = requests.filter((r) => r.status === "open").length;
  const inProgressCount = requests.filter((r) => r.status === "in_progress").length;
  const closedCount = requests.filter((r) => r.status === "closed").length;

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5 border-neutral-200">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <IconChat className="w-6 h-6 text-[#b89b68]" />
            Richieste dal Portale Clienti
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Coda operativa delle domande, proposte di sopralluogo e richieste di modifica inviate dai clienti sui preventivi.
          </p>
        </div>

        {/* Counter Badges */}
        <div className="flex items-center gap-2 text-xs font-medium self-start sm:self-auto flex-wrap">
          <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
            Aperte: <strong>{openCount}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
            In carico: <strong>{inProgressCount}</strong>
          </span>
          <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            Chiuse: <strong>{closedCount}</strong>
          </span>
        </div>
      </div>

      {/* Filters bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <IconSearch className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="Cerca per testo richiesta, preventivo, cliente o commerciale..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="ui-input pl-9 w-full text-sm"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="ui-input text-xs font-medium"
          >
            <option value="all">Tutti gli stati ({requests.length})</option>
            <option value="open">Aperte ({openCount})</option>
            <option value="in_progress">Prese in carico ({inProgressCount})</option>
            <option value="closed">Chiuse ({closedCount})</option>
          </select>

          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
            className="ui-input text-xs font-medium"
          >
            <option value="all">Tutti i tipi</option>
            <option value="question">Domande</option>
            <option value="change_request">Richieste Modifica</option>
            <option value="survey">Sopralluoghi</option>
          </select>
        </div>
      </div>

      {/* Requests List */}
      <QueryResult
        query={requestsQuery}
        isEmpty={() => filteredRequests.length === 0}
        emptyFallback={
          <div className="p-8 text-center text-sm text-neutral-500">
            Nessuna richiesta cliente trovata con i filtri attuali.
          </div>
        }
      >
        {() => (
          <div className="space-y-3">
            {filteredRequests.map((r) => {
              const statusInfo =
                STATUS_LABELS[r.status as QuoteRequestStatus] || STATUS_LABELS.open;
              const typeInfo =
                TYPE_LABELS[r.type as QuoteRequestType] || TYPE_LABELS.question;

              return (
                <div
                  key={r.id}
                  className="bg-white rounded-xl border border-neutral-200/90 p-4 sm:p-5 shadow-sm space-y-3 hover:border-neutral-300 transition-colors"
                >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-neutral-100 pb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-medium border ${typeInfo.cls}`}
                    >
                      {typeInfo.label}
                    </span>
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-medium flex items-center gap-1.5 ${statusInfo.badgeCls}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dotCls}`} />
                      {statusInfo.label}
                    </span>
                    <span className="text-xs text-neutral-400">·</span>
                    <span className="text-xs text-neutral-500 font-mono">
                      {new Date(r.createdAt).toLocaleString("it-IT", {
                        day: "2-digit",
                        month: "2-digit",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  {/* Actions buttons */}
                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    {r.status === "open" && (
                      <button
                        type="button"
                        onClick={() => openClaimModal(r)}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
                      >
                        Prendi in carico
                      </button>
                    )}

                    {r.status === "in_progress" && (
                      <button
                        type="button"
                        onClick={() => openCloseModal(r)}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors cursor-pointer"
                      >
                        Chiudi Richiesta
                      </button>
                    )}

                    {r.status === "closed" && (
                      <span className="text-xs text-emerald-700 font-medium flex items-center gap-1">
                        <IconCheckCircle className="w-4 h-4 text-emerald-600" />
                        Completata
                      </span>
                    )}
                  </div>
                </div>

                {/* Main request text */}
                <div className="text-sm text-neutral-900 bg-neutral-50/70 p-3 rounded-lg border border-neutral-100 whitespace-pre-wrap">
                  {r.text}
                </div>

                {/* Availability details if survey */}
                {r.proposedAvailability && r.proposedAvailability.length > 0 && (
                  <div className="p-2.5 bg-amber-50/60 rounded-lg border border-amber-200/60 text-xs text-amber-900 flex items-start gap-2">
                    <IconCalendar className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <div>
                      <strong className="block font-semibold">Disponibilità proposte dal cliente:</strong>
                      <span className="mt-0.5 block">{r.proposedAvailability.join(" · ")}</span>
                    </div>
                  </div>
                )}

                {/* Scheduled Sopralluogo */}
                {r.scheduledAt && (
                  <div className="p-2.5 bg-emerald-50 rounded-lg border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                    <IconCheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>
                      Sopralluogo confermato per il:{" "}
                      <strong>
                        {new Intl.DateTimeFormat("it-IT", {
                          day: "2-digit",
                          month: "2-digit",
                          year: "numeric",
                        }).format(new Date(r.scheduledAt))}
                      </strong>
                    </span>
                  </div>
                )}

                {/* Footer info & internal notes */}
                <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-neutral-500 gap-2 border-t border-neutral-100">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span>
                      Preventivo: <strong className="text-neutral-700">{r.preventive?.quoteNumber}</strong>
                    </span>
                    <span>·</span>
                    <span>
                      Cliente: <strong className="text-neutral-700">{r.preventive?.customer?.name || "N/A"}</strong>
                    </span>
                    {r.preventive?.customer?.phone && (
                      <>
                        <span>·</span>
                        <span>Tel: {r.preventive.customer.phone}</span>
                      </>
                    )}
                    <span>·</span>
                    <span>
                      Commerciale: <strong className="text-neutral-700">{r.commercial?.name || "Non assegnato"}</strong>
                    </span>
                  </div>
                </div>

                {r.internalNotes && (
                  <div className="text-[11px] bg-slate-50 p-2.5 rounded border border-slate-200 text-slate-700 whitespace-pre-wrap">
                    <strong className="text-slate-900 block mb-0.5">Note interne commerciale:</strong>
                    {r.internalNotes}
                  </div>
                )}
                </div>
              );
            })}
          </div>
        )}
      </QueryResult>

      {/* Claim / Close Modal */}
      {activeModalRequest && (
        <Modal
          isOpen={true}
          onClose={() => setActiveModalRequest(null)}
          title={
            activeModalRequest.action === "claim"
              ? "Prendi in carico la richiesta"
              : "Chiudi la richiesta"
          }
        >
          <form onSubmit={handleModalSubmit} className="space-y-4 text-xs">
            <p className="text-neutral-600">
              {activeModalRequest.action === "claim"
                ? `La richiesta del cliente verrà impostata su "Presa in carico" e associata al tuo account commerciale.`
                : `Conferma la chiusura o risoluzione della richiesta. Puoi inserire la data di sopralluogo concordata o una nota di riepilogo.`}
            </p>

            {activeModalRequest.action === "close" &&
              activeModalRequest.request.type === "survey" && (
                <div>
                  <label className="block font-medium text-neutral-700 mb-1">
                    Data Sopralluogo Concordata
                  </label>
                  <input
                    type="date"
                    value={scheduledAtDate}
                    onChange={(e) => setScheduledAtDate(e.target.value)}
                    className="ui-input w-full text-xs"
                  />
                </div>
              )}

            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Nota interna (facoltativa)
              </label>
              <textarea
                rows={3}
                value={modalNotes}
                onChange={(e) => setModalNotes(e.target.value)}
                placeholder="Es. Contattato telefonicamente il cliente, accordata visita per giovedì..."
                className="ui-input w-full text-xs"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-200">
              <button
                type="button"
                onClick={() => setActiveModalRequest(null)}
                className="px-3 py-1.5 rounded-md border border-neutral-300 text-neutral-700 hover:bg-neutral-50 cursor-pointer"
              >
                Annulla
              </button>
              <button
                type="submit"
                disabled={claimMutation.isPending || closeMutation.isPending}
                className="px-4 py-1.5 font-semibold rounded-md bg-[#b89b68] text-white hover:bg-[#a68a57] disabled:opacity-50 cursor-pointer"
              >
                {claimMutation.isPending || closeMutation.isPending
                  ? "Salvataggio..."
                  : "Conferma"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
