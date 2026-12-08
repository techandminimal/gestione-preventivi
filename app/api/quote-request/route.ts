import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { quoteRequest, preventive, customer, user } from "@/lib/db/schema";
import { and, desc, eq } from "drizzle-orm";
import { normalizeRole } from "@/lib/permissions";
import type { QuoteRequestStatus, QuoteRequestType } from "@/types/quote-request";

export async function GET(request: Request) {
  const requestHeaders = request.headers;

  try {
    const session = await auth.api.getSession({
      headers: requestHeaders,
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
    const statusParam = searchParams.get("status") as QuoteRequestStatus | null;
    const typeParam = searchParams.get("type") as QuoteRequestType | null;
    const commercialIdParam = searchParams.get("commercialId");

    const conditions = [];

    if (preventiveIdParam) {
      const pId = Number(preventiveIdParam);
      if (!isNaN(pId)) {
        conditions.push(eq(quoteRequest.preventiveId, pId));
      }
    }

    if (statusParam) {
      conditions.push(eq(quoteRequest.status, statusParam));
    }

    if (typeParam) {
      conditions.push(eq(quoteRequest.type, typeParam));
    }

    if (commercialIdParam) {
      conditions.push(eq(quoteRequest.commercialId, commercialIdParam));
    }

    if (role === "sales") {
      conditions.push(eq(quoteRequest.commercialId, session.user.id));
    }

    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const requests = await db
      .select({
        id: quoteRequest.id,
        preventiveId: quoteRequest.preventiveId,
        commercialId: quoteRequest.commercialId,
        type: quoteRequest.type,
        text: quoteRequest.text,
        status: quoteRequest.status,
        proposedAvailability: quoteRequest.proposedAvailability,
        scheduledAt: quoteRequest.scheduledAt,
        internalNotes: quoteRequest.internalNotes,
        createdAt: quoteRequest.createdAt,
        updatedAt: quoteRequest.updatedAt,
        closedAt: quoteRequest.closedAt,
        preventive: {
          id: preventive.id,
          quoteNumber: preventive.quoteNumber,
          status: preventive.status,
          totalAmount: preventive.totalAmount,
          customerId: customer.id,
          customerName: customer.name,
          customerEmail: customer.email,
          customerPhone: customer.phone,
        },
        commercial: {
          id: user.id,
          name: user.name,
          email: user.email,
        },
      })
      .from(quoteRequest)
      .innerJoin(preventive, eq(quoteRequest.preventiveId, preventive.id))
      .leftJoin(customer, eq(preventive.customerId, customer.id))
      .leftJoin(user, eq(quoteRequest.commercialId, user.id))
      .where(whereClause)
      .orderBy(desc(quoteRequest.createdAt));

    const result = requests.map(({ preventive: item, ...requestItem }) => ({
      ...requestItem,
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
              },
      },
    }));

    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error("[GET /api/quote-request] Error:", error);
    return NextResponse.json(
      { error: "Errore nel caricamento delle richieste" },
      { status: 500 }
    );
  }
}
