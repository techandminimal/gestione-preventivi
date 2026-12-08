import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { customer, preventive } from "@/lib/db/schema";
import {
  canViewPublicQuote,
  computeQuoteDocumentHash,
  isQuoteLinkValid,
  parseSignatureCertificate,
  verifyQuoteActionToken,
} from "@/lib/preventive";
import { eq } from "drizzle-orm";

import type { RouteContext } from "@/types/api";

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

    if (!isQuoteLinkValid(foundPreventive.sentAt)) {
      return NextResponse.json(
        { error: "Link non valido o scaduto" },
        { status: 403 }
      );
    }

    if (!canViewPublicQuote(foundPreventive.status)) {
      return NextResponse.json(
        { error: "Il preventivo non è disponibile" },
        { status: 409 }
      );
    }

    const [foundCustomer] = await db
      .select()
      .from(customer)
      .where(eq(customer.id, foundPreventive.customerId));

    const signature = parseSignatureCertificate(foundPreventive.pdfUrl);
    // Per i documenti firmati mostra l'impronta registrata al momento della firma
    const documentHash =
      signature?.documentHash ?? computeQuoteDocumentHash(foundPreventive, foundCustomer);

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
