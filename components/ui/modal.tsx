"use client";

import React, { useEffect } from "react";
import { IconX } from "./icons";
import type { ModalProps } from "@/types/components";

export function Modal({ isOpen, onClose, title, subtitle, maxWidth = "max-w-xl", children }: ModalProps) {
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
        className="fixed inset-0 bg-[#061020]/70 backdrop-blur-xs transition-opacity"
        onClick={onClose}
      />

      {/* Modal Dialog */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`modal-theme-scope relative w-full ${maxWidth} bg-[#152e54] text-[#f8fafc] rounded-xl shadow-2xl border border-[#254675] overflow-hidden z-10 my-auto max-h-[92vh] flex flex-col`}
      >
        {/* Header */}
        <div className="flex items-start justify-between px-4 py-3.5 sm:px-6 sm:py-4 border-b border-[#254675] bg-[#0c1d38] shrink-0">
          <div>
            <h3 className="text-base sm:text-lg font-semibold text-[#f8fafc]">{title}</h3>
            {subtitle && (
              <p className="text-xs text-[#93b4dc] mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Chiudi"
            className="text-[#93b4dc] hover:text-white p-1.5 rounded-lg hover:bg-[#1b3966] transition-colors cursor-pointer"
          >
            <IconX className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto bg-[#152e54]">{children}</div>
      </div>
    </div>
  );
}
