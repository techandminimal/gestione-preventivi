"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "@/lib/auth-client";

const inputClass =
  "ui-input";
const labelClass = "text-xs font-semibold text-slate-700";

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
        className="ui-button-primary w-full"
      >
        {loading ? "Accesso in corso..." : "Accedi"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="min-h-screen bg-[#202c29] flex items-center justify-center px-4 py-10 relative overflow-hidden">
      <div aria-hidden="true" className="absolute inset-0 opacity-[.08]" style={{ backgroundImage: "linear-gradient(rgba(255,255,255,.18) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.18) 1px, transparent 1px)", backgroundSize: "64px 64px" }} />
      <div className="relative w-full max-w-[420px] border border-[#d9d8cf] bg-[#fffefa] p-8 sm:p-10 shadow-2xl">
        <div className="mb-9 flex items-center gap-3">
          <div className="h-10 w-10 border border-[#b89b68]/50 bg-[#29463d] text-[#d0b989] flex items-center justify-center font-semibold tracking-tight">
            T<span className="text-white">&amp;</span>M
          </div>
          <div className="text-[10px] uppercase tracking-[.16em] text-[#777d75]">Studio digitale</div>
        </div>
        <div className="mb-6 space-y-1">
          <h1 className="text-xl font-semibold tracking-tight text-[#202c29]">
            Bentornato
          </h1>
          <p className="text-sm text-[#74766f] mt-1">
            Accedi alla gestione clienti e preventivi.
          </p>
        </div>
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
