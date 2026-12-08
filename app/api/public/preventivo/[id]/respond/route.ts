import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  customer,
  preventive,
  quoteOtpChallenge,
  reminder,
} from "@/lib/db/schema";
import { ensureAppointmentForAcceptedQuote } from "@/lib/appointments";
import {
  computeQuoteDocumentHash,
  SignatureCertificate,
  verifyQuoteActionToken,
} from "@/lib/preventive";
import { isQuoteLinkValid } from "@/lib/preventive";
import { and, eq } from "drizzle-orm";
import { canRespondToPreventive, type PreventiveStatus } from "@/lib/preventive";
import {
  incrementQuoteOtpAttempts,
  normalizeRecipientEmail,
  QUOTE_OTP_MAX_ATTEMPTS,
  verifyQuoteOtp,
} from "@/lib/quote-otp";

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

    if (!isQuoteLinkValid(foundPreventive.sentAt)) {
      return NextResponse.json(
        { error: "Link non valido o scaduto" },
        { status: 403 }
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

      const updated = await db.transaction(async (tx) => {
        const [currentPreventive] = await tx
          .select()
          .from(preventive)
          .where(eq(preventive.id, preventiveId))
          .for("update");

        if (!currentPreventive) return { kind: "unavailable" as const };
        if (!isQuoteLinkValid(currentPreventive.sentAt)) {
          return { kind: "expired" as const };
        }
        if (currentPreventive.status !== "sent") {
          return { kind: "unavailable" as const };
        }

        const [result] = await tx
          .update(preventive)
          .set({
            status: "rejected",
            pdfUrl: JSON.stringify(certificate),
          })
          .where(
            and(
              eq(preventive.id, preventiveId),
              eq(preventive.status, "sent")
            )
          )
          .returning();

        if (!result) return { kind: "unavailable" as const };

        await tx
          .delete(quoteOtpChallenge)
          .where(eq(quoteOtpChallenge.preventiveId, preventiveId));
        await tx
          .update(reminder)
          .set({ status: "cancelled" })
          .where(
            and(
              eq(reminder.preventiveId, preventiveId),
              eq(reminder.status, "pending")
            )
          );

        return { kind: "updated" as const, result };
      });

      if (updated.kind === "expired") {
        return NextResponse.json(
          { error: "Link non valido o scaduto" },
          { status: 403 }
        );
      }

      if (updated.kind !== "updated") {
        return NextResponse.json(
          { error: "Il preventivo non è più disponibile per accettazione o rifiuto" },
          { status: 409 }
        );
      }

      return NextResponse.json({
        preventivo: updated.result,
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

      const acceptance = await db.transaction(async (tx) => {
        const [currentPreventive] = await tx
          .select()
          .from(preventive)
          .where(eq(preventive.id, preventiveId))
          .for("update");

        if (!currentPreventive || currentPreventive.status !== "sent") {
          return { kind: "unavailable" as const };
        }

        if (!isQuoteLinkValid(currentPreventive.sentAt)) {
          return { kind: "expired" as const };
        }

        const [currentCustomer] = await tx
          .select()
          .from(customer)
          .where(eq(customer.id, currentPreventive.customerId));
        if (!currentCustomer?.email) {
          return { kind: "unavailable" as const };
        }

        const [challenge] = await tx
          .select()
          .from(quoteOtpChallenge)
          .where(eq(quoteOtpChallenge.preventiveId, preventiveId))
          .for("update");

        if (!challenge) return { kind: "invalid" as const };

        const challengeIsExpired =
          new Date(challenge.expiresAt).getTime() <= Date.now();
        if (
          challengeIsExpired ||
          challenge.attempts >= QUOTE_OTP_MAX_ATTEMPTS
        ) {
          await tx
            .delete(quoteOtpChallenge)
            .where(eq(quoteOtpChallenge.preventiveId, preventiveId));
          return { kind: "invalid" as const };
        }

        const codeIsValid = verifyQuoteOtp(
          otpCode,
          challenge.codeHmac,
          preventiveId,
          normalizeRecipientEmail(currentCustomer.email),
          challenge.challengeId
        );
        if (!codeIsValid) {
          const nextAttempt = incrementQuoteOtpAttempts(challenge.attempts);
          if (nextAttempt.invalidate) {
            await tx
              .delete(quoteOtpChallenge)
              .where(eq(quoteOtpChallenge.preventiveId, preventiveId));
          } else {
            await tx
              .update(quoteOtpChallenge)
              .set({ attempts: nextAttempt.attempts, updatedAt: new Date() })
              .where(eq(quoteOtpChallenge.preventiveId, preventiveId));
          }
          return { kind: "invalid" as const };
        }

        const certificate: SignatureCertificate = {
          decision: "accepted",
          signerName,
          signerEmail: currentCustomer.email,
          signatureDataUrl,
          signedAt: new Date().toISOString(),
          signerIp,
          signerUserAgent,
          documentHash: computeQuoteDocumentHash(
            currentPreventive,
            currentCustomer
          ),
          otpVerified: true,
        };

        const [result] = await tx
          .update(preventive)
          .set({
            status: "accepted",
            pdfUrl: JSON.stringify(certificate),
          })
          .where(
            and(
              eq(preventive.id, preventiveId),
              eq(preventive.status, "sent")
            )
          )
          .returning();

        if (!result) return { kind: "unavailable" as const };

        await ensureAppointmentForAcceptedQuote(result, tx);
        await tx
          .delete(quoteOtpChallenge)
          .where(eq(quoteOtpChallenge.preventiveId, preventiveId));
        await tx
          .update(reminder)
          .set({ status: "cancelled" })
          .where(
            and(
              eq(reminder.preventiveId, preventiveId),
              eq(reminder.status, "pending")
            )
          );

        return { kind: "accepted" as const, result, certificate };
      });

      if (acceptance.kind === "invalid") {
        return NextResponse.json(
          { error: "Codice OTP non valido o scaduto. Richiedi un nuovo codice se necessario." },
          { status: 400 }
        );
      }

      if (acceptance.kind === "expired") {
        return NextResponse.json(
          { error: "Link non valido o scaduto" },
          { status: 403 }
        );
      }

      if (acceptance.kind === "unavailable") {
        return NextResponse.json(
          { error: "Il preventivo non è più disponibile per accettazione o rifiuto" },
          { status: 409 }
        );
      }

      return NextResponse.json({
        preventivo: acceptance.result,
        signature: acceptance.certificate,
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
