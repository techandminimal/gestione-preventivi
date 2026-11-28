import { beforeEach, describe, expect, it, vi } from "vitest";

const { selectMock } = vi.hoisted(() => ({
  selectMock: vi.fn(() => {
    throw new Error("Database unavailable");
  }),
}));

vi.mock("@/lib/db", () => ({
  db: {
    select: selectMock,
  },
}));

vi.mock("@/lib/db/schema", () => ({
  customer: {},
  email: {},
  preventive: {},
  reminder: {},
}));

vi.mock("@/lib/company-name", () => ({
  resolveCompanyName: vi.fn((_name, fallbackName) => fallbackName),
}));

vi.mock("@/lib/email", () => ({
  parseSender: vi.fn(() => ({
    name: "Test",
    email: "test@example.com",
  })),
  sendPreventivoEmail: vi.fn(),
}));

import { processDueFollowups } from "../lib/followup";

describe("processDueFollowups", () => {
  beforeEach(() => {
    selectMock.mockImplementation(() => {
      throw new Error("Database unavailable");
    });
  });

  it("propagates errors and releases its processing lock", async () => {
    await expect(processDueFollowups()).rejects.toThrow("Database unavailable");
    await expect(processDueFollowups()).rejects.toThrow("Database unavailable");
  });
});
