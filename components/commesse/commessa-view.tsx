"use client";

import React, { useState, useMemo } from "react";
import {
  useCommesse,
  useUpdateCommessa,
} from "@/hooks/queries/use-commesse";
import { QueryResult } from "@/components/query-state/query-result";
import { Modal } from "@/components/ui/modal";
import {
  IconSearch,
  IconBriefcase,
  IconCheckCircle,
  IconEdit,
} from "@/components/ui/icons";
import {
  COMMESSA_PHASES,
  type CommessaPhase,
  type CommessaWithRelations,
} from "@/types/commessa";
import type { UpdateCommessaInput } from "@/schemas/commessa";

const PHASE_CONFIG: Record<
  CommessaPhase,
  { label: string; badgeCls: string; dotCls: string; step: number }
> = {
  rilievo: {
    label: "Rilievo misure",
    badgeCls: "bg-amber-500/10 text-amber-600 border border-amber-500/20",
    dotCls: "bg-amber-500",
    step: 1,
  },
  produzione: {
    label: "Produzione",
    badgeCls: "bg-blue-500/10 text-blue-600 border border-blue-500/20",
    dotCls: "bg-blue-500",
    step: 2,
  },
  consegna: {
    label: "Consegna",
    badgeCls: "bg-purple-500/10 text-purple-600 border border-purple-500/20",
    dotCls: "bg-purple-500",
    step: 3,
  },
  posa: {
    label: "Posa in opera",
    badgeCls: "bg-indigo-500/10 text-indigo-600 border border-indigo-500/20",
    dotCls: "bg-indigo-500",
    step: 4,
  },
  completata: {
    label: "Completata",
    badgeCls: "bg-emerald-500/10 text-emerald-600 border border-emerald-500/20",
    dotCls: "bg-emerald-500",
    step: 5,
  },
};

const formatDate = (date: string | Date | null | undefined) => {
  if (!date) return "-";
  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(date));
};

const formatDateForInput = (date: string | Date | null | undefined) => {
  if (!date) return "";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
};

