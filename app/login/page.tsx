"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "@/lib/auth-client";

const inputClass = "ui-input w-full";
const labelClass = "block text-xs font-semibold text-[var(--text-primary)]";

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
            className="absolute inset-y-0 right-0 flex items-center px-3 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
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
        className="ui-button-primary w-full justify-center disabled:opacity-50"
      >
        {loading ? "Accesso in corso..." : "Accedi"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main
      className="relative min-h-screen flex items-center justify-center overflow-hidden bg-[var(--bg-base)] px-4 py-10 text-[var(--text-primary)]"
      style={{
        background:
          "radial-gradient(circle at 18% 18%, rgba(30, 58, 138, 0.3), transparent 34%), radial-gradient(circle at 82% 82%, rgba(59, 42, 143, 0.24), transparent 34%), var(--bg-base)",
      }}
    >
      <div className="surface-card relative w-full max-w-[420px] rounded-2xl p-8 shadow-[var(--shadow-glass)] backdrop-blur-xl">
        <div className="mb-7 flex items-center gap-3 border-b border-[var(--border)] pb-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#7C9CF5]/35 bg-[#4F7FEA]/20 shadow-[0_0_20px_rgba(79,127,234,0.28)]">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M12 3L4 20H8.5L12 12.2L15.5 20H20L12 3Z" fill="url(#loginBrandGrad)" />
              <defs>
                <linearGradient id="loginBrandGrad" x1="4" y1="3" x2="20" y2="20" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#93B4FF" />
                  <stop offset="1" stopColor="#4F7FEA" />
                </linearGradient>
              </defs>
            </svg>
          </div>
          <div>
            <div className="text-sm font-semibold tracking-tight text-[var(--text-primary)]">
              Tech&amp;Minimal
            </div>
            <div className="text-[11px] font-medium leading-tight text-[var(--text-muted)]">
              Gestione Preventivi
            </div>
          </div>
        </div>
        <div className="mb-6 space-y-1">
          <h1 className="text-lg font-semibold tracking-tight text-[var(--text-primary)]">
            Bentornato
          </h1>
          <p className="text-xs text-[var(--text-muted)]">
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
