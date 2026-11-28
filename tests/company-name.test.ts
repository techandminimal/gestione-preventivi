import { describe, expect, it } from "vitest";
import { resolveCompanyName } from "../lib/company-name";

describe("resolveCompanyName", () => {
  it("uses the supplied fallback for missing or legacy names", () => {
    const fallbackName = "Aura Serramenti S.r.l.";

    expect(resolveCompanyName(undefined, fallbackName)).toBe(fallbackName);
    expect(resolveCompanyName("", fallbackName)).toBe(fallbackName);
    expect(
      resolveCompanyName("Infissi & Design S.r.l.", fallbackName)
    ).toBe(fallbackName);
    expect(
      resolveCompanyName("Rossi Serramenti & Design", fallbackName)
    ).toBe(fallbackName);
    expect(resolveCompanyName("SG Serramenti S.n.c.", fallbackName)).toBe(
      fallbackName
    );
  });

  it("preserves a non-legacy company name", () => {
    expect(resolveCompanyName("Nuova azienda S.r.l.", "Nome predefinito")).toBe(
      "Nuova azienda S.r.l."
    );
  });
});
