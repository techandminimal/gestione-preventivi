import crypto from "node:crypto";
import type { Preventivo } from "@/types/preventive";
import type { Customer } from "@/types/customer";

export interface SignatureCertificate {
  decision: "accepted" | "rejected";
  signerName?: string;
  signerEmail?: string;
  signatureDataUrl?: string;
  signedAt: string;
  signerIp?: string;
  signerUserAgent?: string;
  documentHash?: string;
  otpVerified?: boolean;
  rejectionReason?: string;
}

function getSecret(): string {
  return (
    process.env.BETTER_AUTH_SECRET ||
    "default-quote-signature-secret-key-2026"
  ).trim();
}

export function getPublicBaseUrl(): string {
  const url =
    process.env.NEXT_PUBLIC_BETTER_AUTH_URL ||
    process.env.BETTER_AUTH_URL ||
    "http://localhost:3000";
  return url.trim().replace(/\/+$/, "");
}

/**
 * Genera un token HMAC-SHA256 per permettere al cliente di accedere
 * in modo sicuro alla pagina pubblica di accettazione/rifiuto del preventivo.
 */
export function generateQuoteActionToken(preventiveId: number): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(`preventivo-action:${preventiveId}`)
    .digest("hex");
}

export function verifyQuoteActionToken(
  preventiveId: number,
  token: string
): boolean {
  if (!token || typeof token !== "string") return false;
  const expected = generateQuoteActionToken(preventiveId);
  try {
    const a = Buffer.from(token, "hex");
    const b = Buffer.from(expected, "hex");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/**
 * Calcola l'impronta crittografica SHA-256 dei dati essenziali del preventivo
 * per garantire l'integrità del documento al momento della Firma Elettronica Semplice (FES).
 */
export function computeQuoteDocumentHash(
  preventivo: Preventivo,
  customer?: Customer | null
): string {
  const payload = JSON.stringify({
    id: preventivo.id,
    quoteNumber: preventivo.quoteNumber,
    customerId: preventivo.customerId,
    customerEmail: customer?.email ?? "",
    totalAmount: preventivo.totalAmount,
    setupFee: preventivo.setupFee,
    installationFee: preventivo.installationFee,
    taxDeductionRate: preventivo.taxDeductionRate,
    paymentTerms: preventivo.paymentTerms,
    objective: preventivo.objective,
    modules: preventivo.modules,
  });

  return crypto.createHash("sha256").update(payload).digest("hex");
}

export function parseSignatureCertificate(
  rawPdfUrl?: string | null
): SignatureCertificate | null {
  if (!rawPdfUrl || !rawPdfUrl.trim().startsWith("{")) {
    return null;
  }
  try {
    const parsed = JSON.parse(rawPdfUrl) as SignatureCertificate;
    if (parsed && (parsed.decision === "accepted" || parsed.decision === "rejected")) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}
