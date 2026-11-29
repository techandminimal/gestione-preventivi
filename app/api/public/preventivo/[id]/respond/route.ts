import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { customer, preventive, reminder, verification, commessa } from "@/lib/db/schema";
import { generateCommessaCode } from "@/lib/commessa-code";
import {
  computeQuoteDocumentHash,
  SignatureCertificate,
  verifyQuoteActionToken,
} from "@/lib/quote-signature";
import { and, eq } from "drizzle-orm";
import { canRespondToPreventive, type PreventiveStatus } from "@/lib/preventive-workflow";

import type { RouteContext } from "@/types/api";

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const preventiveId = Number(id);
    const body = await request.json();

    const token = String(body?.token ?? "");
    const action = body?.action as "accept" | "reject";

    if (isNaN(preventiveId) || !verifyQuoteActionToken(preventiveId, token)) {
      return NextResponse.json(
        { error: "Link non valido o non autorizzato" },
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

    if (!canRespondToPreventive(foundPreventive.status as PreventiveStatus)) {
      return NextResponse.json(
        { error: "Il preventivo non è più disponibile per accettazione o rifiuto" },
        { status: 409 }
      );
    }

    const [foundCustomer] = await db
      .select()
      .from(customer)
      .where(eq(customer.id, foundPreventive.customerId));

    const forwardedFor = request.headers.get("x-forwarded-for");
    const signerIp = forwardedFor
      ? forwardedFor.split(",")[0].trim()
      : request.headers.get("x-real-ip") || "127.0.0.1";
    const signerUserAgent = request.headers.get("user-agent") || "Unknown";

    if (action === "reject") {
      const rejectionReason = String(body?.rejectionReason ?? "").trim();

      const certificate: SignatureCertificate = {
        decision: "rejected",
        signerName: foundCustomer?.name,
        signerEmail: foundCustomer?.email,
        signedAt: new Date().toISOString(),
        signerIp,
        signerUserAgent,
        rejectionReason: rejectionReason || undefined,
      };

      const [updated] = await db
        .update(preventive)
        .set({
          status: "rejected",
          pdfUrl: JSON.stringify(certificate),
        })
        .where(eq(preventive.id, preventiveId))
        .returning();

      // Annulla eventuali solleciti automatici pendenti
      await db
        .update(reminder)
        .set({ status: "cancelled" })
        .where(
          and(
            eq(reminder.preventiveId, preventiveId),
            eq(reminder.status, "pending")
          )
        );

      return NextResponse.json({
        preventivo: updated,
        signature: certificate,
      });
    }

    if (action === "accept") {
      const signerName = String(body?.signerName ?? "").trim();
      const signatureDataUrl = String(body?.signatureDataUrl ?? "").trim();
      const otpCode = String(body?.otpCode ?? "").trim();
      const acceptedTerms = Boolean(body?.acceptedTerms);

      if (!signerName) {
        return NextResponse.json(
          { error: "Inserisci il Nome e Cognome del firmatario" },
          { status: 400 }
        );
      }

      if (!signatureDataUrl.startsWith("data:image/png;base64,")) {
        return NextResponse.json(
          { error: "Apponi la firma grafica nell'apposito riquadro" },
          { status: 400 }
        );
      }

      if (!acceptedTerms) {
        return NextResponse.json(
          { error: "Devi confermare l'accettazione delle condizioni contrattuali" },
          { status: 400 }
        );
      }

      if (!otpCode || otpCode.length !== 6) {
        return NextResponse.json(
          { error: "Inserisci il codice OTP a 6 cifre ricevuto via email" },
          { status: 400 }
        );
      }

      const identifier = `quote-otp:${preventiveId}`;
      const [foundOtp] = await db
        .select()
        .from(verification)
        .where(eq(verification.identifier, identifier));

      if (!foundOtp || foundOtp.value !== otpCode) {
        return NextResponse.json(
          { error: "Codice OTP non valido. Controlla l'email e riprova." },
          { status: 400 }
        );
      }

      if (new Date(foundOtp.expiresAt).getTime() < Date.now()) {
        return NextResponse.json(
          { error: "Codice OTP scaduto. Richiedi un nuovo codice." },
          { status: 400 }
        );
      }

      const documentHash = computeQuoteDocumentHash(
        foundPreventive,
        foundCustomer
      );

      const certificate: SignatureCertificate = {
        decision: "accepted",
        signerName,
        signerEmail: foundCustomer?.email,
        signatureDataUrl,
        signedAt: new Date().toISOString(),
        signerIp,
        signerUserAgent,
        documentHash,
        otpVerified: true,
      };

      const [updated] = await db
        .update(preventive)
        .set({
          status: "accepted",
          pdfUrl: JSON.stringify(certificate),
        })
        .where(eq(preventive.id, preventiveId))
        .returning();

      // Creazione automatica della Commessa operativa alla firma/accettazione
      // Mantiene inalterato lo stato 'accepted' del preventivo
      const [existingCommessa] = await db
        .select()
        .from(commessa)
        .where(eq(commessa.preventiveId, preventiveId));

      if (!existingCommessa) {
        const commessaCode = await generateCommessaCode();
        await db.insert(commessa).values({
          code: commessaCode,
          preventiveId,
          phase: "rilievo",
          notes: `Generata automaticamente dall'accettazione del preventivo ${foundPreventive.quoteNumber}. Firmatario: ${signerName}.`,
        });
      }

      // Rimuove il codice OTP utilizzato
      await db
        .delete(verification)
        .where(eq(verification.identifier, identifier));

      // Annulla eventuali solleciti automatici pendenti
      await db
        .update(reminder)
        .set({ status: "cancelled" })
        .where(
          and(
            eq(reminder.preventiveId, preventiveId),
            eq(reminder.status, "pending")
          )
        );

      return NextResponse.json({
        preventivo: updated,
        signature: certificate,
      });
    }

    return NextResponse.json({ error: "Azione non valida" }, { status: 400 });
  } catch (error) {
    console.error("[POST /api/public/preventivo/[id]/respond] Error:", error);
    return NextResponse.json(
      { error: "Errore durante il salvataggio della risposta" },
      { status: 500 }
    );
  }
}
