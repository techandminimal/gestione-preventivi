"use client";

import React, { useEffect } from "react";
import { X } from "lucide-react";
import type { ModalProps } from "@/types/components";

export function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  maxWidth = "max-w-xl",
  children,
}: ModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) {
      document.body.style.overflow = "hidden";
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.body.style.overflow = "unset";
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#050814]/75 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`modal-theme-scope relative w-full ${maxWidth} bg-[#0D1426]/95 text-[var(--text-primary)] rounded-2xl shadow-[var(--shadow-glass)] border border-[var(--border-strong)] overflow-hidden z-10 my-auto max-h-[92vh] flex flex-col backdrop-blur-xl`}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-4 py-3.5 sm:px-6 sm:py-4 border-b border-[var(--border)] bg-white/[0.03] shrink-0">
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-[var(--text-primary)]">
              {title}
            </h3>
            {subtitle && (
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {subtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi"
            className="text-[var(--text-muted)] hover:text-white p-1.5 rounded-xl hover:bg-[var(--surface-elevated)] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" strokeWidth={1.6} />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
