"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "@/lib/auth-client";

const inputClass = "ui-input w-full";
const labelClass = "block text-xs font-medium text-neutral-700";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await signIn.email({ email: email.trim(), password });

      if (res?.error) {
        setError(res.error.message || "Email o password non corretti.");
        setLoading(false);
        return;
      }

      // Redirect solo verso percorsi interni (evita open redirect)
      const next = searchParams.get("next");
      const target = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
      router.replace(target);
      router.refresh();
    } catch (err: unknown) {
      console.error("Login error:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Errore di connessione durante l'accesso. Verifica che il server sia attivo e riprova."
      );
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="email" className={labelClass}>Email</label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
          placeholder="nome@azienda.it"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="password" className={labelClass}>Password</label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputClass}
        />
      </div>

      {error && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-2.5 px-4 rounded-lg bg-[#111317] text-white text-sm font-medium hover:bg-[#1f232b] transition-colors disabled:opacity-50 cursor-pointer"
      >
        {loading ? "Accesso in corso..." : "Accedi"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-neutral-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-[400px] rounded-xl border border-neutral-200/80 bg-white p-8 shadow-sm">
        <div className="mb-7 flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-[#111317] text-white flex items-center justify-center font-semibold text-sm tracking-tight">
            T&amp;M
          </div>
          <div>
            <div className="text-sm font-semibold text-neutral-900 leading-tight">
              Gestione Preventivi
            </div>
            <div className="text-[11px] text-neutral-500">
              Area riservata
            </div>
          </div>
        </div>
        <div className="mb-6 space-y-1">
          <h1 className="text-lg font-semibold tracking-tight text-neutral-900">
            Bentornato
          </h1>
          <p className="text-xs text-neutral-500">
            Accedi per gestire clienti, preventivi e commesse.
          </p>
        </div>
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
