import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { commessaPhase } from "@/lib/db/schema";
import { asc } from "drizzle-orm";
import { z } from "zod";
import { getAuthContext } from "@/lib/auth-session";

const DEFAULT_PHASES = [
  { key: "rilievo", label: "Rilievo", position: 0 },
  { key: "produzione", label: "Produzione", position: 1 },
  { key: "consegna", label: "Consegna", position: 2 },
  { key: "posa", label: "Posa", position: 3 },
  { key: "completata", label: "Completata", position: 4 },
];

const savePhasesSchema = z.object({
  phases: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(50),
        label: z.string().trim().min(1).max(80),
      })
    )
    .min(1, { error: "Deve esistere almeno una fase" }),
});

export async function GET() {
  try {
    const authCtx = await getAuthContext();
    if (!authCtx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let phases = await db
      .select()
      .from(commessaPhase)
      .orderBy(asc(commessaPhase.position), asc(commessaPhase.id));

    if (phases.length === 0) {
      await db.insert(commessaPhase).values(DEFAULT_PHASES).onConflictDoNothing();
      phases = await db
        .select()
        .from(commessaPhase)
        .orderBy(asc(commessaPhase.position), asc(commessaPhase.id));
    }

    return NextResponse.json(phases);
  } catch (error) {
    console.error("[GET /api/commessa/phases] Error:", error);
    return NextResponse.json(
      { error: "Errore nel caricamento delle fasi" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const authCtx = await getAuthContext();
    if (!authCtx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (authCtx.role === "technician") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const { phases } = savePhasesSchema.parse(body);

    const normalized = phases.map((p, index) => ({
      key: p.key.toLowerCase().replace(/\s+/g, "_").slice(0, 50),
      label: p.label.trim().slice(0, 80),
      position: index,
    }));

    const updated = await db.transaction(async (tx) => {
      await tx.delete(commessaPhase);
      return tx.insert(commessaPhase).values(normalized).returning();
    });

    return NextResponse.json(updated);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("[PUT /api/commessa/phases] Error:", error);
    return NextResponse.json(
      { error: "Errore nel salvataggio delle fasi" },
      { status: 500 }
    );
  }
}
