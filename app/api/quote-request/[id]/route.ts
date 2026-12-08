import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { quoteRequest } from "@/lib/db/schema";
import { updateQuoteRequestSchema } from "@/schemas/quote-request";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { normalizeRole } from "@/lib/permissions";
import type { RouteContext } from "@/types/api";

export async function PUT(request: Request, { params }: RouteContext) {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });

    if (!session?.user) {
      return NextResponse.json(
        { error: "Non autorizzato. Effettua il login." },
        { status: 401 }
      );
    }

    const role = normalizeRole((session.user as { role?: string | null }).role);
    if (role === "technician") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const requestId = Number(id);

    if (isNaN(requestId)) {
      return NextResponse.json(
        { error: "ID richiesta non valido" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const validatedData = updateQuoteRequestSchema.parse(body);

    const [existing] = await db
      .select()
      .from(quoteRequest)
      .where(eq(quoteRequest.id, requestId));

    if (!existing) {
      return NextResponse.json(
        { error: "Richiesta non trovata" },
        { status: 404 }
      );
    }

    if (role === "sales" && existing.commercialId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [updated] = await db
      .update(quoteRequest)
      .set({
        ...validatedData,
        ...(validatedData.status === "closed" && !existing.closedAt
          ? { closedAt: new Date() }
          : {}),
        updatedAt: new Date(),
      })
      .where(eq(quoteRequest.id, requestId))
      .returning();

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("[PUT /api/quote-request/[id]] Error:", error);
    return NextResponse.json(
      { error: "Errore durante l'aggiornamento della richiesta" },
      { status: 500 }
    );
  }
}
