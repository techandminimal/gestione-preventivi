import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { commessa, preventive, customer } from "@/lib/db/schema";
import { createCommessaSchema } from "@/schemas/commessa";
import { generateCommessaCode } from "@/lib/commessa-code";
import { eq, desc, and } from "drizzle-orm";
import { z } from "zod";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const preventiveIdParam = searchParams.get("preventiveId");
    const phaseParam = searchParams.get("phase");

    const conditions = [];

    if (preventiveIdParam) {
      const pId = Number(preventiveIdParam);
      if (!isNaN(pId)) {
        conditions.push(eq(commessa.preventiveId, pId));
      }
    }

    if (phaseParam) {
      conditions.push(eq(commessa.phase, phaseParam));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const commesse = await db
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
      .where(whereClause)
      .orderBy(desc(commessa.createdAt));

    const result = commesse.map(({ preventive: item, ...commessaItem }) => ({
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
    }));

    // fix
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("[GET /api/commessa] Error:", error);
    return NextResponse.json(
      { error: "Errore nel caricamento delle commesse" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const validatedData = createCommessaSchema.parse(body);

    // Verifica esistenza preventivo
    const [foundPreventive] = await db
      .select()
      .from(preventive)
      .where(eq(preventive.id, validatedData.preventiveId));

    if (!foundPreventive) {
      return NextResponse.json(
        { error: "Preventivo associato non trovato" },
        { status: 404 }
      );
    }

    // Se esiste già una commessa per questo preventivo, restituiscila
    const [existingCommessa] = await db
      .select()
      .from(commessa)
      .where(eq(commessa.preventiveId, validatedData.preventiveId));

    if (existingCommessa) {
      return NextResponse.json(existingCommessa, { status: 200 });
    }

    const code = validatedData.code || (await generateCommessaCode());

    const [newCommessa] = await db
      .insert(commessa)
      .values({
        ...validatedData,
        code,
      })
      .returning();

    return NextResponse.json(newCommessa, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("[POST /api/commessa] Error:", error);
    return NextResponse.json(
      { error: "Errore nella creazione della commessa" },
      { status: 500 }
    );
  }
}
