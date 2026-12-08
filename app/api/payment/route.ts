import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { paymentRecord, preventive, customer } from "@/lib/db/schema";
import { createPaymentRecordSchema } from "@/schemas/payment";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { normalizeRole } from "@/lib/permissions";

export async function GET(request: Request) {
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

    const { searchParams } = new URL(request.url);
    const preventiveIdParam = searchParams.get("preventiveId");
    const statusParam = searchParams.get("status");

    const conditions = [];

    if (preventiveIdParam) {
      const cId = Number(preventiveIdParam);
      if (!isNaN(cId)) conditions.push(eq(paymentRecord.preventiveId, cId));
    }

    if (statusParam) {
      conditions.push(eq(paymentRecord.status, statusParam));
    }

    if (role === "sales") {
      conditions.push(eq(preventive.commercialId, session.user.id));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const records = await db
      .select({
        id: paymentRecord.id,
        preventiveId: paymentRecord.preventiveId,
        installmentType: paymentRecord.installmentType,
        amountExpected: paymentRecord.amountExpected,
        amountPaid: paymentRecord.amountPaid,
        dueDate: paymentRecord.dueDate,
        paidAt: paymentRecord.paidAt,
        status: paymentRecord.status,
        invoiceReference: paymentRecord.invoiceReference,
        paymentMethod: paymentRecord.paymentMethod,
        notes: paymentRecord.notes,
        createdAt: paymentRecord.createdAt,
        updatedAt: paymentRecord.updatedAt,
        quoteNumber: preventive.quoteNumber,
        totalAmount: preventive.totalAmount,
        preventiveStatus: preventive.status,
        customerId: customer.id,
        customerName: customer.name,
        customerEmail: customer.email,
        customerPhone: customer.phone,
      })
      .from(paymentRecord)
      .innerJoin(preventive, eq(paymentRecord.preventiveId, preventive.id))
      .leftJoin(customer, eq(preventive.customerId, customer.id))
      .where(whereClause)
      .orderBy(desc(paymentRecord.createdAt));

    const result = records.map(
      ({
        preventiveId,
        quoteNumber,
        totalAmount,
        preventiveStatus,
        customerId,
        customerName,
        customerEmail,
        customerPhone,
        ...record
      }) => ({
        ...record,
        preventiveId,
        preventive: {
          id: preventiveId,
          quoteNumber,
          totalAmount,
            status: preventiveStatus,
            customer:
              customerId === null
                ? null
                : {
                    id: customerId,
                    name: customerName,
                    email: customerEmail,
                    phone: customerPhone,
                  },
          },
      })
    );

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("[GET /api/payment] Error:", error);
    return NextResponse.json(
      { error: "Errore durante il recupero dei pagamenti" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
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

    const body = await request.json();
    const validatedData = createPaymentRecordSchema.parse(body);

    if (role === "sales") {
      const [linkedPreventive] = await db
        .select({ commercialId: preventive.commercialId })
        .from(preventive)
        .where(eq(preventive.id, validatedData.preventiveId));

      if (!linkedPreventive) {
        return NextResponse.json(
          { error: "Preventivo non trovato" },
          { status: 404 }
        );
      }

      if (linkedPreventive.commercialId !== session.user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const [newRecord] = await db
      .insert(paymentRecord)
      .values(validatedData)
      .returning();

    return NextResponse.json(newRecord, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("[POST /api/payment] Error:", error);
    return NextResponse.json(
      { error: "Errore durante la registrazione del pagamento" },
      { status: 500 }
    );
  }
}
