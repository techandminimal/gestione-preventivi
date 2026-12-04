"use client";

import React, { useState, useMemo } from "react";
import {
  useCommesse,
  useCreateCommessa,
  useUpdateCommessa,
  useDeleteCommessa,
} from "@/hooks/queries/use-commesse";
import { usePayments } from "@/hooks/queries/use-payments";
import { usePreventivi } from "@/hooks/queries/use-preventivi";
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

function parseTasksFromNotes(notes: string | null | undefined) {
  const lines = (notes ?? "").split("\n");
  const tasks: Array<{ lineIndex: number; text: string; done: boolean }> = [];
  const otherLines: string[] = [];

  lines.forEach((line, idx) => {
    const trimmed = line.trim();
    if (trimmed.startsWith("- [ ] ")) {
      tasks.push({ lineIndex: idx, text: trimmed.slice(6), done: false });
    } else if (trimmed.startsWith("- [x] ") || trimmed.startsWith("- [X] ")) {
      tasks.push({ lineIndex: idx, text: trimmed.slice(6), done: true });
    } else if (trimmed.length > 0) {
      otherLines.push(line);
    }
  });

  return { tasks, otherNotes: otherLines.join("\n") };
}

function toggleTaskInNotes(notes: string | null | undefined, lineIndex: number): string {
  const lines = (notes ?? "").split("\n");
  const line = lines[lineIndex];
  if (line !== undefined) {
    const trimmed = line.trim();
    if (trimmed.startsWith("- [ ] ")) {
      lines[lineIndex] = `- [x] ${trimmed.slice(6)}`;
    } else if (trimmed.startsWith("- [x] ") || trimmed.startsWith("- [X] ")) {
      lines[lineIndex] = `- [ ] ${trimmed.slice(6)}`;
    }
  }
  return lines.join("\n");
}

function addTaskToNotes(notes: string | null | undefined, taskText: string): string {
  const base = (notes ?? "").trim();
  const newLine = `- [ ] ${taskText.trim()}`;
  return base ? `${base}\n${newLine}` : newLine;
}

