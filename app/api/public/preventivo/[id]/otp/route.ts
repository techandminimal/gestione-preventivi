import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { eq, lte, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  customer,
  preventive,
  quoteOtpChallenge,
  quoteOtpRateLimit,
} from "@/lib/db/schema";
import { sendQuoteOtpEmail } from "@/lib/email";
import { verifyQuoteActionToken } from "@/lib/preventive";
import { isQuoteLinkValid } from "@/lib/preventive";
import {
  createQuoteOtpRateLimitKey,
  generateQuoteOtp,
  getClientIp,
  normalizeRecipientEmail,
  QUOTE_OTP_RATE_LIMITS,
  QUOTE_OTP_RATE_WINDOW_MS,
  QUOTE_OTP_TTL_MS,
  hashQuoteOtp,
} from "@/lib/quote-otp";

import type { RouteContext } from "@/types/api";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  const visible = local.slice(0, 2);
  return `${visible}${"*".repeat(Math.max(2, local.length - 2))}@${domain}`;
}

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const { id } = await params;
    const preventiveId = Number(id);
    const body = await request.json().catch(() => ({}));
    const token = String(body?.token ?? "");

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
        { error: "Il preventivo non è disponibile per la richiesta di un codice OTP" },
        { status: 404 }
      );
    }

    if (!isQuoteLinkValid(foundPreventive.sentAt)) {
      return NextResponse.json(
        { error: "Link non valido o scaduto" },
        { status: 403 }
      );
    }

    if (foundPreventive.status !== "sent") {
      return NextResponse.json(
        { error: "Il preventivo non è disponibile per la richiesta di un codice OTP" },
        { status: 409 }
      );
    }

    const [foundCustomer] = await db
      .select()
      .from(customer)
      .where(eq(customer.id, foundPreventive.customerId));

    if (!foundCustomer?.email) {
      return NextResponse.json(
        { error: "Indirizzo email del cliente non disponibile" },
        { status: 400 }
      );
    }

    const normalizedEmail = normalizeRecipientEmail(foundCustomer.email);
    const now = new Date();
    const rateLimitKeys = [
      {
        key: createQuoteOtpRateLimitKey("ip", getClientIp(request.headers)),
        limit: QUOTE_OTP_RATE_LIMITS.ip,
      },
      {
        key: createQuoteOtpRateLimitKey("quote", String(preventiveId)),
        limit: QUOTE_OTP_RATE_LIMITS.quote,
      },
      {
        key: createQuoteOtpRateLimitKey("email", normalizedEmail),
        limit: QUOTE_OTP_RATE_LIMITS.email,
      },
    ];

    const allowed = await db.transaction(async (tx) => {
      await tx
        .delete(quoteOtpRateLimit)
        .where(
          lte(
            quoteOtpRateLimit.windowStart,
            new Date(now.getTime() - 24 * 60 * 60 * 1000)
          )
        );

      let withinLimits = true;
      for (const { key, limit } of rateLimitKeys) {
        const [bucket] = await tx
          .insert(quoteOtpRateLimit)
          .values({ key, windowStart: now, requestCount: 1 })
          .onConflictDoUpdate({
            target: quoteOtpRateLimit.key,
            set: {
              windowStart: sql`CASE
                WHEN ${quoteOtpRateLimit.windowStart} <= ${new Date(now.getTime() - QUOTE_OTP_RATE_WINDOW_MS)}
                THEN ${now}
                ELSE ${quoteOtpRateLimit.windowStart}
              END`,
              requestCount: sql`CASE
                WHEN ${quoteOtpRateLimit.windowStart} <= ${new Date(now.getTime() - QUOTE_OTP_RATE_WINDOW_MS)}
                THEN 1
                ELSE LEAST(${quoteOtpRateLimit.requestCount} + 1, ${limit + 1})
              END`,
            },
          })
          .returning({ requestCount: quoteOtpRateLimit.requestCount });

        if (!bucket || bucket.requestCount > limit) withinLimits = false;
      }

      return withinLimits;
    });

    if (!allowed) {
      return NextResponse.json(
        { error: "Troppe richieste di codice OTP. Riprova più tardi." },
        { status: 429 }
      );
    }

    const issuance = await db.transaction(async (tx) => {
      const [lockedPreventive] = await tx
        .select()
        .from(preventive)
        .where(eq(preventive.id, preventiveId))
        .for("update");

      if (!lockedPreventive) return { kind: "unavailable" as const };
      if (!isQuoteLinkValid(lockedPreventive.sentAt)) {
        return { kind: "expired" as const };
      }
      if (lockedPreventive.status !== "sent") {
        return { kind: "unavailable" as const };
      }

      const [lockedCustomer] = await tx
        .select()
        .from(customer)
        .where(eq(customer.id, lockedPreventive.customerId));
      if (!lockedCustomer?.email) return null;

      const otpCode = generateQuoteOtp();
      const challengeId = crypto.randomUUID();
      const challengeCreatedAt = new Date();
      await tx
        .insert(quoteOtpChallenge)
        .values({
          preventiveId,
          challengeId,
          codeHmac: hashQuoteOtp(
            otpCode,
            preventiveId,
            lockedCustomer.email,
            challengeId
          ),
          expiresAt: new Date(challengeCreatedAt.getTime() + QUOTE_OTP_TTL_MS),
          attempts: 0,
          createdAt: challengeCreatedAt,
          updatedAt: challengeCreatedAt,
        })
        .onConflictDoUpdate({
          target: quoteOtpChallenge.preventiveId,
          set: {
            challengeId,
            codeHmac: hashQuoteOtp(
              otpCode,
              preventiveId,
              lockedCustomer.email,
              challengeId
            ),
            expiresAt: new Date(challengeCreatedAt.getTime() + QUOTE_OTP_TTL_MS),
            attempts: 0,
            createdAt: challengeCreatedAt,
            updatedAt: challengeCreatedAt,
          },
        });

      const sent = await sendQuoteOtpEmail({
        to: lockedCustomer.email,
        toName: lockedCustomer.name,
        quoteNumber: lockedPreventive.quoteNumber,
        companyName:
          process.env.COMPANY_NAME ||
          lockedPreventive.companyName ||
          "SG Serramenti S.n.c.",
        otpCode,
      });

      if (!sent) throw new Error("QUOTE_OTP_EMAIL_FAILED");

      return {
        kind: "issued" as const,
        maskedEmail: maskEmail(lockedCustomer.email),
      };
    });

    if (issuance?.kind === "expired") {
      return NextResponse.json(
        { error: "Link non valido o scaduto" },
        { status: 403 }
      );
    }

    if (!issuance || issuance.kind !== "issued") {
      return NextResponse.json(
        { error: "Il preventivo non è disponibile per la richiesta di un codice OTP" },
        { status: 409 }
      );
    }

    return NextResponse.json({
      sent: true,
      maskedEmail: issuance.maskedEmail,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "QUOTE_OTP_EMAIL_FAILED") {
      return NextResponse.json(
        { error: "Impossibile inviare l'email con il codice OTP. Riprova." },
        { status: 500 }
      );
    }
    console.error("[POST /api/public/preventivo/[id]/otp] Error:", error);
    return NextResponse.json(
      { error: "Errore durante l'invio del codice OTP" },
      { status: 500 }
    );
  }
}
