import { describe, it, expect } from "vitest";
import {
  normalizeRole,
  canAccessSection,
  canViewFinancials,
  canManageUsers,
  getDefaultSectionForRole,
} from "../permissions";

describe("permissions", () => {
  it("normalizes role variants accurately", () => {
    expect(normalizeRole("admin")).toBe("admin");
    expect(normalizeRole("Amministratore")).toBe("admin");
    expect(normalizeRole("technician")).toBe("technician");
    expect(normalizeRole("Tecnico / Posatore")).toBe("technician");
    expect(normalizeRole("sales")).toBe("sales");
    expect(normalizeRole(undefined)).toBe("sales");
  });

  it("enforces section permissions per role", () => {
    expect(canAccessSection("admin", "pagamenti")).toBe(true);
    expect(canAccessSection("sales", "pagamenti")).toBe(false);
    expect(canAccessSection("sales", "preventivi")).toBe(true);
    expect(canAccessSection("technician", "calendario")).toBe(true);
    expect(canAccessSection("technician", "preventivi")).toBe(false);
  });

  it("checks financial and user management capabilities", () => {
    expect(canViewFinancials("admin")).toBe(true);
    expect(canViewFinancials("sales")).toBe(true);
    expect(canViewFinancials("technician")).toBe(false);

    expect(canManageUsers("admin")).toBe(true);
    expect(canManageUsers("sales")).toBe(false);
    expect(canManageUsers("technician")).toBe(false);
  });

  it("returns default section per role", () => {
    expect(getDefaultSectionForRole("admin")).toBe("dashboard");
    expect(getDefaultSectionForRole("sales")).toBe("dashboard");
    expect(getDefaultSectionForRole("technician")).toBe("calendario");
  });
});
