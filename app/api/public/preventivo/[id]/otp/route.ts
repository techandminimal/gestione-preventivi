import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { customer, preventive, verification } from "@/lib/db/schema";
import { sendQuoteOtpEmail } from "@/lib/email";
import { verifyQuoteActionToken } from "@/lib/quote-signature";
import { eq } from "drizzle-orm";

type RouteContext = {
  params: Promise<{ id: string }>;
};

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
        { error: "Preventivo non trovato" },
        { status: 404 }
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

    const otpCode = String(crypto.randomInt(100000, 999999));
    const identifier = `quote-otp:${preventiveId}`;
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    // Rimuove eventuali codici OTP precedenti per questo preventivo
    await db
      .delete(verification)
      .where(eq(verification.identifier, identifier));

    await db.insert(verification).values({
      id: crypto.randomUUID(),
      identifier,
      value: otpCode,
      expiresAt,
    });

    const companyName =
      foundPreventive.companyName &&
      foundPreventive.companyName !== "Infissi & Design S.r.l." &&
      foundPreventive.companyName !== "Rossi Serramenti & Design"
        ? foundPreventive.companyName
        : "SG Serramenti S.n.c.";

    const sent = await sendQuoteOtpEmail({
      to: foundCustomer.email,
      toName: foundCustomer.name,
      quoteNumber: foundPreventive.quoteNumber,
      companyName,
      otpCode,
    });

    if (!sent) {
      return NextResponse.json(
        { error: "Impossibile inviare l'email con il codice OTP. Riprova." },
        { status: 500 }
      );
    }

    return NextResponse.json({
      sent: true,
      maskedEmail: maskEmail(foundCustomer.email),
    });
  } catch (error) {
    console.error("[POST /api/public/preventivo/[id]/otp] Error:", error);
    return NextResponse.json(
      { error: "Errore durante l'invio del codice OTP" },
      { status: 500 }
    );
  }
}
