import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { generatePreventivoPdfBuffer } from "../lib/pdf-generator";
import {
  getPublicQuotePortalUrl,
  verifyQuoteActionToken,
} from "../lib/quote-signature";
import type { Preventivo } from "../types/preventive";

const preventivo: Preventivo = {
  id: 42,
  quoteNumber: "INF-2026-042",
  customerId: 7,
  commercialId: "sales-1",
  status: "sent",
  totalAmount: "1200.00",
  followupDays: 3,
  autoFollowup: false,
  pdfUrl: null,
  objective: "Fornitura e posa di serramenti",
  timeline: "Rilievo e produzione",
  setupFee: "1000.00",
  installationFee: "200.00",
  monthlyFee: "0.00",
  discountRate: "0.00",
  discountAmount: "0.00",
  taxDeductionRate: 50,
  paymentTerms: "30% alla conferma, saldo a fine lavori",
  notes: null,
  companyName: "SG Serramenti",
  companyClaim: "Fornitura e posa",
  recipientAddress: "Via Roma 1",
  recipientContact: null,
  modules: [],
  createdAt: new Date("2026-01-01T10:00:00.000Z"),
  sentAt: new Date("2026-01-02T10:00:00.000Z"),
};

const previousBaseUrl = process.env.NEXT_PUBLIC_BETTER_AUTH_URL;
const previousSecret = process.env.BETTER_AUTH_SECRET;

describe("preventivo PDF portal access", () => {
  beforeEach(() => {
    process.env.NEXT_PUBLIC_BETTER_AUTH_URL = "https://preventivi.example";
    process.env.BETTER_AUTH_SECRET = "test-quote-secret";
  });

  afterEach(() => {
    if (previousBaseUrl === undefined) {
      delete process.env.NEXT_PUBLIC_BETTER_AUTH_URL;
    } else {
      process.env.NEXT_PUBLIC_BETTER_AUTH_URL = previousBaseUrl;
    }

    if (previousSecret === undefined) {
      delete process.env.BETTER_AUTH_SECRET;
    } else {
      process.env.BETTER_AUTH_SECRET = previousSecret;
    }
  });

  it("embeds a clickable portal link without a QR code", () => {
    const pdf = generatePreventivoPdfBuffer(preventivo);
    const pdfContent = pdf.toString("latin1");
    const portalUrl = getPublicQuotePortalUrl(preventivo.id);

    expect(verifyQuoteActionToken(preventivo.id, new URL(portalUrl).searchParams.get("token") ?? "")).toBe(true);
    expect(pdfContent).toContain(portalUrl);
    expect(pdfContent).not.toMatch(/\/Subtype\s*\/Image/);
  });
});
