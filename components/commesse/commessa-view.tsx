"use client";

import React, { useMemo, useState } from "react";
import {
  useCommesse,
  useCreateCommessa,
  useUpdateCommessa,
  useDeleteCommessa,
  useCommessaPhases,
  useSaveCommessaPhases,
  type CommessaPhaseItem,
} from "@/hooks/queries/use-commesse";
import { usePreventivi } from "@/hooks/queries/use-preventivi";
import { QueryResult } from "@/components/query-state/query-result";
import { Modal } from "@/components/ui/modal";
import { CommessaPhasesModal } from "./commessa-phases-modal";
import { PHASE_CONFIG } from "./commessa-helpers";
import { downloadCsv } from "@/lib/csv-export";
import { IconSearch } from "@/components/ui/icons";
import {
  COMMESSA_PHASES,
  type CommessaPhase,
  type CommessaWithRelations,
} from "@/types/commessa";

const DEFAULT_PHASES: CommessaPhaseItem[] = COMMESSA_PHASES.map((key) => ({
  key,
  label: PHASE_CONFIG[key].label,
}));

export function CommessaView() {
  const commesseQuery = useCommesse();
  const preventiviQuery = usePreventivi();
  const phasesQuery = useCommessaPhases();
  const createMutation = useCreateCommessa();
  const updateMutation = useUpdateCommessa();
  const deleteMutation = useDeleteCommessa();
  const savePhasesMutation = useSaveCommessaPhases();

  const activePhases: CommessaPhaseItem[] = useMemo(
    () => (phasesQuery.data && phasesQuery.data.length > 0 ? phasesQuery.data : DEFAULT_PHASES),
    [phasesQuery.data]
  );

  const [search, setSearch] = useState("");
  const [phaseFilter, setPhaseFilter] = useState<string>("all");
  const [isPhasesModalOpen, setIsPhasesModalOpen] = useState(false);
  const [editablePhases, setEditablePhases] = useState<CommessaPhaseItem[]>([]);

  // Modale creazione
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createPreventiveId, setCreatePreventiveId] = useState<string>("");
  const [createNotes, setCreateNotes] = useState("");

  // Modale dettaglio/modifica essenziale
  const [editing, setEditing] = useState<CommessaWithRelations | null>(null);
  const [editPhase, setEditPhase] = useState<string>("rilievo");
  const [editSupplierCost, setEditSupplierCost] = useState("0");
  const [editInstallationCost, setEditInstallationCost] = useState("0");
  const [editNotes, setEditNotes] = useState("");

  const availablePreventivi = useMemo(() => {
    const all = preventiviQuery.data ?? [];
    const usedIds = new Set((commesseQuery.data ?? []).map((c) => c.preventiveId));
    return all.filter((p) => p.status === "accepted" && !usedIds.has(p.id));
  }, [preventiviQuery.data, commesseQuery.data]);

  const filteredCommesse = useMemo(() => {
    const list = commesseQuery.data ?? [];
    return list.filter((c) => {
      if (phaseFilter !== "all" && c.phase !== phaseFilter) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        c.code.toLowerCase().includes(q) ||
        (c.preventive?.customer?.name ?? "").toLowerCase().includes(q) ||
        (c.notes ?? "").toLowerCase().includes(q)
      );
    });
  }, [commesseQuery.data, phaseFilter, search]);

  const openEdit = (c: CommessaWithRelations) => {
    setEditing(c);
    setEditPhase(c.phase);
    setEditSupplierCost(c.supplierCost ?? "0");
    setEditInstallationCost(c.installationCost ?? "0");
    setEditNotes(c.notes ?? "");
  };

  const handleQuickPhase = (c: CommessaWithRelations, nextPhase: string) => {
    if (c.phase === nextPhase) return;
    updateMutation.mutate({
      id: c.id,
      data: { phase: nextPhase as CommessaPhase },
    });
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await updateMutation.mutateAsync({
      id: editing.id,
      data: {
        phase: editPhase as CommessaPhase,
        supplierCost: parseFloat(editSupplierCost) || 0,
        installationCost: parseFloat(editInstallationCost) || 0,
        notes: editNotes || undefined,
      },
    });
    setEditing(null);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createPreventiveId) return;
    await createMutation.mutateAsync({
      preventiveId: Number(createPreventiveId),
      phase: (activePhases[0]?.key ?? "rilievo") as CommessaPhase,
      notes: createNotes || undefined,
    });
    setCreatePreventiveId("");
    setCreateNotes("");
    setIsCreateOpen(false);
  };

  const handleDelete = (c: CommessaWithRelations) => {
    if (!confirm(`Eliminare la commessa ${c.code}?`)) return;
    deleteMutation.mutate(c.id);
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#111317] tracking-tight">Commesse</h1>
          <p className="text-xs text-neutral-500 mt-0.5">
            Clicca su una fase per aggiornare subito lo stato del lavoro.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              downloadCsv(
                `commesse-${new Date().toISOString().slice(0, 10)}.csv`,
                ["Codice", "Cliente", "Fase", "Ricavo (€)", "Costo Fornitura (€)", "Costo Posa (€)", "Note"],
                filteredCommesse.map((c) => [
                  c.code,
                  c.preventive?.customer?.name ?? "",
                  c.phase,
                  c.preventive?.totalAmount ?? "0",
                  c.supplierCost ?? "0",
                  c.installationCost ?? "0",
                  c.notes ?? "",
                ])
              )
            }
            className="px-3 py-2 rounded-lg border border-neutral-200 bg-white text-neutral-700 text-xs font-medium hover:bg-neutral-50 cursor-pointer"
          >
            Esporta CSV
          </button>
          <button
            type="button"
            onClick={() => {
              setEditablePhases(activePhases.map((p) => ({ ...p })));
              setIsPhasesModalOpen(true);
            }}
            className="px-3 py-2 rounded-lg border border-neutral-200 bg-white text-neutral-700 text-xs font-medium hover:bg-neutral-50 cursor-pointer"
          >
            Gestisci Fasi
          </button>
          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="px-3.5 py-2 rounded-lg bg-[#111317] text-white text-xs font-semibold hover:bg-[#1f232b] cursor-pointer"
          >
            + Nuova Commessa
          </button>
        </div>
      </div>

      {/* Filtri + Ricerca */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setPhaseFilter("all")}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
              phaseFilter === "all"
                ? "bg-[#111317] text-white"
                : "bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-50"
            }`}
          >
            Tutte ({(commesseQuery.data ?? []).length})
          </button>
          {activePhases.map((p) => {
            const count = (commesseQuery.data ?? []).filter((c) => c.phase === p.key).length;
            return (
              <button
                key={p.key}
                type="button"
                onClick={() => setPhaseFilter(p.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer ${
                  phaseFilter === p.key
                    ? "bg-[#111317] text-white"
                    : "bg-white border border-neutral-200 text-neutral-600 hover:bg-neutral-50"
                }`}
              >
                {p.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-64">
          <IconSearch className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cerca codice o cliente..."
            className="ui-input w-full pl-9 text-xs"
          />
        </div>
      </div>

      {/* Lista Commesse */}
      <QueryResult query={commesseQuery}>
        {() =>
          filteredCommesse.length === 0 ? (
            <div className="bg-white rounded-xl border border-neutral-200 p-10 text-center text-xs text-neutral-500">
              Nessuna commessa trovata.
            </div>
          ) : (
            <div className="space-y-3">
              {filteredCommesse.map((c) => {
                const revenue = parseFloat(c.preventive?.totalAmount ?? "0") || 0;
                const costs =
                  (parseFloat(c.supplierCost ?? "0") || 0) +
                  (parseFloat(c.installationCost ?? "0") || 0);
                const margin = revenue - costs;
                const currentIdx = activePhases.findIndex((p) => p.key === c.phase);

                return (
                  <div
                    key={c.id}
                    className="bg-white rounded-xl border border-neutral-200 p-4 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-[#111317]">
                            {c.code}
                          </span>
                          <span className="text-sm font-semibold text-neutral-900">
                            {c.preventive?.customer?.name ?? "Cliente"}
                          </span>
                        </div>
                        {c.notes && (
                          <p className="text-xs text-neutral-500 mt-0.5 line-clamp-1">
                            {c.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-4 text-xs">
                        <div className="text-right">
                          <span className="text-neutral-400 block text-[10px]">Ricavo</span>
                          <span className="font-semibold text-neutral-900">
                            € {revenue.toLocaleString("it-IT", { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="text-neutral-400 block text-[10px]">Margine</span>
                          <span
                            className={`font-semibold ${
                              margin >= 0 ? "text-emerald-600" : "text-red-600"
                            }`}
                          >
                            € {margin.toLocaleString("it-IT", { minimumFractionDigits: 2 })}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(c)}
                            className="px-2.5 py-1.5 rounded-lg border border-neutral-200 text-neutral-700 hover:bg-neutral-50 font-medium cursor-pointer"
                          >
                            Dettagli
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(c)}
                            className="px-2.5 py-1.5 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 font-medium cursor-pointer"
                          >
                            Elimina
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Barra fasi 1-click */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pt-1 border-t border-neutral-100">
                      {activePhases.map((p, idx) => {
                        const isCurrent = p.key === c.phase;
                        const isDone = currentIdx >= 0 && idx < currentIdx;
                        return (
                          <button
                            key={p.key}
                            type="button"
                            disabled={updateMutation.isPending}
                            onClick={() => handleQuickPhase(c, p.key)}
                            className={`px-2.5 py-1 rounded-md text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                              isCurrent
                                ? "bg-[#111317] text-white"
                                : isDone
                                  ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                  : "bg-neutral-50 text-neutral-500 border border-neutral-200 hover:bg-neutral-100"
                            }`}
                          >
                            {idx + 1}. {p.label} {isDone ? "✓" : ""}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )
        }
      </QueryResult>

      {/* Modale Dettagli Essenziale */}
      {editing && (
        <Modal
          isOpen={true}
          onClose={() => setEditing(null)}
          title={`Commessa ${editing.code}`}
        >
          <form onSubmit={handleSaveEdit} className="space-y-4 text-xs">
            <div>
              <label className="block font-medium text-neutral-700 mb-1">Fase</label>
              <select
                value={editPhase}
                onChange={(e) => setEditPhase(e.target.value)}
                className="ui-input w-full"
              >
                {activePhases.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-medium text-neutral-700 mb-1">
                  Costo Fornitura (€)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={editSupplierCost}
                  onChange={(e) => setEditSupplierCost(e.target.value)}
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
                  value={editInstallationCost}
                  onChange={(e) => setEditInstallationCost(e.target.value)}
                  className="ui-input w-full"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-neutral-700 mb-1">Note</label>
              <textarea
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Annotazioni operative..."
                className="ui-input w-full"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-3 py-1.5 rounded-md border border-neutral-300 text-neutral-700 hover:bg-neutral-50 cursor-pointer"
              >
                Annulla
              </button>
              <button
                type="submit"
                disabled={updateMutation.isPending}
                className="px-4 py-1.5 rounded-md bg-[#111317] text-white font-semibold hover:bg-[#1f232b] disabled:opacity-50 cursor-pointer"
              >
                {updateMutation.isPending ? "Salvataggio..." : "Salva"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modale Nuova Commessa */}
      {isCreateOpen && (
        <Modal
          isOpen={true}
          onClose={() => setIsCreateOpen(false)}
          title="Nuova Commessa"
        >
          <form onSubmit={handleCreate} className="space-y-4 text-xs">
            <div>
              <label className="block font-medium text-neutral-700 mb-1">
                Preventivo Accettato *
              </label>
              <select
                required
                value={createPreventiveId}
                onChange={(e) => setCreatePreventiveId(e.target.value)}
                className="ui-input w-full"
              >
                <option value="">Seleziona preventivo...</option>
                {availablePreventivi.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.quoteNumber} — € {p.totalAmount}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-medium text-neutral-700 mb-1">Note</label>
              <textarea
                rows={3}
                value={createNotes}
                onChange={(e) => setCreateNotes(e.target.value)}
                placeholder="Annotazioni iniziali..."
                className="ui-input w-full"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsCreateOpen(false)}
                className="px-3 py-1.5 rounded-md border border-neutral-300 text-neutral-700 hover:bg-neutral-50 cursor-pointer"
              >
                Annulla
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="px-4 py-1.5 rounded-md bg-[#111317] text-white font-semibold hover:bg-[#1f232b] disabled:opacity-50 cursor-pointer"
              >
                {createMutation.isPending ? "Creazione..." : "Crea Commessa"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modale Gestione Fasi */}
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
