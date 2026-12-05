export const USER_ROLES = ["admin", "sales", "technician"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export type AppSection =
  | "dashboard"
  | "preventivi"
  | "clienti"
  | "commesse"
  | "calendario"
  | "richieste"
  | "pagamenti"
  | "analytics"
  | "listino"
  | "settings";

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Amministratore",
  sales: "Commerciale",
  technician: "Tecnico / Posatore",
};

export function normalizeRole(role?: string | null): UserRole {
  const value = (role ?? "").trim().toLowerCase();
  if (value === "admin" || value === "amministratore") return "admin";
  if (
    value === "technician" ||
    value === "tecnico" ||
    value === "posatore" ||
    value === "tecnico / posatore"
  ) {
    return "technician";
  }
  return "sales";
}

const SECTION_PERMISSIONS: Record<UserRole, ReadonlySet<AppSection>> = {
  admin: new Set<AppSection>([
    "dashboard",
    "preventivi",
    "clienti",
    "commesse",
    "calendario",
    "richieste",
    "pagamenti",
    "analytics",
    "listino",
    "settings",
  ]),
  sales: new Set<AppSection>([
    "dashboard",
    "preventivi",
    "clienti",
    "commesse",
    "calendario",
    "richieste",
    "listino",
  ]),
  technician: new Set<AppSection>(["calendario", "commesse"]),
};

export function canAccessSection(role: UserRole, section: AppSection): boolean {
  return SECTION_PERMISSIONS[role].has(section);
}

export function canViewFinancials(role: UserRole): boolean {
  return role === "admin" || role === "sales";
}

export function canManageUsers(role: UserRole): boolean {
  return role === "admin";
}

export function getDefaultSectionForRole(role: UserRole): AppSection {
  if (role === "technician") return "calendario";
  return "dashboard";
}
