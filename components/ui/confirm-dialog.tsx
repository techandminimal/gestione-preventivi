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
      <div
        role="alert"
        className="rounded-lg border-2 border-red-200 bg-red-50 p-4 text-red-950"
      >
        <p className="text-sm font-extrabold uppercase tracking-wide text-red-700">
          Attenzione: eliminazione definitiva
        </p>
        <p className="mt-2 text-sm font-medium leading-6">{description}</p>
        <p className="mt-2 text-xs font-semibold text-red-700">
          Questa operazione non può essere annullata.
        </p>
      </div>
      <div className="mt-6 flex flex-col-reverse justify-end gap-2 sm:flex-row">
        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="rounded-md border border-neutral-300 bg-white px-4 py-2 text-sm font-semibold text-neutral-800 shadow-sm transition-colors duration-150 hover:border-neutral-500 hover:bg-neutral-300 hover:text-neutral-950 focus:outline-none focus:ring-2 focus:ring-neutral-400 focus:ring-offset-2 disabled:opacity-50"
        >
          Annulla
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className="rounded-md bg-red-600 px-4 py-2 text-sm font-bold text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 disabled:opacity-50"
        >
          {loading ? "Eliminazione..." : `Sì, ${confirmLabel.toLowerCase()}`}
        </button>
      </div>
    </Modal>
  );
}
