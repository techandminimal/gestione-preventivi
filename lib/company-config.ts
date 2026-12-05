export interface CompanyConfig {
  name: string;
  claim: string;
  category: string;
}

export function getCompanyConfig(): CompanyConfig {
  return {
    name: process.env.COMPANY_NAME?.trim() || "Azienda Demo S.r.l.",
    claim:
      process.env.COMPANY_CLAIM?.trim() ||
      "Gestione Preventivi, Commesse e Clienti",
    category: process.env.COMPANY_CATEGORY?.trim() || "Servizi & Impianti",
  };
}
