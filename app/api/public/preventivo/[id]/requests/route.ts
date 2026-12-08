import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { preventive, customer, user, quoteRequest } from "@/lib/db/schema";
import { publicCreateQuoteRequestSchema } from "@/schemas/quote-request";
import { verifyQuoteActionToken } from "@/lib/preventive";
import {
  canCreatePublicQuoteRequest,
  canViewPublicQuote,
  isQuoteLinkValid,
} from "@/lib/preventive";
import { sendQuoteRequestNotificationEmail } from "@/lib/email";
import { eq, desc } from "drizzle-orm";
import { z } from "zod";
import type { RouteContext } from "@/types/api";

export async function GET(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const preventiveId = Number(id);
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token") || "";

    if (isNaN(preventiveId) || !verifyQuoteActionToken(preventiveId, token)) {
      return NextResponse.json(
        { error: "Accesso non autorizzato o token non valido" },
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

    const requests = await db
      .select({
        id: quoteRequest.id,
        preventiveId: quoteRequest.preventiveId,
        type: quoteRequest.type,
        text: quoteRequest.text,
        status: quoteRequest.status,
        proposedAvailability: quoteRequest.proposedAvailability,
        scheduledAt: quoteRequest.scheduledAt,
        createdAt: quoteRequest.createdAt,
      })
      .from(quoteRequest)
      .where(eq(quoteRequest.preventiveId, preventiveId))
      .orderBy(desc(quoteRequest.createdAt));

    return NextResponse.json(requests, { status: 200 });
  } catch (error) {
    console.error("[GET /api/public/preventivo/[id]/requests] Error:", error);
    return NextResponse.json(
      { error: "Errore nel caricamento delle richieste" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const preventiveId = Number(id);

    if (isNaN(preventiveId)) {
      return NextResponse.json(
        { error: "ID preventivo non valido" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const validatedData = publicCreateQuoteRequestSchema.parse(body);

    if (!verifyQuoteActionToken(preventiveId, validatedData.token)) {
      return NextResponse.json(
        { error: "Token non valido o sessione scaduta" },
        { status: 403 }
      );
    }

    const creation = await db.transaction(async (tx) => {
      const [foundPreventive] = await tx
        .select()
        .from(preventive)
        .where(eq(preventive.id, preventiveId))
        .for("update");

      if (!foundPreventive) return { kind: "not_found" as const };
      if (!isQuoteLinkValid(foundPreventive.sentAt)) {
        return { kind: "expired" as const };
      }
      if (!canCreatePublicQuoteRequest(foundPreventive.status)) {
        return { kind: "unavailable" as const };
      }

      const [foundCommercial] = await tx
        .select()
        .from(user)
        .where(eq(user.id, foundPreventive.commercialId));

      const [foundCustomer] = await tx
        .select()
        .from(customer)
        .where(eq(customer.id, foundPreventive.customerId));

      const [newRequest] = await tx
        .insert(quoteRequest)
        .values({
          preventiveId,
          commercialId: foundPreventive.commercialId,
          type: validatedData.type,
          text: validatedData.text,
          status: "open",
          proposedAvailability: validatedData.proposedAvailability || null,
        })
        .returning();

      return {
        kind: "created" as const,
        newRequest,
        foundPreventive,
        foundCommercial,
        foundCustomer,
      };
    });

    if (creation.kind === "expired") {
      return NextResponse.json(
        { error: "Link non valido o scaduto" },
        { status: 403 }
      );
    }

    if (creation.kind === "not_found") {
      return NextResponse.json(
        { error: "Preventivo non trovato" },
        { status: 404 }
      );
    }

    if (creation.kind !== "created") {
      return NextResponse.json(
        { error: "Il preventivo non è più disponibile per l'invio di richieste" },
        { status: 409 }
      );
    }

    const { newRequest, foundPreventive, foundCommercial, foundCustomer } = creation;

    // Notifica email al commerciale associato
    if (foundCommercial?.email) {
      try {
        await sendQuoteRequestNotificationEmail({
          to: foundCommercial.email,
          commercialName: foundCommercial.name,
          quoteNumber: foundPreventive.quoteNumber,
          customerName: foundCustomer?.name || "Cliente",
          requestType: validatedData.type,
          text: validatedData.text,
          proposedAvailability: validatedData.proposedAvailability,
        });
      } catch (mailError) {
        console.error(
          "[POST /api/public/preventivo/[id]/requests] Invio notifica commerciale fallito:",
          mailError
        );
      }
    }

    return NextResponse.json(
      {
        message: "Richiesta inviata con successo. Un nostro commerciale ti risponderà al più presto.",
        request: newRequest,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.issues }, { status: 400 });
    }
    console.error("[POST /api/public/preventivo/[id]/requests] Error:", error);
    return NextResponse.json(
      { error: "Errore durante l'invio della richiesta" },
      { status: 500 }
    );
  }
}
