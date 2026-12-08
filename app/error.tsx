"use client";

import React from "react";
import Link from "next/link";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0f2342] p-6">
      <div className="max-w-md w-full bg-[#152e54] rounded-2xl border border-[#254675] p-8 text-center space-y-4 shadow-xl">
        <h2 className="text-lg font-bold text-[#f8fafc]">
          Si è verificato un errore imprevisto
        </h2>
        <p className="text-xs text-[#cbd5e1]">
          L&apos;operazione non è andata a buon fine. Puoi riprovare oppure tornare alla
          dashboard principale.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#2563eb] border border-[#3b82f6] text-white hover:bg-[#3b82f6] cursor-pointer"
          >
            Riprova
          </button>
          <Link
            href="/"
            className="px-4 py-2 text-xs font-medium rounded-lg border border-[#355e96] bg-[#183561] text-[#e2e8f0] hover:bg-[#1f4278]"
          >
            Torna alla Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
