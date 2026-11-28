"use client";

import { Modal } from "./modal";
import type { ConfirmDialogProps } from "@/types/components";

export function ConfirmDialog({
  isOpen,
  title,
  description,
  confirmLabel = "Conferma",
  onCancel,
  onConfirm,
  loading = false,
}: ConfirmDialogProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      title={title}
      subtitle="Questa operazione richiede conferma"
      maxWidth="max-w-md"
    >
      <p className="text-sm text-neutral-700">{description}</p>
      <div className="mt-6 flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="px-4 py-2 text-sm text-neutral-600 hover:text-neutral-950 disabled:opacity-50"
        >
          Annulla
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-md disabled:opacity-50"
        >
          {loading ? "Operazione..." : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
