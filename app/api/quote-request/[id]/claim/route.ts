import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { quoteRequest } from "@/lib/db/schema";
import { claimQuoteRequestSchema } from "@/schemas/quote-request";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { RouteContext } from "@/types/api";

export async function POST(request: Request, { params }: RouteContext) {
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

    const { id } = await params;
    const requestId = Number(id);

    if (isNaN(requestId)) {
      return NextResponse.json(
        { error: "ID richiesta non valido" },
        { status: 400 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const validatedData = claimQuoteRequestSchema.parse(body);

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

    const [updated] = await db
      .update(quoteRequest)
      .set({
        status: "in_progress",
        commercialId: session.user.id, // Assegna al commerciale corrente
        ...(validatedData.internalNotes
          ? {
              internalNotes: existing.internalNotes
                ? `${existing.internalNotes}\n[${new Date().toLocaleDateString("it-IT")}]: ${validatedData.internalNotes}`
                : validatedData.internalNotes,
            }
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
    console.error("[POST /api/quote-request/[id]/claim] Error:", error);
    return NextResponse.json(
      { error: "Errore durante la presa in carico" },
      { status: 500 }
    );
  }
}
