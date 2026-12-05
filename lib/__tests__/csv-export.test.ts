import { describe, it, expect } from "vitest";
import { buildCsvContent, escapeCsvCell } from "../csv-export";

describe("csv-export", () => {
  it("escapes cells with quotes, semicolons and newlines", () => {
    expect(escapeCsvCell("semplice")).toBe("semplice");
    expect(escapeCsvCell('ciao "mondo"')).toBe('"ciao ""mondo"""');
    expect(escapeCsvCell("a;b")).toBe('"a;b"');
  });

  it("builds UTF-8 BOM CSV with semicolon delimiter", () => {
    const csv = buildCsvContent(["Nome", "Totale"], [["Rossi S.r.l.", 1200]]);
    expect(csv.startsWith("\uFEFFNome;Totale\r\n")).toBe(true);
    expect(csv.endsWith("Rossi S.r.l.;1200")).toBe(true);
  });
});
