import { NextResponse, type NextRequest } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { isSafeMutationRequest } from "@/lib/request-security";

// Secure by default. The bypass is allowed only outside production.
const AUTH_ENABLED =
  process.env.NODE_ENV === "production" ||
  process.env.AUTH_ENABLED !== "false";

const PUBLIC_PATHS = [
  "/login",
  "/api/auth",
  "/preventivo",
  "/api/public/preventivo",
  "/api/reminder/process",
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (process.env.NODE_ENV === "production") {
    const missingProductionVariables = [
      ["BETTER_AUTH_SECRET", process.env.BETTER_AUTH_SECRET],
      ["BETTER_AUTH_URL", process.env.BETTER_AUTH_URL],
      ["CRON_SECRET", process.env.CRON_SECRET],
    ].filter(([, value]) => !value?.trim());

    if (missingProductionVariables.length > 0) {
      const missingKeys = missingProductionVariables.map(([key]) => key).join(", ");
      return NextResponse.json(
        {
          error: `Configurazione di produzione incompleta. Variabili mancanti: ${missingKeys}`,
        },
        { status: 500 }
      );
    }
  }

  const isCronRequest =
    pathname === "/api/reminder/process" &&
    Boolean(
      process.env.CRON_SECRET?.trim() &&
      request.headers.get("authorization") === `Bearer ${process.env.CRON_SECRET?.trim()}`
    );

  if (
    !isCronRequest &&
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
    return NextResponse.json(
      { error: "Richiesta cross-site non consentita" },
      { status: 403 }
    );
  }

  // Blocca qualsiasi tentativo di registrazione pubblica via API se ALLOW_SIGNUP !== "true"
  if (
    pathname.startsWith("/api/auth/sign-up") &&
    process.env.ALLOW_SIGNUP !== "true"
  ) {
    return NextResponse.json(
      { error: "Registrazione pubblica disabilitata" },
      { status: 403 }
    );
  }

  // Bypass temporaneo della pagina/login e della protezione delle route.
  if (!AUTH_ENABLED) {
    return NextResponse.next();
  }

  if (PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return NextResponse.next();
  }

  // Validazione reale della sessione (Proxy gira su runtime Node.js in Next 16)
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Non autorizzato" }, { status: 401 });
    }
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  const user = session.user as { role?: string; isActive?: boolean };

  if (user.isActive === false) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Utente disabilitato" }, { status: 403 });
    }
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (
    pathname.startsWith("/api/commercial") &&
    request.method !== "GET" &&
    user.role !== "admin"
  ) {
    return NextResponse.json({ error: "Permesso non sufficiente" }, { status: 403 });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)"],
};
