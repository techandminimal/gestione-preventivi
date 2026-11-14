import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { customer, preventive } from "@/lib/db/schema";
import {
  computeQuoteDocumentHash,
  parseSignatureCertificate,
  verifyQuoteActionToken,
} from "@/lib/quote-signature";
import { eq } from "drizzle-orm";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const preventiveId = Number(id);
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token") ?? "";

    if (isNaN(preventiveId) || !verifyQuoteActionToken(preventiveId, token)) {
      return NextResponse.json(
        { error: "Link non valido o scaduto" },
        { status: 403 }
      );
    }

    const [foundPreventive] = await db
      .select()
      .from(preventive)
      .where(eq(preventive.id, preventiveId));

    if (!foundPreventive) {
      return NextResponse.json(
        { error: "Preventivo non trovato" },
        { status: 404 }
      );
    }

    const [foundCustomer] = await db
      .select()
      .from(customer)
      .where(eq(customer.id, foundPreventive.customerId));

    const documentHash = computeQuoteDocumentHash(foundPreventive, foundCustomer);
    const signature = parseSignatureCertificate(foundPreventive.pdfUrl);

    return NextResponse.json({
      preventivo: foundPreventive,
      customer: foundCustomer ?? null,
      documentHash,
      signature,
    });
  } catch (error) {
    console.error("[GET /api/public/preventivo/[id]] Error:", error);
    return NextResponse.json(
      { error: "Errore nel caricamento del preventivo" },
      { status: 500 }
    );
  }
}
