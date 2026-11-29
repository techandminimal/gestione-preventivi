import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { commessa, preventive, customer } from "@/lib/db/schema";
import { updateCommessaSchema } from "@/schemas/commessa";
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { RouteContext } from "@/types/api";

export async function GET(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const commessaId = Number(id);

    if (isNaN(commessaId)) {
      return NextResponse.json(
        { error: "ID commessa non valido" },
        { status: 400 }
      );
    }

    const rows = await db
      .select({
        id: commessa.id,
        code: commessa.code,
        preventiveId: commessa.preventiveId,
        phase: commessa.phase,
        notes: commessa.notes,
        rilievoPlannedAt: commessa.rilievoPlannedAt,
        rilievoActualAt: commessa.rilievoActualAt,
        produzionePlannedAt: commessa.produzionePlannedAt,
        produzioneActualAt: commessa.produzioneActualAt,
        consegnaPlannedAt: commessa.consegnaPlannedAt,
        consegnaActualAt: commessa.consegnaActualAt,
        posaPlannedAt: commessa.posaPlannedAt,
        posaActualAt: commessa.posaActualAt,
        createdAt: commessa.createdAt,
        updatedAt: commessa.updatedAt,
        preventive: {
          id: preventive.id,
          quoteNumber: preventive.quoteNumber,
          status: preventive.status,
          totalAmount: preventive.totalAmount,
          customerId: customer.id,
          customerName: customer.name,
          customerEmail: customer.email,
          customerPhone: customer.phone,
          customerAddress: customer.address,
        },
      })
      .from(commessa)
      .innerJoin(preventive, eq(commessa.preventiveId, preventive.id))
      .leftJoin(customer, eq(preventive.customerId, customer.id))
      .where(eq(commessa.id, commessaId));

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Commessa non trovata" },
        { status: 404 }
      );
    }

    const { preventive: item, ...commessaItem } = rows[0];

    return NextResponse.json(
      {
        ...commessaItem,
        preventive: {
          id: item.id,
          quoteNumber: item.quoteNumber,
          status: item.status,
          totalAmount: item.totalAmount,
          customer:
            item.customerId === null
              ? null
              : {
                  id: item.customerId,
                  name: item.customerName,
                  email: item.customerEmail,
                  phone: item.customerPhone,
                  address: item.customerAddress,
                },
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[GET /api/commessa/[id]] Error:", error);
    return NextResponse.json(
      { error: "Errore nel caricamento della commessa" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const commessaId = Number(id);

    if (isNaN(commessaId)) {
      return NextResponse.json(
        { error: "ID commessa non valido" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const validatedData = updateCommessaSchema.parse(body);

    const [updatedCommessa] = await db
      .update(commessa)
      .set({
        ...validatedData,
        updatedAt: new Date(),
      })
      .where(eq(commessa.id, commessaId))
      .returning();

    if (!updatedCommessa) {
      return NextResponse.json(
        { error: "Commessa non trovata" },
        { status: 404 }
      );
    }

    return NextResponse.json(updatedCommessa, { status: 200 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("[PUT /api/commessa/[id]] Error:", error);
    return NextResponse.json(
      { error: "Errore durante l'aggiornamento della commessa" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const commessaId = Number(id);

    if (isNaN(commessaId)) {
      return NextResponse.json(
        { error: "ID commessa non valido" },
        { status: 400 }
      );
    }

    const [deleted] = await db
      .delete(commessa)
      .where(eq(commessa.id, commessaId))
      .returning();

    if (!deleted) {
      return NextResponse.json(
        { error: "Commessa non trovata" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: "Commessa eliminata con successo" },
      { status: 200 }
    );
  } catch (error) {
    console.error("[DELETE /api/commessa/[id]] Error:", error);
    return NextResponse.json(
      { error: "Errore nella cancellazione della commessa" },
      { status: 500 }
    );
  }
}
