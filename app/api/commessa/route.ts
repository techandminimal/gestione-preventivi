import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { commessa, preventive, customer } from "@/lib/db/schema";
import { createCommessaSchema } from "@/schemas/commessa";
import { generateCommessaCode, calculateCommessaMargin } from "@/lib/commessa";
import { eq, desc, and } from "drizzle-orm";
import { z } from "zod";
import { getAuthContext } from "@/lib/auth-session";
import { canViewFinancials } from "@/lib/permissions";

export async function GET(request: Request) {
  try {
    const authCtx = await getAuthContext();
    if (!authCtx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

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

    if (authCtx.role === "technician") {
      conditions.push(eq(commessa.assignedTechnicianId, authCtx.userId));
    } else if (authCtx.role === "sales") {
      conditions.push(eq(preventive.commercialId, authCtx.userId));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const commesse = await db
      .select({
        id: commessa.id,
        code: commessa.code,
        preventiveId: commessa.preventiveId,
        phase: commessa.phase,
        assignedTechnicianId: commessa.assignedTechnicianId,
        supplierCost: commessa.supplierCost,
        installationCost: commessa.installationCost,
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

    const showFinancials = canViewFinancials(authCtx.role);
    const result = commesse.map(({ preventive: item, supplierCost, installationCost, ...commessaItem }) => ({
      ...commessaItem,
      ...(showFinancials
        ? {
            supplierCost,
            installationCost,
            margin: calculateCommessaMargin(
              item.totalAmount,
              supplierCost,
              installationCost
            ),
          }
        : {}),
      preventive: {
        id: item.id,
        quoteNumber: item.quoteNumber,
        status: item.status,
        ...(showFinancials ? { totalAmount: item.totalAmount } : {}),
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
    const authCtx = await getAuthContext();
    if (!authCtx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (authCtx.role === "technician") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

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

    const { supplierCost, installationCost, ...restData } = validatedData;

    const [newCommessa] = await db
      .insert(commessa)
      .values({
        ...restData,
        code,
        ...(supplierCost !== undefined
          ? { supplierCost: supplierCost.toFixed(2) }
          : {}),
        ...(installationCost !== undefined
          ? { installationCost: installationCost.toFixed(2) }
          : {}),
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
