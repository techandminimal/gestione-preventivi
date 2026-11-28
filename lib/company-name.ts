const LEGACY_COMPANY_NAMES = new Set([
  "Infissi & Design S.r.l.",
  "Rossi Serramenti & Design",
  "SG Serramenti S.n.c.",
]);

export function resolveCompanyName(
  companyName: string | null | undefined,
  fallbackName: string
): string {
  if (!companyName || LEGACY_COMPANY_NAMES.has(companyName)) {
    return fallbackName;
  }

  return companyName;
}
