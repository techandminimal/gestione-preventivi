import crypto from "node:crypto";
import type {
  PreventiveStatus,
  Preventivo,
  SelectedPriceListModule,
  SignatureCertificate,
} from "@/types/preventive";
import type { Customer } from "@/types/customer";

export type { PreventiveStatus, SignatureCertificate };

export const PREVENTIVE_STATUSES = [
  "draft",
  "sent",
  "accepted",
  "rejected",
  "cancelled",
  "failed",
] as const;

export function canRespondToPreventive(status: PreventiveStatus): boolean {
  return status === "sent";
}

/** Normalizza le voci di listino salvate nel campo jsonb `modules`. */
export function parseQuoteModules(raw: unknown): SelectedPriceListModule[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((m: Record<string, unknown>) => ({
    name: String(m?.name ?? ""),
    description: String(m?.description ?? ""),
    practicalBenefit: String(m?.practicalBenefit ?? ""),
    timeline: String(m?.timeline ?? ""),
    quantity: Number(m?.quantity ?? 1) || 1,
    unitPrice: Number(m?.unitPrice ?? 0) || 0,
    unit: String(m?.unit ?? "pz"),
  }));
}

export function sumQuoteModules(modules: SelectedPriceListModule[]): number {
  return modules.reduce((acc, m) => acc + m.quantity * m.unitPrice, 0);
}

function getSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET?.trim();
  if (!secret) {
    throw new Error("BETTER_AUTH_SECRET must be configured");
  }
  return secret;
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

export function getPublicQuotePortalUrl(preventiveId: number): string {
  const token = generateQuoteActionToken(preventiveId);
  return `${getPublicBaseUrl()}/preventivo/${preventiveId}/conferma?token=${token}`;
}

export function verifyQuoteActionToken(
  preventiveId: number,
  token: string
): boolean {
  if (typeof token !== "string" || !/^[a-f\d]{64}$/i.test(token)) {
    return false;
  }
  try {
    const expected = generateQuoteActionToken(preventiveId);
    const a = Buffer.from(token, "hex");
    const b = Buffer.from(expected, "hex");
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/** Calcola l'impronta SHA-256 dei dati contrattuali del preventivo alla firma. */
export function computeQuoteDocumentHash(
  preventivo: Preventivo,
  customer?: Customer | null
): string {
  const payload = JSON.stringify({
    version: 2,
    quote: {
      id: preventivo.id,
      quoteNumber: preventivo.quoteNumber,
      companyName: preventivo.companyName,
      companyClaim: preventivo.companyClaim,
      customerId: preventivo.customerId,
      recipientAddress: preventivo.recipientAddress,
      recipientContact: preventivo.recipientContact,
      totalAmount: preventivo.totalAmount,
      installationFee: preventivo.installationFee,
      discountRate: preventivo.discountRate,
      discountAmount: preventivo.discountAmount,
      taxDeductionRate: preventivo.taxDeductionRate,
      paymentTerms: preventivo.paymentTerms,
      objective: preventivo.objective,
      timeline: preventivo.timeline,
      plannedWorkDate: preventivo.plannedWorkDate?.toISOString() ?? null,
      notes: preventivo.notes,
      modules: parseQuoteModules(preventivo.modules),
    },
    customer: {
      id: customer?.id ?? null,
      name: customer?.name ?? "",
      email: customer?.email ?? "",
      phone: customer?.phone ?? null,
      vatNumber: customer?.vatNumber ?? null,
      address: customer?.address ?? null,
      contactPerson: customer?.contactPerson ?? null,
    },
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

export const QUOTE_LINK_VALIDITY_MS = 30 * 24 * 60 * 60 * 1000;

export function isQuoteLinkValid(
  sentAt: Date | string | null | undefined,
  now: Date = new Date()
): boolean {
  if (sentAt == null) return false;

  const sentAtMs = new Date(sentAt).getTime();
  const nowMs = now.getTime();
  if (!Number.isFinite(sentAtMs) || !Number.isFinite(nowMs)) return false;

  const expiresAt = sentAtMs + QUOTE_LINK_VALIDITY_MS;
  return sentAtMs <= nowMs && nowMs < expiresAt;
}

export function canViewPublicQuote(status: string): boolean {
  return status === "sent" || status === "accepted" || status === "rejected";
}

export function canCreatePublicQuoteRequest(status: string): boolean {
  return status === "sent";
}