export function CommessaView() {
  const [search, setSearch] = useState("");
  const [selectedPhase, setSelectedPhase] = useState<string>("all");
  const [editingCommessa, setEditingCommessa] = useState<CommessaWithRelations | null>(null);

  const commesseQuery = useCommesse();
  const paymentsQuery = usePayments();
  const preventiviQuery = usePreventivi();
  const createMutation = useCreateCommessa();
  const updateMutation = useUpdateCommessa();
  const deleteMutation = useDeleteCommessa();

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [newTaskByCommessa, setNewTaskByCommessa] = useState<Record<number, string>>({});
  const [createForm, setCreateForm] = useState<{
    preventiveId: string;
    phase: string;
    supplierCost: string;
    installationCost: string;
    notes: string;
  }>({
    preventiveId: "",
    phase: "rilievo",
    supplierCost: "0",
    installationCost: "0",
    notes: "",
  });

  const paidDepositCommessaIds = useMemo(() => {
    const ids = new Set<number>();
    for (const p of paymentsQuery.data ?? []) {
      if (p.installmentType === "acconto" && p.status === "incassato") {
        ids.add(p.commessaId);
      }
    }
    return ids;
  }, [paymentsQuery.data]);

  const commesseWithPayments = useMemo(() => {
    const ids = new Set<number>();
    for (const p of paymentsQuery.data ?? []) {
      ids.add(p.commessaId);
    }
    return ids;
  }, [paymentsQuery.data]);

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
    phase: string;
    supplierCost: string;
    installationCost: string;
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
    supplierCost: "0",
    installationCost: "0",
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
      supplierCost: String(c.supplierCost ?? "0"),
      installationCost: String(c.installationCost ?? "0"),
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
      supplierCost: parseFloat(formState.supplierCost) || 0,
      installationCost: parseFloat(formState.installationCost) || 0,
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

        {/* Status Counter + Create */}
        <div className="flex items-center gap-3 self-start sm:self-auto">
          <div className="flex items-center gap-2 text-xs font-medium text-neutral-600 bg-neutral-100 px-3 py-1.5 rounded-full">
            <span>Totale: <strong>{commesse.length}</strong></span>
            <span>·</span>
            <span className="text-emerald-700">Completate: <strong>{commesse.filter(c => c.phase === "completata").length}</strong></span>
          </div>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#111317] text-white text-xs font-medium hover:bg-[#1f232b] transition-colors cursor-pointer"
          >
            + Nuova Commessa
          </button>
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
              const phaseInfo = PHASE_CONFIG[c.phase as CommessaPhase] ?? {
                ...PHASE_CONFIG.rilievo,
                label: c.phase,
              };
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

                  <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
                    {c.phase !== "completata" && (
                      <button
                        type="button"
                        disabled={updateMutation.isPending}
                        onClick={() =>
                          updateMutation.mutateAsync({
                            id: c.id,
                            data: { phase: "completata" },
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        Segna come completata
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditModal(c)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-neutral-300 text-neutral-700 hover:bg-neutral-50 hover:text-neutral-900 transition-colors cursor-pointer"
                    >
                      <IconEdit className="w-3.5 h-3.5" />
                      Aggiorna Fase &amp; Date
                    </button>
                    <button
                      type="button"
                      disabled={commesseWithPayments.has(c.id) || deleteMutation.isPending}
                      onClick={() => deleteMutation.mutateAsync(c.id)}
                      title={
                        commesseWithPayments.has(c.id)
                          ? "Non eliminabile: ha pagamenti collegati"
                          : "Elimina commessa"
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                    >
                      Elimina
                    </button>
                  </div>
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

                {(c.phase === "rilievo" || c.phase === "produzione") &&
                  !paidDepositCommessaIds.has(c.id) && (
                    <div className="pt-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200">
                        Acconto non ancora incassato
                      </span>
                    </div>
                  )}

                {/* Task Checklist & Notes footer */}
                {(() => {
                  const { tasks, otherNotes } = parseTasksFromNotes(c.notes);
                  const draftTask = newTaskByCommessa[c.id] ?? "";
                  return (
                    <div className="pt-3 space-y-2">
                      {otherNotes && (
                        <div className="text-xs text-neutral-600 bg-neutral-50 rounded-lg p-2.5 border border-neutral-100 whitespace-pre-line">
                          <span className="font-medium text-neutral-700">Note operative: </span>
                          {otherNotes}
                        </div>
                      )}

                      <div className="bg-neutral-50/70 rounded-lg p-2.5 border border-neutral-100 space-y-2">
                        <div className="text-[11px] font-semibold text-neutral-700">
                          Task operative ({tasks.filter((t) => t.done).length}/{tasks.length})
                        </div>
                        {tasks.length > 0 && (
                          <div className="space-y-1">
                            {tasks.map((t) => (
                              <label
                                key={t.lineIndex}
                                className="flex items-center gap-2 text-xs text-neutral-700 cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={t.done}
                                  onChange={() =>
                                    updateMutation.mutateAsync({
                                      id: c.id,
                                      data: { notes: toggleTaskInNotes(c.notes, t.lineIndex) },
                                    })
                                  }
                                  className="rounded border-neutral-300"
                                />
                                <span className={t.done ? "line-through text-neutral-400" : ""}>
                                  {t.text}
                                </span>
                              </label>
                            ))}
                          </div>
                        )}
                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="text"
                            value={draftTask}
                            onChange={(e) =>
                              setNewTaskByCommessa((prev) => ({
                                ...prev,
                                [c.id]: e.target.value,
                              }))
                            }
                            placeholder="Aggiungi compito personalizzato..."
                            className="ui-input flex-1 py-1 text-xs"
                          />
                          <button
                            type="button"
                            disabled={!draftTask.trim() || updateMutation.isPending}
                            onClick={async () => {
                              if (!draftTask.trim()) return;
                              await updateMutation.mutateAsync({
                                id: c.id,
                                data: { notes: addTaskToNotes(c.notes, draftTask) },
                              });
                              setNewTaskByCommessa((prev) => ({ ...prev, [c.id]: "" }));
                            }}
                            className="px-2.5 py-1 text-[11px] font-medium rounded-md bg-neutral-900 text-white hover:bg-neutral-800 disabled:opacity-40 cursor-pointer"
                          >
                            Aggiungi
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })()}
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

            {/* Costi Fornitura e Posa */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-neutral-700 mb-1">
                  Costo Fornitura (€)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formState.supplierCost}
                  onChange={(e) =>
                    setFormState((prev) => ({ ...prev, supplierCost: e.target.value }))
                  }
                  className="ui-input w-full"
                />
              </div>
              <div>
                <label className="block font-medium text-neutral-700 mb-1">
                  Costo Posa (€)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={formState.installationCost}
                  onChange={(e) =>
                    setFormState((prev) => ({
                      ...prev,
                      installationCost: e.target.value,
                    }))
                  }
                  className="ui-input w-full"
                />
              </div>
            </div>

            {/* Notes */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block font-medium text-neutral-700">
                  Note &amp; Dettagli Operativi
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const template =
                      "Piano: \nAccesso/Scale: \nSmaltimento vecchio infisso: Sì / No\nNote posatore: ";
                    setFormState((prev) => ({
                      ...prev,
                      notes: prev.notes.trim()
                        ? `${prev.notes.trim()}\n${template}`
                        : template,
                    }));
                  }}
                  className="text-[11px] font-medium text-neutral-600 hover:text-neutral-900 underline cursor-pointer"
                >
                  + Checklist Rilievo / Posa
                </button>
              </div>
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

      {/* Create Modal */}
      {isCreateOpen && (
        <Modal
          isOpen={true}
          onClose={() => setIsCreateOpen(false)}
          title="Nuova Commessa"
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!createForm.preventiveId) return;
              try {
                await createMutation.mutateAsync({
                  preventiveId: Number(createForm.preventiveId),
                  phase: createForm.phase,
                  supplierCost: parseFloat(createForm.supplierCost) || 0,
                  installationCost: parseFloat(createForm.installationCost) || 0,
                  notes: createForm.notes.trim() || null,
                });
                setIsCreateOpen(false);
                setCreateForm({
                  preventiveId: "",
                  phase: "rilievo",
                  supplierCost: "0",
                  installationCost: "0",
                  notes: "",
                });
              } catch (err) {
                console.error("Errore creazione commessa:", err);
              }
            }}
            className="space-y-4 text-xs"
          >
            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Preventivo collegato *
              </label>
              <select
                required
                value={createForm.preventiveId}
                onChange={(e) =>
                  setCreateForm((prev) => ({ ...prev, preventiveId: e.target.value }))
                }
                className="ui-input w-full"
              >
                <option value="">Seleziona un preventivo...</option>
                {(preventiviQuery.data ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.quoteNumber} — € {Number(p.totalAmount ?? 0).toFixed(2)}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block font-medium text-neutral-700 mb-1">
                  Fase iniziale
                </label>
                <input
                  type="text"
                  list="commessa-initial-phases"
                  value={createForm.phase}
                  onChange={(e) =>
                    setCreateForm((prev) => ({
                      ...prev,
                      phase: e.target.value,
                    }))
                  }
                  placeholder="Es. rilievo, sopralluogo, ..."
                  maxLength={50}
                  required
                  className="ui-input w-full"
                />
                <datalist id="commessa-initial-phases">
                  {COMMESSA_PHASES.map((ph) => (
                    <option key={ph} value={ph}>
                      {PHASE_CONFIG[ph].label}
                    </option>
                  ))}
                </datalist>
              </div>
              <div>
                <label className="block font-medium text-neutral-700 mb-1">
                  Costo fornitore (€)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={createForm.supplierCost}
                  onChange={(e) =>
                    setCreateForm((prev) => ({ ...prev, supplierCost: e.target.value }))
                  }
                  className="ui-input w-full"
                />
              </div>
              <div>
                <label className="block font-medium text-neutral-700 mb-1">
                  Costo posa (€)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={createForm.installationCost}
                  onChange={(e) =>
                    setCreateForm((prev) => ({
                      ...prev,
                      installationCost: e.target.value,
                    }))
                  }
                  className="ui-input w-full"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Note operative
              </label>
              <textarea
                rows={3}
                value={createForm.notes}
                onChange={(e) =>
                  setCreateForm((prev) => ({ ...prev, notes: e.target.value }))
                }
                placeholder="Dettagli per rilievo o posa..."
                className="ui-input w-full"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-200">
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="px-3 py-1.5 text-xs rounded-md border border-neutral-300 text-neutral-700 hover:bg-neutral-50"
              >
                Annulla
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="px-4 py-1.5 text-xs font-semibold rounded-md bg-[#111317] text-white hover:bg-[#1f232b] disabled:opacity-50"
              >
                {createMutation.isPending ? "Creazione..." : "Crea Commessa"}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
