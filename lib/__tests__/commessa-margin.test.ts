import { describe, it, expect } from "vitest";
import { calculateCommessaMargin } from "../commessa-margin";

describe("calculateCommessaMargin", () => {
  it("calculates net margin and percentage from numbers and strings", () => {
    const result = calculateCommessaMargin("10000", 4000, "1000");
    expect(result.revenue).toBe(10000);
    expect(result.totalCosts).toBe(5000);
    expect(result.netMargin).toBe(5000);
    expect(result.marginPercent).toBe(50);
  });

  it("handles zero or invalid inputs safely", () => {
    const result = calculateCommessaMargin(0, null, undefined);
    expect(result.revenue).toBe(0);
    expect(result.totalCosts).toBe(0);
    expect(result.netMargin).toBe(0);
    expect(result.marginPercent).toBe(0);
  });
});
