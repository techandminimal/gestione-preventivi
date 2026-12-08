"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "@/lib/auth-client";

const inputClass = "ui-input w-full";
const labelClass = "block text-xs font-semibold text-[#dbeafe]";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
        <div className="relative">
          <input
            id="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`${inputClass} pr-10`}
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Nascondi password" : "Mostra password"}
            aria-pressed={showPassword}
            className="absolute inset-y-0 right-0 flex items-center px-3 text-[#93b4dc] hover:text-white cursor-pointer"
          >
            {showPassword ? (
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                <path d="m1 1 22 22" />
                <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
              </svg>
            ) : (
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="rounded-md border border-red-400/40 bg-red-500/15 px-3 py-2 text-xs text-red-200">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-2.5 px-4 rounded-lg bg-[#2563eb] border border-[#3b82f6] text-white text-sm font-semibold hover:bg-[#3b82f6] shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
      >
        {loading ? "Accesso in corso..." : "Accedi"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main
      className="min-h-screen flex items-center justify-center px-4 py-10"
      style={{
        background:
          "linear-gradient(145deg, #0a192f 0%, #0f2342 55%, #132c52 100%)",
      }}
    >
      <div className="w-full max-w-[400px] rounded-2xl border border-[#254675] bg-[#152e54] text-[#f8fafc] p-8 shadow-2xl">
        <div className="mb-7 flex items-center gap-3 pb-5 border-b border-[#254675]">
          <div className="h-9 w-9 rounded-lg bg-[#2563eb] border border-[#60a5fa]/40 text-white flex items-center justify-center font-semibold text-sm tracking-tight shadow-xs">
            T&amp;M
          </div>
          <div>
            <div className="text-sm font-bold text-white leading-tight">
              Gestione Preventivi
            </div>
            <div className="text-[11px] font-medium text-[#93b4dc]">
              Area riservata aziendale
            </div>
          </div>
        </div>
        <div className="mb-6 space-y-1">
          <h1 className="text-lg font-bold tracking-tight text-white">
            Bentornato
          </h1>
          <p className="text-xs text-[#93b4dc]">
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
