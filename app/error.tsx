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
    <div className="min-h-screen flex items-center justify-center bg-[#f2f4f7] p-6">
      <div className="max-w-md w-full bg-white rounded-2xl border border-neutral-200 p-8 text-center space-y-4 shadow-sm">
        <h2 className="text-lg font-bold text-neutral-900">
          Si è verificato un errore imprevisto
        </h2>
        <p className="text-xs text-neutral-600">
          L&apos;operazione non è andata a buon fine. Puoi riprovare oppure tornare alla
          dashboard principale.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#111317] text-white hover:bg-[#1f232b] cursor-pointer"
          >
            Riprova
          </button>
          <Link
            href="/"
            className="px-4 py-2 text-xs font-medium rounded-lg border border-neutral-300 text-neutral-700 hover:bg-neutral-50"
          >
            Torna alla Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
