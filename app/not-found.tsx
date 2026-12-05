import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f2f4f7] p-6">
      <div className="max-w-md w-full bg-white rounded-2xl border border-neutral-200 p-8 text-center space-y-4 shadow-sm">
        <p className="text-xs font-bold tracking-widest uppercase text-neutral-400">
          Errore 404
        </p>
        <h2 className="text-lg font-bold text-neutral-900">Pagina non trovata</h2>
        <p className="text-xs text-neutral-600">
          La risorsa richiesta non esiste o il link potrebbe essere scaduto.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-block px-4 py-2 text-xs font-semibold rounded-lg bg-[#111317] text-white hover:bg-[#1f232b]"
          >
            Torna alla Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
