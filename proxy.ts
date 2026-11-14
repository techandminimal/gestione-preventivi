import { NextResponse, type NextRequest } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

const PUBLIC_PATHS = [
  "/login",
  "/api/auth",
  "/preventivo",
  "/api/public/preventivo",
  "/api/reminder/process",
];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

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

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|svg|webp|ico)$).*)"],
};
