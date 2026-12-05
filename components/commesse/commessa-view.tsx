"use client";

import React, { useState, useMemo } from "react";
import {
  useCommesse,
  useCreateCommessa,
  useUpdateCommessa,
  useDeleteCommessa,
  useCommessaPhases,
  useSaveCommessaPhases,
  type CommessaPhaseItem,
} from "@/hooks/queries/use-commesse";
import { usePayments } from "@/hooks/queries/use-payments";
import { usePreventivi } from "@/hooks/queries/use-preventivi";
import { QueryResult } from "@/components/query-state/query-result";
import { Modal } from "@/components/ui/modal";
import { CommessaPhasesModal } from "./commessa-phases-modal";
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
import {
  PHASE_CONFIG,
  formatDate,
  formatDateForInput,
  parseTasksFromNotes,
  toggleTaskInNotes,
  addTaskToNotes,
} from "./commessa-helpers";
import type { UpdateCommessaInput } from "@/schemas/commessa";

export function CommessaView() {
  const [search, setSearch] = useState("");
  const [selectedPhase, setSelectedPhase] = useState<string>("all");
  const [viewMode, setViewMode] = useState<"list" | "kanban">("list");
  const [editingCommessa, setEditingCommessa] = useState<CommessaWithRelations | null>(null);

  const commesseQuery = useCommesse();
  const paymentsQuery = usePayments();
  const preventiviQuery = usePreventivi();
  const phasesQuery = useCommessaPhases();
  const createMutation = useCreateCommessa();
  const updateMutation = useUpdateCommessa();
  const deleteMutation = useDeleteCommessa();
  const savePhasesMutation = useSaveCommessaPhases();

  const [isPhasesModalOpen, setIsPhasesModalOpen] = useState(false);
  const [selectedStepPhase, setSelectedStepPhase] = useState<string | null>(null);
  const [editablePhases, setEditablePhases] = useState<CommessaPhaseItem[]>([]);
  const [draggedCommessaId, setDraggedCommessaId] = useState<number | null>(null);
  const [dragOverPhase, setDragOverPhase] = useState<string | null>(null);

  const activePhases: CommessaPhaseItem[] = useMemo(() => {
    if (phasesQuery.data && phasesQuery.data.length > 0) {
      return phasesQuery.data;
    }
    return COMMESSA_PHASES.map((k, idx) => ({
      key: k,
      label: PHASE_CONFIG[k].label,
      position: idx,
    }));
  }, [phasesQuery.data]);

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

        {/* Status Counter + View Toggle + Phases + Create */}
        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-auto">
          <div className="flex items-center gap-2 text-xs font-medium text-neutral-600 bg-neutral-100 px-3 py-1.5 rounded-full">
            <span>Totale: <strong>{commesse.length}</strong></span>
            <span>·</span>
            <span className="text-emerald-700">Completate: <strong>{commesse.filter(c => c.phase === "completata").length}</strong></span>
          </div>
          <div className="inline-flex rounded-lg border border-neutral-200 bg-white p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode("list")}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                viewMode === "list"
                  ? "bg-[#111317] text-white"
                  : "text-neutral-600 hover:text-neutral-900"
              }`}
            >
              Lista
            </button>
            <button
              type="button"
              onClick={() => setViewMode("kanban")}
              className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer ${
                viewMode === "kanban"
                  ? "bg-[#111317] text-white"
                  : "text-neutral-600 hover:text-neutral-900"
              }`}
            >
              Kanban
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditablePhases(activePhases.map((p) => ({ ...p })));
              setIsPhasesModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-neutral-200 bg-white text-neutral-700 text-xs font-medium hover:bg-neutral-50 transition-colors cursor-pointer"
          >
            Gestisci Fasi
          </button>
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
          {activePhases.map((p) => {
            const count = commesse.filter((c) => c.phase === p.key).length;
            return (
              <option key={p.key} value={p.key}>
                {p.label} ({count})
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
        {() =>
          viewMode === "kanban" ? (
            <div className="flex gap-4 overflow-x-auto pb-4">
              {activePhases.map((phase) => {
                const columnItems = filteredCommesse.filter(
                  (c) => c.phase === phase.key
                );
                const isDragOver = dragOverPhase === phase.key;
                return (
                  <div
                    key={phase.key}
                    onDragOver={(e) => {
                      e.preventDefault();
                      if (dragOverPhase !== phase.key) {
                        setDragOverPhase(phase.key);
                      }
                    }}
                    onDragLeave={() => {
                      if (dragOverPhase === phase.key) {
                        setDragOverPhase(null);
                      }
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      setDragOverPhase(null);
                      if (draggedCommessaId !== null) {
                        const target = commesse.find((c) => c.id === draggedCommessaId);
                        if (target && target.phase !== phase.key) {
                          updateMutation.mutate({
                            id: draggedCommessaId,
                            data: { phase: phase.key },
                          });
                        }
                        setDraggedCommessaId(null);
                      }
                    }}
                    className={`min-w-[270px] w-[270px] shrink-0 rounded-xl border p-3 transition-colors ${
                      isDragOver
                        ? "border-[#111317] bg-neutral-100"
                        : "border-neutral-200 bg-neutral-50/70"
                    }`}
                  >
                    <div className="flex items-center justify-between mb-3 px-1">
                      <span className="text-xs font-semibold text-neutral-800 uppercase tracking-wide">
                        {phase.label}
                      </span>
                      <span className="text-[11px] font-medium text-neutral-500 bg-white px-2 py-0.5 rounded-full border border-neutral-200">
                        {columnItems.length}
                      </span>
                    </div>
                    <div className="space-y-2.5 min-h-[120px]">
                      {columnItems.map((c) => (
                        <div
                          key={c.id}
                          draggable
                          onDragStart={() => setDraggedCommessaId(c.id)}
                          onDragEnd={() => {
                            setDraggedCommessaId(null);
                            setDragOverPhase(null);
                          }}
                          className={`bg-white rounded-lg border border-neutral-200 p-3 shadow-xs cursor-grab active:cursor-grabbing hover:border-neutral-300 transition-all ${
                            draggedCommessaId === c.id ? "opacity-50" : ""
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-xs font-semibold text-neutral-900">
                              {c.code}
                            </span>
                            <button
                              type="button"
                              onClick={() => openEditModal(c)}
                              className="text-neutral-400 hover:text-neutral-700 p-0.5 cursor-pointer"
                              title="Modifica commessa"
                            >
                              <IconEdit className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <p className="text-xs text-neutral-700 font-medium truncate">
                            {c.preventive?.customer?.name || "Cliente N/D"}
                          </p>
                          <p className="text-[11px] text-neutral-500 mt-0.5">
                            Prev. {c.preventive?.quoteNumber || "-"}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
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
          )
        }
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
                {activePhases.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Stepper orizzontale fasi personalizzate */}
            {(() => {
              const currentStepKey = selectedStepPhase ?? formState.phase;
              const currentPhaseObj =
                activePhases.find((p) => p.key === currentStepKey) ?? activePhases[0];
              const dateFieldMap: Record<
                string,
                { planned: keyof typeof formState; actual: keyof typeof formState }
              > = {
                rilievo: { planned: "rilievoPlannedAt", actual: "rilievoActualAt" },
                produzione: { planned: "produzionePlannedAt", actual: "produzioneActualAt" },
                consegna: { planned: "consegnaPlannedAt", actual: "consegnaActualAt" },
                posa: { planned: "posaPlannedAt", actual: "posaActualAt" },
              };
              const activeFields = currentPhaseObj ? dateFieldMap[currentPhaseObj.key] : undefined;
              const todayStr = new Date().toISOString().split("T")[0];

              return (
                <div className="space-y-3">
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                    {activePhases.map((p, idx) => {
                      const isSelected = p.key === currentPhaseObj?.key;
                      const isCurrent = p.key === formState.phase;
                      const fields = dateFieldMap[p.key];
                      const isDone = fields ? Boolean(formState[fields.actual]) : false;

                      return (
                        <button
                          key={p.key}
                          type="button"
                          onClick={() => setSelectedStepPhase(p.key)}
                          className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                            isSelected
                              ? "bg-[#111317] text-white border-[#111317]"
                              : isDone
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                                : isCurrent
                                  ? "bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100"
                                  : "bg-neutral-50 text-neutral-600 border-neutral-200 hover:bg-neutral-100"
                          }`}
                        >
                          <span className="opacity-70">{idx + 1}.</span>
                          <span>{p.label}</span>
                          {isDone && !isSelected && <span>✓</span>}
                        </button>
                      );
                    })}
                  </div>

                  {currentPhaseObj && (
                    <div className="p-3 bg-neutral-50 rounded-lg border border-neutral-200 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-neutral-800">
                          {currentPhaseObj.label}
                        </span>
                        <div className="flex items-center gap-2">
                          {activeFields && (
                            <button
                              type="button"
                              onClick={() => {
                                const currentIdx = activePhases.findIndex(
                                  (p) => p.key === currentPhaseObj.key
                                );
                                const nextPhase = activePhases[currentIdx + 1];
                                setFormState((prev) => ({
                                  ...prev,
                                  [activeFields.actual]: todayStr,
                                  ...(nextPhase
                                    ? { phase: nextPhase.key as CommessaPhase }
                                    : {}),
                                }));
                                if (nextPhase) setSelectedStepPhase(nextPhase.key);
                              }}
                              className="px-2.5 py-1 rounded-md bg-emerald-600 text-white text-[11px] font-medium hover:bg-emerald-700 cursor-pointer"
                            >
                              ✓ Completa oggi
                            </button>
                          )}
                          {formState.phase !== currentPhaseObj.key && (
                            <button
                              type="button"
                              onClick={() =>
                                setFormState((prev) => ({
                                  ...prev,
                                  phase: currentPhaseObj.key as CommessaPhase,
                                }))
                              }
                              className="px-2.5 py-1 rounded-md border border-neutral-300 bg-white text-neutral-700 text-[11px] font-medium hover:bg-neutral-100 cursor-pointer"
                            >
                              Imposta attuale
                            </button>
                          )}
                        </div>
                      </div>

                      {activeFields ? (
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <label className="block text-neutral-600 mb-1">
                              Data Pianificata
                            </label>
                            <input
                              type="date"
                              value={String(formState[activeFields.planned] ?? "")}
                              onChange={(e) =>
                                setFormState((prev) => ({
                                  ...prev,
                                  [activeFields.planned]: e.target.value,
                                }))
                              }
                              className="ui-input w-full"
                            />
                          </div>
                          <div>
                            <label className="block text-neutral-600 mb-1">
                              Data Effettiva
                            </label>
                            <input
                              type="date"
                              value={String(formState[activeFields.actual] ?? "")}
                              onChange={(e) =>
                                setFormState((prev) => ({
                                  ...prev,
                                  [activeFields.actual]: e.target.value,
                                }))
                              }
                              className="ui-input w-full"
                            />
                          </div>
                        </div>
                      ) : (
                        <p className="text-[11px] text-neutral-500">
                          Fase personalizzata — usa &quot;Imposta attuale&quot; o il selettore in alto per aggiornare lo stato.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              );
            })()}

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

      {isPhasesModalOpen && (
        <CommessaPhasesModal
          initialPhases={editablePhases}
          isSaving={savePhasesMutation.isPending}
          onClose={() => setIsPhasesModalOpen(false)}
          onSave={async (phases) => {
            await savePhasesMutation.mutateAsync(phases);
          }}
        />
      )}
    </div>
  );
}
