"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "@/lib/auth-client";

const inputClass =
  "w-full rounded-md border border-[#dedfd9] bg-white px-3 py-2.5 text-sm text-[#20211f] outline-none transition focus:border-[#789184] focus:ring-2 focus:ring-[#355b4c]/10";
const labelClass = "text-xs font-medium text-[#565952]";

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
    } catch (err: any) {
      console.error("Login error:", err);
      setError(
        err?.message ||
          "Errore di connessione durante l'accesso. Verifica che il server sia attivo e riprova."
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
        className="w-full rounded-md bg-[#355b4c] px-3 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#294b3e] disabled:opacity-60 cursor-pointer"
      >
        {loading ? "Accesso in corso..." : "Accedi"}
      </button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#f7f7f5] px-4">
      <div className="w-full max-w-sm rounded-lg border border-[#e5e5e0] bg-white p-7 sm:p-8">
        <div className="mb-6 space-y-1">
          <h1 className="text-base font-semibold tracking-tight text-[#20211f]">
            Sistema Gestione Preventivi
          </h1>
          <p className="text-sm text-[#74766f]">
            Accesso riservato
          </p>
        </div>
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  );
}
