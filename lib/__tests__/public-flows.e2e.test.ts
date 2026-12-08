import { describe, it, expect, vi, beforeEach } from "vitest";
import { generateQuoteActionToken } from "@/lib/preventive";

const mockExecute = vi.fn();
const mockSelect = vi.fn();

vi.mock("@/lib/db", () => ({
  db: {
    execute: (...args: unknown[]) => mockExecute(...args),
    select: (...args: unknown[]) => mockSelect(...args),
  },
}));

describe("Public critical flows E2E", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.BETTER_AUTH_SECRET = "test-secret-for-e2e-flows-32-chars!!";
  });

  it("GET /api/health returns 200 when database is reachable", async () => {
    mockExecute.mockResolvedValueOnce({ rows: [{ "?column?": 1 }] });
    const { GET } = await import("@/app/api/health/route");

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.status).toBe("ok");
    expect(body.database).toBe("ok");
    expect(typeof body.timestamp).toBe("string");
  });

  it("GET /api/health returns 503 when database check fails", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockExecute.mockRejectedValueOnce(new Error("Connection refused"));
    const { GET } = await import("@/app/api/health/route");

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(503);
    expect(body.status).toBe("degraded");
    expect(body.database).toBe("error");
    expect(errorSpy).toHaveBeenCalledTimes(1);
    errorSpy.mockRestore();
  });

  it("GET /api/public/preventivo/[id] rejects invalid HMAC token with 403", async () => {
    const { GET } = await import("@/app/api/public/preventivo/[id]/route");

    const req = new Request("http://localhost:3000/api/public/preventivo/1?token=invalid");
    const res = await GET(req, { params: Promise.resolve({ id: "1" }) });

    expect(res.status).toBe(403);
  });

  it("GET /api/public/preventivo/[id] returns quote data for valid HMAC token", async () => {
    const futureDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const mockQuote = {
      id: 42,
      quoteNumber: "INF-2026-042",
      status: "sent",
      customerId: 7,
      totalAmount: "1500.00",
      validUntil: futureDate,
      sentAt: new Date(),
      createdAt: new Date(),
      itemsJson: "[]",
      notes: "Test note",
      signatureCertificate: null,
    };
    const mockCustomer = {
      id: 7,
      name: "Mario Rossi",
      email: "mario@example.com",
    };

    mockSelect
      .mockReturnValueOnce({
        from: () => ({
          where: async () => [mockQuote],
        }),
      })
      .mockReturnValueOnce({
        from: () => ({
          where: async () => [mockCustomer],
        }),
      });

    const { GET } = await import("@/app/api/public/preventivo/[id]/route");
    const token = generateQuoteActionToken(42);
    const req = new Request(`http://localhost:3000/api/public/preventivo/42?token=${token}`);
    const res = await GET(req, { params: Promise.resolve({ id: "42" }) });
    const body = await res.json();

    expect(res.status).toBe(200);
    expect(body.preventivo.id).toBe(42);
    expect(body.preventivo.quoteNumber).toBe("INF-2026-042");
    expect(body.customer?.name).toBe("Mario Rossi");
    expect(typeof body.documentHash).toBe("string");
  });
});
