import { describe, expect, it } from "vitest";
import { computeWorkStartDate, parseTimelineToDays } from "../appointments";
import type { Preventivo } from "@/types/preventive";

describe("parseTimelineToDays", () => {
  it("interpreta intervalli in settimane prendendo il massimo", () => {
    expect(parseTimelineToDays("3-4 settimane dalla conferma")).toBe(28);
  });
  it("interpreta giorni e mesi", () => {
    expect(parseTimelineToDays("10 giorni")).toBe(10);
    expect(parseTimelineToDays("2 mesi")).toBe(60);
  });
  it("restituisce null se non interpretabile", () => {
    expect(parseTimelineToDays("a breve")).toBeNull();
    expect(parseTimelineToDays("")).toBeNull();
  });
});

describe("computeWorkStartDate", () => {
  const base = new Date("2026-12-07T10:00:00"); // lunedì

  it("usa la tempistica più lunga tra le voci", () => {
    const p = {
      timeline: "",
      modules: [{ timeline: "1 settimana" }, { timeline: "3-4 settimane" }],
    } as unknown as Preventivo;
    const d = computeWorkStartDate(p, base);
    expect(d.toDateString()).toBe(new Date("2027-01-04T09:00:00").toDateString());
    expect(d.getHours()).toBe(9);
  });

  it("usa 7 giorni come default e salta il weekend", () => {
    const friday = new Date("2026-12-04T10:00:00");
    const p = { timeline: "", modules: [] } as unknown as Preventivo;
    const d = computeWorkStartDate(p, friday); // +7 = venerdì 11
    expect(d.getDay()).toBe(5);
    const p2 = { timeline: "", modules: [{ timeline: "8 giorni" }] } as unknown as Preventivo;
    expect(computeWorkStartDate(p2, friday).getDay()).toBe(1); // sabato -> lunedì
  });
});
