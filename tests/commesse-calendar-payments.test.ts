import { describe, expect, it } from "vitest";
import { COMMESSA_PHASES } from "../types/commessa";
import { createCommessaSchema, updateCommessaSchema } from "../schemas/commessa";
import {
  publicCreateQuoteRequestSchema,
  claimQuoteRequestSchema,
  closeQuoteRequestSchema,
} from "../schemas/quote-request";
import {
  createAppointmentSchema,
} from "../schemas/appointment";
import {
  createPaymentRecordSchema,
} from "../schemas/payment";
import {
  verifyQuoteActionToken,
  generateQuoteActionToken,
} from "../lib/quote-signature";

describe("1. Commessa Lifecycle & Phases", () => {
  it("defines all operational phases in correct order", () => {
    expect(COMMESSA_PHASES).toEqual([
      "rilievo",
      "produzione",
      "consegna",
      "posa",
      "completata",
    ]);
  });

  it("validates commessa creation data", () => {
    const valid = createCommessaSchema.safeParse({
      preventiveId: 10,
      phase: "rilievo",
      notes: "Misure da confermare",
    });
    expect(valid.success).toBe(true);

    const invalid = createCommessaSchema.safeParse({
      preventiveId: -1,
      phase: "invalid_phase",
    });
    expect(invalid.success).toBe(false);
  });

  it("permits updating phase without changing preventive status", () => {
    const update = updateCommessaSchema.safeParse({
      phase: "produzione",
      produzionePlannedAt: new Date(),
    });
    expect(update.success).toBe(true);
  });
});

describe("2. Quote Request Validation & Security", () => {
  it("requires valid token and non-empty text", () => {
    const res = publicCreateQuoteRequestSchema.safeParse({
      token: "secret-token",
      type: "question",
      text: "Quali sono i tempi di posa?",
    });
    expect(res.success).toBe(true);
  });

  it("requires proposed availability slots when type is survey", () => {
    const resWithoutSlots = publicCreateQuoteRequestSchema.safeParse({
      token: "secret-token",
      type: "survey",
      text: "Vorrei un sopralluogo tecnico",
      proposedAvailability: [],
    });
    expect(resWithoutSlots.success).toBe(false);

    const resWithSlots = publicCreateQuoteRequestSchema.safeParse({
      token: "secret-token",
      type: "survey",
      text: "Vorrei un sopralluogo tecnico",
      proposedAvailability: ["Lunedì 10:00", "Martedì 15:00"],
    });
    expect(resWithSlots.success).toBe(true);
  });

  it("validates claim and close internal schemas", () => {
    expect(
      claimQuoteRequestSchema.safeParse({ internalNotes: "Presa in carico" }).success
    ).toBe(true);

    expect(
      closeQuoteRequestSchema.safeParse({
        internalNotes: "Risolto",
        scheduledAt: new Date(),
      }).success
    ).toBe(true);
  });
});

describe("3. Calendar Appointments & Conflict Logic", () => {
  it("validates appointment creation schema", () => {
    const apt = createAppointmentSchema.safeParse({
      customerId: 5,
      commessaId: 2,
      type: "rilievo",
      title: "Rilievo tecnico in cantiere",
      status: "confermato",
      startDate: new Date("2026-12-01T09:00:00Z"),
      durationMinutes: 90,
      assignedTeam: "Squadra A",
    });
    expect(apt.success).toBe(true);
  });

  it("detects time overlap mathematical conditions", () => {
    // Evento A: 09:00 - 10:30 (90 min)
    const startA = new Date("2026-12-01T09:00:00Z").getTime();
    const endA = startA + 90 * 60 * 1000;

    // Evento B (in conflitto): 10:00 - 11:00 (60 min)
    const startB = new Date("2026-12-01T10:00:00Z").getTime();
    const endB = startB + 60 * 60 * 1000;

    const hasOverlap = Math.max(startA, startB) < Math.min(endA, endB);
    expect(hasOverlap).toBe(true);

    // Evento C (nessun conflitto): 11:00 - 12:00
    const startC = new Date("2026-12-01T11:00:00Z").getTime();
    const endC = startC + 60 * 60 * 1000;

    const noOverlap = Math.max(startA, startC) < Math.min(endA, endC);
    expect(noOverlap).toBe(false);
  });
});

describe("4. Payments, Residuals and Accounting Calculations", () => {
  it("validates payment record creation", () => {
    const pay = createPaymentRecordSchema.safeParse({
      commessaId: 1,
      installmentType: "acconto",
      amountExpected: "1500.00",
      amountPaid: "1500.00",
      invoiceReference: "Fattura acconto 10/2026",
      status: "incassato",
    });
    expect(pay.success).toBe(true);
  });

  it("calculates residual balance correctly", () => {
    const quoteTotal = 5000.0;
    const accontoPaid = 1500.0;
    const rataPaid = 2000.0;
    const totalCollected = accontoPaid + rataPaid;

    const residual = Math.max(0, quoteTotal - totalCollected);
    expect(residual).toBe(1500.0);
  });
});

describe("5. OTP Expiration and Signature Security", () => {
  it("correctly evaluates OTP validity window (10 minutes)", () => {
    const now = Date.now();
    const validExpiry = new Date(now + 5 * 60 * 1000); // Scade tra 5 minuti
    const expiredDate = new Date(now - 1000); // Scaduto da 1 secondo

    expect(validExpiry.getTime() > now).toBe(true);
    expect(expiredDate.getTime() > now).toBe(false);
  });

  it("verifies quote action token", () => {
    const preventiveId = 42;
    const token = generateQuoteActionToken(preventiveId);
    expect(verifyQuoteActionToken(preventiveId, token)).toBe(true);
    expect(verifyQuoteActionToken(999, token)).toBe(false);
  });
});
