"use client";

import React from "react";

export interface AlertPopupState {
  title: string;
  message: string;
  variant?: "error" | "warning" | "info";
}

interface AlertPopupProps {
  alert: AlertPopupState | null;
  onClose: () => void;
}

export function AlertPopup({ alert, onClose }: AlertPopupProps) {
  if (!alert) return null;

  const variant = alert.variant ?? "error";
  const badgeCls =
    variant === "error"
      ? "bg-red-500/20 text-red-200 border-red-400/35"
      : variant === "warning"
        ? "bg-amber-500/20 text-amber-200 border-amber-400/35"
        : "bg-blue-500/20 text-blue-200 border-blue-400/35";

  const badgeLabel =
    variant === "error"
      ? "Errore"
      : variant === "warning"
        ? "Avviso"
        : "Informazione";

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#061020]/70 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        className="modal-theme-scope w-full max-w-md rounded-xl border border-[#254675] bg-[#152e54] p-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <span
              className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${badgeCls}`}
            >
              {badgeLabel}
            </span>
            <h3 className="text-base font-semibold text-[#f8fafc]">
              {alert.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-[#93b4dc] hover:bg-[#1b3966] hover:text-white"
            aria-label="Chiudi"
          >
            ✕
          </button>
        </div>

        <p className="whitespace-pre-line text-sm text-[#dbeafe] leading-relaxed">
          {alert.message}
        </p>

        <div className="flex justify-end pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#2563eb] border border-[#3b82f6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#3b82f6] transition-colors cursor-pointer"
          >
            Chiudi
          </button>
        </div>
      </div>
    </div>
  );
}
