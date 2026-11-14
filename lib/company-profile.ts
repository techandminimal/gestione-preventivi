export interface CompanyProfile {
  companyName: string;
  companyClaim: string;
  addressLine: string;
  contactLine: string;
  websiteAndVat: string;
}

export const DEFAULT_COMPANY_PROFILE: CompanyProfile = {
  companyName: "SG Serramenti S.n.c.",
  companyClaim:
    "di Sebastiani Giovanni & C. · Infissi, Grate e Serramenti su Misura",
  addressLine: "Via Gina Mazza, 23 · 00156 Roma (RM)",
  contactLine: "Tel. 06 4502201 · Cell. 328 1611811 · sgserramentisnc@libero.it",
  websiteAndVat: "www.sgserramentiroma.com",
};

const STORAGE_KEY = "gestione_preventivi_company_profile_v1";

export function getStoredCompanyProfile(): CompanyProfile {
  if (typeof window === "undefined") {
    return DEFAULT_COMPANY_PROFILE;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_COMPANY_PROFILE;
    const parsed = JSON.parse(raw) as Partial<CompanyProfile>;
    return {
      companyName:
        parsed.companyName?.trim() || DEFAULT_COMPANY_PROFILE.companyName,
      companyClaim:
        parsed.companyClaim?.trim() || DEFAULT_COMPANY_PROFILE.companyClaim,
      addressLine:
        parsed.addressLine?.trim() || DEFAULT_COMPANY_PROFILE.addressLine,
      contactLine:
        parsed.contactLine?.trim() || DEFAULT_COMPANY_PROFILE.contactLine,
      websiteAndVat:
        parsed.websiteAndVat?.trim() || DEFAULT_COMPANY_PROFILE.websiteAndVat,
    };
  } catch {
    return DEFAULT_COMPANY_PROFILE;
  }
}

export function saveStoredCompanyProfile(profile: CompanyProfile): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // ignore storage errors
  }
}

export function getCompanyInitials(companyName: string): string {
  const words = companyName
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(
      (w) =>
        w.length > 0 &&
        !["srl", "srls", "snc", "sas", "spa", "di", "e", "del", "della"].includes(
          w.toLowerCase()
        )
    );
  if (words.length === 0) return "SR";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return `${words[0][0]}${words[1][0]}`.toUpperCase();
}
