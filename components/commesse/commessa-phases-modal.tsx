"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/modal";
import type { CommessaPhaseItem } from "@/hooks/queries/use-commesse";

interface CommessaPhasesModalProps {
  initialPhases: CommessaPhaseItem[];
  isSaving: boolean;
  onClose: () => void;
  onSave: (phases: CommessaPhaseItem[]) => Promise<void>;
}

export function CommessaPhasesModal({
  initialPhases,
  isSaving,
  onClose,
  onSave,
}: CommessaPhasesModalProps) {
  const [editablePhases, setEditablePhases] = useState<CommessaPhaseItem[]>(initialPhases);
  const [newPhaseLabel, setNewPhaseLabel] = useState("");

  return (
    <Modal isOpen={true} onClose={onClose} title="Gestisci Fasi Commessa">
      <div className="space-y-4 text-xs">
        <p className="text-neutral-600">
          Aggiungi, rinomina, riordina o rimuovi le fasi della pipeline commesse.
        </p>
        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {editablePhases.map((ph, idx) => (
            <div
              key={`${ph.key}-${idx}`}
              className="flex items-center gap-2 bg-neutral-50 p-2 rounded-lg border border-neutral-200"
            >
              <input
                type="text"
                value={ph.label}
                onChange={(e) => {
                  const val = e.target.value;
                  setEditablePhases((prev) =>
                    prev.map((item, i) => (i === idx ? { ...item, label: val } : item))
                  );
                }}
                className="ui-input flex-1 text-xs"
                placeholder="Nome fase"
              />
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => {
                  setEditablePhases((prev) => {
                    const next = [...prev];
                    [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                    return next;
                  });
                }}
                className="px-2 py-1 rounded border border-neutral-200 bg-white text-neutral-600 disabled:opacity-40 cursor-pointer"
                title="Sposta su"
              >
                ↑
              </button>
              <button
                type="button"
                disabled={idx === editablePhases.length - 1}
                onClick={() => {
                  setEditablePhases((prev) => {
                    const next = [...prev];
                    [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                    return next;
                  });
                }}
                className="px-2 py-1 rounded border border-neutral-200 bg-white text-neutral-600 disabled:opacity-40 cursor-pointer"
                title="Sposta giù"
              >
                ↓
              </button>
              <button
                type="button"
                disabled={editablePhases.length <= 1}
                onClick={() => {
                  setEditablePhases((prev) => prev.filter((_, i) => i !== idx));
                }}
                className="px-2 py-1 rounded border border-red-200 bg-white text-red-600 hover:bg-red-50 disabled:opacity-40 cursor-pointer"
                title="Elimina fase"
              >
                ✕
              </button>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-neutral-200">
          <input
            type="text"
            value={newPhaseLabel}
            onChange={(e) => setNewPhaseLabel(e.target.value)}
            placeholder="Nuova fase (es. Sopralluogo)"
            className="ui-input flex-1 text-xs"
          />
          <button
            type="button"
            onClick={() => {
              const label = newPhaseLabel.trim();
              if (!label) return;
              const key =
                label
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, "_")
                  .replace(/^_|_$/g, "") || `fase_${Date.now()}`;
              setEditablePhases((prev) => [...prev, { key, label }]);
              setNewPhaseLabel("");
            }}
            className="px-3 py-1.5 rounded-md bg-neutral-800 text-white text-xs font-medium hover:bg-neutral-900 cursor-pointer"
          >
            + Aggiungi
          </button>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 text-xs rounded-md border border-neutral-300 text-neutral-700 hover:bg-neutral-50 cursor-pointer"
          >
            Annulla
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={async () => {
              await onSave(editablePhases.filter((p) => p.label.trim().length > 0));
              onClose();
            }}
            className="px-4 py-1.5 text-xs font-semibold rounded-md bg-[#111317] text-white hover:bg-[#1f232b] disabled:opacity-50 cursor-pointer"
          >
            {isSaving ? "Salvataggio..." : "Salva Fasi"}
          </button>
        </div>
      </div>
    </Modal>
  );
}
