import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { isSafeMutationRequest } from "@/lib/request-security";
import { normalizeRole } from "@/lib/permissions";

// ---------------------------------------------------------------------------
// Configurazione
// ---------------------------------------------------------------------------

const IS_PRODUCTION = process.env.NODE_ENV === "production";

// Secure by default: il bypass è consentito solo fuori da produzione.
const AUTH_ENABLED = IS_PRODUCTION || process.env.AUTH_ENABLED !== "false";

const CRON_PATH = "/api/reminder/process";

const PUBLIC_PATHS = [
  "/login",
  "/api/auth",
  "/preventivo",
  "/api/public/preventivo",
];

const TECHNICIAN_BLOCKED_PATHS = [
  "/api/preventive",
  "/api/customer",
  "/api/payment",
  "/api/quote-request",
  "/api/email",
  "/api/service",
];

const REQUIRED_PRODUCTION_ENV = [
  "BETTER_AUTH_SECRET",
  "BETTER_AUTH_URL",
  "CRON_SECRET",
] as const;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const matchesPath = (pathname: string, base: string) =>
  pathname === base || pathname.startsWith(`${base}/`);

const matchesAny = (pathname: string, bases: string[]) =>
  bases.some((base) => matchesPath(pathname, base));

const jsonError = (error: string, status: number) =>
  NextResponse.json({ error }, { status });

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

function isCronRequest(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  const authorization = request.headers.get("authorization");
  return Boolean(secret && authorization && safeEqual(authorization, `Bearer ${secret}`));
}

// Calcolato una sola volta alla prima richiesta.
let productionEnvError: string | null | undefined;

function getProductionEnvError(): string | null {
  if (productionEnvError !== undefined) return productionEnvError;

  const missing = REQUIRED_PRODUCTION_ENV.filter(
    (key) => !process.env[key]?.trim()
  );

  productionEnvError = missing.length
    ? `Configurazione di produzione incompleta. Variabili mancanti: ${missing.join(", ")}`
    : null;

  return productionEnvError;
}

/** Risposta di errore per le API, redirect al login per le pagine. */
function denyAccess(
  request: NextRequest,
  apiMessage: string,
  apiStatus: number
) {
  if (request.nextUrl.pathname.startsWith("/api/")) {
    return jsonError(apiMessage, apiStatus);
  }
  return NextResponse.redirect(new URL("/login", request.url));
}

// ---------------------------------------------------------------------------
// Proxy
// ---------------------------------------------------------------------------

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isCron = pathname === CRON_PATH && isCronRequest(request);

  if (IS_PRODUCTION) {
    const envError = getProductionEnvError();
    if (envError) return jsonError(envError, 500);
  }

  // Protezione CSRF: le richieste cron autenticate sono escluse.
  if (
    !isCron &&
    !isSafeMutationRequest({
      method: request.method,
      origin: request.headers.get("origin"),
      secFetchSite: request.headers.get("sec-fetch-site"),
      currentOrigin: request.nextUrl.origin,
      allowedOrigins: [
        process.env.BETTER_AUTH_URL,
        process.env.NEXT_PUBLIC_BETTER_AUTH_URL,
        process.env.NEXT_PUBLIC_APP_URL,
      ],
    })
  ) {
    return jsonError("Richiesta cross-site non consentita", 403);
  }

  // Registrazione pubblica via API disabilitata salvo ALLOW_SIGNUP === "true".
  if (
    matchesPath(pathname, "/api/auth/sign-up") &&
    process.env.ALLOW_SIGNUP !== "true"
  ) {
    return jsonError("Registrazione pubblica disabilitata", 403);
  }

  // Bypass di sviluppo (mai attivo in produzione).
  if (!AUTH_ENABLED) return NextResponse.next();

  // Il cron è accessibile solo con Bearer token valido.
  if (pathname === CRON_PATH) {
    return isCron ? NextResponse.next() : jsonError("Non autorizzato", 401);
  }

  if (matchesAny(pathname, PUBLIC_PATHS)) return NextResponse.next();

  // Validazione reale della sessione (il proxy gira su runtime Node.js).
  const session = await auth.api.getSession({ headers: request.headers });

  if (!session) {
    if (pathname.startsWith("/api/")) {
      return jsonError("Non autorizzato", 401);
    }
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const user = session.user as { role?: string; isActive?: boolean };

  if (user.isActive === false) {
    return denyAccess(request, "Utente disabilitato", 403);
  }

  const role = normalizeRole(user.role);

  if (role === "technician" && matchesAny(pathname, TECHNICIAN_BLOCKED_PATHS)) {
    return jsonError("Accesso non consentito per questo reparto", 403);
  }

  if (
    matchesPath(pathname, "/api/commercial") &&
    request.method !== "GET" &&
    role !== "admin"
  ) {
    return jsonError("Permesso non sufficiente", 403);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)",
  ],
};