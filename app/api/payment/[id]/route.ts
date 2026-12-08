import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { paymentRecord, preventive } from "@/lib/db/schema";
import { updatePaymentRecordSchema } from "@/schemas/payment";
import { and, eq } from "drizzle-orm";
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
    const paymentId = Number(id);

    if (isNaN(paymentId)) {
      return NextResponse.json(
        { error: "ID pagamento non valido" },
        { status: 400 }
      );
    }

    const [existing] = await db
      .select({
        id: paymentRecord.id,
        preventiveId: paymentRecord.preventiveId,
        commercialId: preventive.commercialId,
      })
      .from(paymentRecord)
      .innerJoin(preventive, eq(paymentRecord.preventiveId, preventive.id))
      .where(eq(paymentRecord.id, paymentId));

    if (!existing) {
      return NextResponse.json(
        { error: "Registrazione pagamento non trovata" },
        { status: 404 }
      );
    }

    if (role === "sales" && existing.commercialId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const validatedData = updatePaymentRecordSchema.parse(body);

    if (
      role === "sales" &&
      validatedData.preventiveId !== undefined &&
      validatedData.preventiveId !== existing.preventiveId
    ) {
      const [targetPreventive] = await db
        .select({ commercialId: preventive.commercialId })
        .from(preventive)
        .where(eq(preventive.id, validatedData.preventiveId));

      if (!targetPreventive) {
        return NextResponse.json(
          { error: "Preventivo non trovato" },
          { status: 404 }
        );
      }

      if (targetPreventive.commercialId !== session.user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const [updated] = await db
      .update(paymentRecord)
      .set({
        ...validatedData,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(paymentRecord.id, paymentId),
          eq(paymentRecord.preventiveId, existing.preventiveId)
        )
      )
      .returning();

    if (!updated) {
      return NextResponse.json(
        { error: "Registrazione pagamento non trovata" },
        { status: 404 }
      );
    }

    return NextResponse.json(updated, { status: 200 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("[PUT /api/payment/[id]] Error:", error);
    return NextResponse.json(
      { error: "Errore durante l'aggiornamento del pagamento" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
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
    const paymentId = Number(id);

    if (isNaN(paymentId)) {
      return NextResponse.json(
        { error: "ID pagamento non valido" },
        { status: 400 }
      );
    }

    const [existing] = await db
      .select({
        id: paymentRecord.id,
        preventiveId: paymentRecord.preventiveId,
        commercialId: preventive.commercialId,
      })
      .from(paymentRecord)
      .innerJoin(preventive, eq(paymentRecord.preventiveId, preventive.id))
      .where(eq(paymentRecord.id, paymentId));

    if (!existing) {
      return NextResponse.json(
        { error: "Registrazione non trovata" },
        { status: 404 }
      );
    }

    if (role === "sales" && existing.commercialId !== session.user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const [deleted] = await db
      .delete(paymentRecord)
      .where(
        and(
          eq(paymentRecord.id, paymentId),
          eq(paymentRecord.preventiveId, existing.preventiveId)
        )
      )
      .returning();

    if (!deleted) {
      return NextResponse.json(
        { error: "Registrazione non trovata" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: "Registrazione pagamento rimossa" },
      { status: 200 }
    );
  } catch (error) {
    console.error("[DELETE /api/payment/[id]] Error:", error);
    return NextResponse.json(
      { error: "Errore durante la cancellazione" },
      { status: 500 }
    );
  }
}
