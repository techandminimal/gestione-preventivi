import { describe, it, expect } from "vitest";
import {
  canRespondToPreventive,
  computeQuoteDocumentHash,
} from "../preventive";
import type { Customer } from "@/types/customer";
import type { Preventivo } from "@/types/preventive";
import {
  canCreatePublicQuoteRequest,
  canViewPublicQuote,
  isQuoteLinkValid,
  QUOTE_LINK_VALIDITY_MS,
} from "../preventive";

describe("preventive-workflow", () => {
  it("allows customer response only when status is sent", () => {
    expect(canRespondToPreventive("sent")).toBe(true);
    expect(canRespondToPreventive("draft")).toBe(false);
    expect(canRespondToPreventive("accepted")).toBe(false);
    expect(canRespondToPreventive("rejected")).toBe(false);
  });
});

describe("public quote link validity", () => {
  const sentAt = new Date("2026-01-01T12:00:00.000Z");
  const expiresAt = new Date(sentAt.getTime() + QUOTE_LINK_VALIDITY_MS);

  it("rejects links without a sent timestamp", () => {
    expect(isQuoteLinkValid(null, sentAt)).toBe(false);
    expect(isQuoteLinkValid(undefined, sentAt)).toBe(false);
  });

  it("accepts links before the 30-day expiry and rejects the exact and later boundary", () => {
    expect(
      isQuoteLinkValid(sentAt, new Date(expiresAt.getTime() - 1))
    ).toBe(true);
    expect(isQuoteLinkValid(sentAt, expiresAt)).toBe(false);
    expect(
      isQuoteLinkValid(sentAt, new Date(expiresAt.getTime() + 1))
    ).toBe(false);
  });

  it("allows viewing sent and finalized quotes but only allows requests while sent", () => {
    expect(canViewPublicQuote("sent")).toBe(true);
    expect(canViewPublicQuote("accepted")).toBe(true);
    expect(canViewPublicQuote("rejected")).toBe(true);
    expect(canViewPublicQuote("draft")).toBe(false);
    expect(canViewPublicQuote("cancelled")).toBe(false);

    expect(canCreatePublicQuoteRequest("sent")).toBe(true);
    expect(canCreatePublicQuoteRequest("accepted")).toBe(false);
    expect(canCreatePublicQuoteRequest("rejected")).toBe(false);
    expect(canCreatePublicQuoteRequest("draft")).toBe(false);
    expect(canCreatePublicQuoteRequest("cancelled")).toBe(false);
  });
});

describe("quote document hash", () => {
  const preventivo: Preventivo = {
    id: 12,
    quoteNumber: "PREV-2026-012",
    customerId: 5,
    commercialId: "sales-1",
    status: "sent",
    totalAmount: "1250.00",
    followupDays: 3,
    autoFollowup: false,
    pdfUrl: null,
    objective: "Fornitura e posa serramenti",
    timeline: "Produzione 4 settimane\nPosa 1 giorno",
    setupFee: "0.00",
    plannedWorkDate: new Date("2026-12-20T09:00:00.000Z"),
    installationFee: "200.00",
    monthlyFee: "0.00",
    discountRate: "10.00",
    discountAmount: "125.00",
    taxDeductionRate: 50,
    paymentTerms: "30% alla conferma, saldo a posa ultimata",
    notes: "Incluso smaltimento",
    companyName: "Azienda",
    companyClaim: "Serramenti su misura",
    recipientAddress: "Via Roma 10",
    recipientContact: "Mario Rossi",
    modules: [
      {
        name: "Finestra",
        description: "PVC",
        practicalBenefit: "Isolamento",
        timeline: "4 settimane",
        quantity: 2,
        unitPrice: 500,
        unit: "pz",
      },
    ],
    createdAt: new Date("2026-12-01T10:00:00.000Z"),
    sentAt: new Date("2026-12-01T10:00:00.000Z"),
  };
  const customer: Customer = {
    id: 5,
    name: "Mario Rossi",
    email: "mario@example.com",
    phone: "0123456789",
    vatNumber: null,
    address: "Via Roma 10",
    contactPerson: null,
    commercialId: "sales-1",
    createdAt: new Date("2026-11-01T10:00:00.000Z"),
  };

  it("includes discount, delivery address, and full timeline in the signed data", () => {
    const originalHash = computeQuoteDocumentHash(preventivo, customer);

    expect(
      computeQuoteDocumentHash(
        { ...preventivo, discountAmount: "150.00" },
        customer
      )
    ).not.toBe(originalHash);
    expect(
      computeQuoteDocumentHash(
        { ...preventivo, timeline: "Produzione 6 settimane\nPosa 2 giorni" },
        customer
      )
    ).not.toBe(originalHash);
    expect(
      computeQuoteDocumentHash(
        { ...preventivo, recipientAddress: "Via Milano 20" },
        customer
      )
    ).not.toBe(originalHash);
  });
});