export function CommessaView() {
  const [search, setSearch] = useState("");
  const [selectedPhase, setSelectedPhase] = useState<string>("all");
  const [editingCommessa, setEditingCommessa] = useState<CommessaWithRelations | null>(null);

  const commesseQuery = useCommesse();
  const updateMutation = useUpdateCommessa();

  const commesse = useMemo(() => commesseQuery.data ?? [], [commesseQuery.data]);

  const filteredCommesse = useMemo(() => {
    return commesse.filter((c) => {
      const matchPhase =
        selectedPhase === "all" || c.phase === selectedPhase;

      const q = search.toLowerCase();
      const matchSearch =
        !search ||
        c.code.toLowerCase().includes(q) ||
        c.preventive?.quoteNumber.toLowerCase().includes(q) ||
        (c.preventive?.customer?.name &&
          c.preventive.customer.name.toLowerCase().includes(q)) ||
        (c.notes && c.notes.toLowerCase().includes(q));

      return matchPhase && matchSearch;
    });
  }, [commesse, search, selectedPhase]);

  // Form State
  const [formState, setFormState] = useState<{
    phase: CommessaPhase;
    notes: string;
    rilievoPlannedAt: string;
    rilievoActualAt: string;
    produzionePlannedAt: string;
    produzioneActualAt: string;
    consegnaPlannedAt: string;
    consegnaActualAt: string;
    posaPlannedAt: string;
    posaActualAt: string;
  }>({
    phase: "rilievo",
    notes: "",
    rilievoPlannedAt: "",
    rilievoActualAt: "",
    produzionePlannedAt: "",
    produzioneActualAt: "",
    consegnaPlannedAt: "",
    consegnaActualAt: "",
    posaPlannedAt: "",
    posaActualAt: "",
  });

  const openEditModal = (c: CommessaWithRelations) => {
    setEditingCommessa(c);
    setFormState({
      phase: c.phase as CommessaPhase,
      notes: c.notes ?? "",
      rilievoPlannedAt: formatDateForInput(c.rilievoPlannedAt),
      rilievoActualAt: formatDateForInput(c.rilievoActualAt),
      produzionePlannedAt: formatDateForInput(c.produzionePlannedAt),
      produzioneActualAt: formatDateForInput(c.produzioneActualAt),
      consegnaPlannedAt: formatDateForInput(c.consegnaPlannedAt),
      consegnaActualAt: formatDateForInput(c.consegnaActualAt),
      posaPlannedAt: formatDateForInput(c.posaPlannedAt),
      posaActualAt: formatDateForInput(c.posaActualAt),
    });
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCommessa) return;

    const payload: UpdateCommessaInput = {
      phase: formState.phase,
      notes: formState.notes || null,
      rilievoPlannedAt: formState.rilievoPlannedAt ? new Date(formState.rilievoPlannedAt) : null,
      rilievoActualAt: formState.rilievoActualAt ? new Date(formState.rilievoActualAt) : null,
      produzionePlannedAt: formState.produzionePlannedAt ? new Date(formState.produzionePlannedAt) : null,
      produzioneActualAt: formState.produzioneActualAt ? new Date(formState.produzioneActualAt) : null,
      consegnaPlannedAt: formState.consegnaPlannedAt ? new Date(formState.consegnaPlannedAt) : null,
      consegnaActualAt: formState.consegnaActualAt ? new Date(formState.consegnaActualAt) : null,
      posaPlannedAt: formState.posaPlannedAt ? new Date(formState.posaPlannedAt) : null,
      posaActualAt: formState.posaActualAt ? new Date(formState.posaActualAt) : null,
    };

    try {
      await updateMutation.mutateAsync({
        id: editingCommessa.id,
        data: payload,
      });
      setEditingCommessa(null);
    } catch (err) {
      console.error("Errore aggiornamento commessa:", err);
    }
  };

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-5 border-neutral-200">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <IconBriefcase className="w-6 h-6 text-[#b89b68]" />
            Commesse Operative
          </h1>
          <p className="text-sm text-neutral-500 mt-1">
            Gestisci l&apos;avanzamento operativo (rilievo, produzione, consegna e posa) dei preventivi accettati.
          </p>
        </div>

        {/* Status Counter */}
        <div className="flex items-center gap-2 text-xs font-medium text-neutral-600 bg-neutral-100 px-3 py-1.5 rounded-full self-start sm:self-auto">
          <span>Totale: <strong>{commesse.length}</strong></span>
          <span>·</span>
          <span className="text-emerald-700">Completate: <strong>{commesse.filter(c => c.phase === "completata").length}</strong></span>
        </div>
      </div>

      {/* Filters bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <IconSearch className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            placeholder="Cerca per codice commessa, preventivo, cliente o note..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="ui-input pl-9 w-full text-sm"
          />
        </div>

        <select
          value={selectedPhase}
          onChange={(e) => setSelectedPhase(e.target.value)}
          className="ui-input text-sm font-medium w-full sm:w-56"
        >
          <option value="all">Tutte le fasi ({commesse.length})</option>
          {COMMESSA_PHASES.map((p) => {
            const count = commesse.filter((c) => c.phase === p).length;
            return (
              <option key={p} value={p}>
                {PHASE_CONFIG[p].label} ({count})
              </option>
            );
          })}
        </select>
      </div>

      {/* Content list */}
      <QueryResult
        query={commesseQuery}
        isEmpty={() => filteredCommesse.length === 0}
        emptyFallback={
          <div className="p-8 text-center text-sm text-neutral-500">
            Nessuna commessa operativa trovata con i filtri attuali.
          </div>
        }
      >
        {() => (
          <div className="grid grid-cols-1 gap-4">
            {filteredCommesse.map((c) => {
              const phaseInfo = PHASE_CONFIG[c.phase as CommessaPhase] || PHASE_CONFIG.rilievo;
              return (
                <div
                  key={c.id}
                  className="bg-white rounded-xl border border-neutral-200/80 p-5 shadow-sm hover:shadow transition-shadow"
                >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-neutral-100">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-base font-semibold text-neutral-900 tracking-tight">
                        {c.code}
                      </span>
                      <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium flex items-center gap-1.5 ${phaseInfo.badgeCls}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${phaseInfo.dotCls}`} />
                        {phaseInfo.label}
                      </span>
                    </div>
                    <div className="text-xs text-neutral-500 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span>
                        Preventivo: <strong className="text-neutral-700">{c.preventive?.quoteNumber}</strong>
                      </span>
                      <span>·</span>
                      <span>
                        Cliente: <strong className="text-neutral-700">{c.preventive?.customer?.name || "N/A"}</strong>
                      </span>
                      {c.preventive?.customer?.phone && (
                        <>
                          <span>·</span>
                          <span>Tel: {c.preventive.customer.phone}</span>
                        </>
                      )}
                      <span>·</span>
                      <span>
                        Importo: <strong className="text-neutral-700">€ {Number(c.preventive?.totalAmount ?? 0).toLocaleString("it-IT", { minimumFractionDigits: 2 })}</strong>
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openEditModal(c)}
                    className="self-start lg:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-300 text-neutral-700 hover:bg-neutral-50 hover:text-neutral-900 transition-colors cursor-pointer"
                  >
                    <IconEdit className="w-3.5 h-3.5" />
                    Aggiorna Fase &amp; Date
                  </button>
                </div>

                {/* Progress bar / Timeline stages */}
                <div className="py-4">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                    <div className={`p-2.5 rounded-lg border ${c.rilievoActualAt ? 'border-emerald-200 bg-emerald-50/50' : 'border-neutral-200 bg-neutral-50/50'}`}>
                      <div className="font-semibold text-neutral-800 flex items-center justify-between">
                        <span>1. Rilievo</span>
                        {c.rilievoActualAt && <IconCheckCircle className="w-3.5 h-3.5 text-emerald-600" />}
                      </div>
                      <div className="mt-1 text-[11px] text-neutral-500 space-y-0.5">
                        <div>Pianif: <span className="font-medium text-neutral-700">{formatDate(c.rilievoPlannedAt)}</span></div>
                        <div>Effett: <span className="font-medium text-neutral-700">{formatDate(c.rilievoActualAt)}</span></div>
                      </div>
                    </div>

                    <div className={`p-2.5 rounded-lg border ${c.produzioneActualAt ? 'border-emerald-200 bg-emerald-50/50' : 'border-neutral-200 bg-neutral-50/50'}`}>
                      <div className="font-semibold text-neutral-800 flex items-center justify-between">
                        <span>2. Produzione</span>
                        {c.produzioneActualAt && <IconCheckCircle className="w-3.5 h-3.5 text-emerald-600" />}
                      </div>
                      <div className="mt-1 text-[11px] text-neutral-500 space-y-0.5">
                        <div>Pianif: <span className="font-medium text-neutral-700">{formatDate(c.produzionePlannedAt)}</span></div>
                        <div>Effett: <span className="font-medium text-neutral-700">{formatDate(c.produzioneActualAt)}</span></div>
                      </div>
                    </div>

                    <div className={`p-2.5 rounded-lg border ${c.consegnaActualAt ? 'border-emerald-200 bg-emerald-50/50' : 'border-neutral-200 bg-neutral-50/50'}`}>
                      <div className="font-semibold text-neutral-800 flex items-center justify-between">
                        <span>3. Consegna</span>
                        {c.consegnaActualAt && <IconCheckCircle className="w-3.5 h-3.5 text-emerald-600" />}
                      </div>
                      <div className="mt-1 text-[11px] text-neutral-500 space-y-0.5">
                        <div>Pianif: <span className="font-medium text-neutral-700">{formatDate(c.consegnaPlannedAt)}</span></div>
                        <div>Effett: <span className="font-medium text-neutral-700">{formatDate(c.consegnaActualAt)}</span></div>
                      </div>
                    </div>

                    <div className={`p-2.5 rounded-lg border ${c.posaActualAt ? 'border-emerald-200 bg-emerald-50/50' : 'border-neutral-200 bg-neutral-50/50'}`}>
                      <div className="font-semibold text-neutral-800 flex items-center justify-between">
                        <span>4. Posa</span>
                        {c.posaActualAt && <IconCheckCircle className="w-3.5 h-3.5 text-emerald-600" />}
                      </div>
                      <div className="mt-1 text-[11px] text-neutral-500 space-y-0.5">
                        <div>Pianif: <span className="font-medium text-neutral-700">{formatDate(c.posaPlannedAt)}</span></div>
                        <div>Effett: <span className="font-medium text-neutral-700">{formatDate(c.posaActualAt)}</span></div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Notes footer */}
                {c.notes && (
                  <div className="pt-2 text-xs text-neutral-600 bg-neutral-50 rounded-lg p-2.5 border border-neutral-100">
                    <span className="font-medium text-neutral-700">Note operative: </span>
                    {c.notes}
                  </div>
                )}
                </div>
              );
            })}
          </div>
        )}
      </QueryResult>

      {/* Edit Modal */}
      {editingCommessa && (
        <Modal
          isOpen={true}
          onClose={() => setEditingCommessa(null)}
          title={`Avanzamento Commessa ${editingCommessa.code}`}
        >
          <form onSubmit={handleSave} className="space-y-4 text-xs">
            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Fase Attuale
              </label>
              <select
                value={formState.phase}
                onChange={(e) =>
                  setFormState((prev) => ({
                    ...prev,
                    phase: e.target.value as CommessaPhase,
                  }))
                }
                className="ui-input w-full text-xs font-medium"
              >
                {COMMESSA_PHASES.map((p) => (
                  <option key={p} value={p}>
                    {PHASE_CONFIG[p].label}
                  </option>
                ))}
              </select>
            </div>

            {/* Rilievo */}
            <div className="p-3 bg-neutral-50 rounded-lg border border-neutral-200 space-y-2">
              <span className="font-semibold text-neutral-800 block">1. Rilievo Misure</span>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-600 mb-1">Data Pianificata</label>
                  <input
                    type="date"
                    value={formState.rilievoPlannedAt}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, rilievoPlannedAt: e.target.value }))
                    }
                    className="ui-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-neutral-600 mb-1">Data Effettiva</label>
                  <input
                    type="date"
                    value={formState.rilievoActualAt}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, rilievoActualAt: e.target.value }))
                    }
                    className="ui-input w-full"
                  />
                </div>
              </div>
            </div>

            {/* Produzione */}
            <div className="p-3 bg-neutral-50 rounded-lg border border-neutral-200 space-y-2">
              <span className="font-semibold text-neutral-800 block">2. Produzione Infissi</span>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-600 mb-1">Data Pianificata</label>
                  <input
                    type="date"
                    value={formState.produzionePlannedAt}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, produzionePlannedAt: e.target.value }))
                    }
                    className="ui-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-neutral-600 mb-1">Data Effettiva</label>
                  <input
                    type="date"
                    value={formState.produzioneActualAt}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, produzioneActualAt: e.target.value }))
                    }
                    className="ui-input w-full"
                  />
                </div>
              </div>
            </div>

            {/* Consegna */}
            <div className="p-3 bg-neutral-50 rounded-lg border border-neutral-200 space-y-2">
              <span className="font-semibold text-neutral-800 block">3. Consegna Materiali</span>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-600 mb-1">Data Pianificata</label>
                  <input
                    type="date"
                    value={formState.consegnaPlannedAt}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, consegnaPlannedAt: e.target.value }))
                    }
                    className="ui-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-neutral-600 mb-1">Data Effettiva</label>
                  <input
                    type="date"
                    value={formState.consegnaActualAt}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, consegnaActualAt: e.target.value }))
                    }
                    className="ui-input w-full"
                  />
                </div>
              </div>
            </div>

            {/* Posa */}
            <div className="p-3 bg-neutral-50 rounded-lg border border-neutral-200 space-y-2">
              <span className="font-semibold text-neutral-800 block">4. Posa in Opera &amp; Collaudo</span>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-neutral-600 mb-1">Data Pianificata</label>
                  <input
                    type="date"
                    value={formState.posaPlannedAt}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, posaPlannedAt: e.target.value }))
                    }
                    className="ui-input w-full"
                  />
                </div>
                <div>
                  <label className="block text-neutral-600 mb-1">Data Effettiva</label>
                  <input
                    type="date"
                    value={formState.posaActualAt}
                    onChange={(e) =>
                      setFormState((prev) => ({ ...prev, posaActualAt: e.target.value }))
                    }
                    className="ui-input w-full"
                  />
                </div>
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Note &amp; Dettagli Operativi
              </label>
              <textarea
                rows={3}
                value={formState.notes}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, notes: e.target.value }))
                }
                placeholder="Es: Tecnico rilievo, accessori speciali in attesa, data posa concordata con cliente..."
                className="ui-input w-full"
              />
            </div>

            {/* Action buttons */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-200">
              <button
                type="button"
                onClick={() => setEditingCommessa(null)}
                className="px-3 py-1.5 text-xs rounded-md border border-neutral-300 text-neutral-700 hover:bg-neutral-50"
              >
                Annulla
              </button>
              <button
                type="submit"
                disabled={updateMutation.isPending}
                className="px-4 py-1.5 text-xs font-semibold rounded-md bg-[#b89b68] text-white hover:bg-[#a68a57] disabled:opacity-50"
              >
                {updateMutation.isPending ? "Salvataggio..." : "Salva Modifiche"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
