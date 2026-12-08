import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0f2342] p-6">
      <div className="max-w-md w-full bg-[#152e54] rounded-2xl border border-[#254675] p-8 text-center space-y-4 shadow-xl">
        <p className="text-xs font-bold tracking-widest uppercase text-[#93b4dc]">
          Errore 404
        </p>
        <h2 className="text-lg font-bold text-[#f8fafc]">Pagina non trovata</h2>
        <p className="text-xs text-[#cbd5e1]">
          La risorsa richiesta non esiste o il link potrebbe essere scaduto.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="inline-block px-4 py-2 text-xs font-semibold rounded-lg bg-[#2563eb] border border-[#3b82f6] text-white hover:bg-[#3b82f6]"
          >
            Torna alla Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
