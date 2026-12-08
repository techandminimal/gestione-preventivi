import { z } from "zod";

export const companySettingsSchema = z.object({
  name: z.string().trim().min(1, "La ragione sociale è obbligatoria").max(150),
  claim: z.string().trim().max(255).optional().nullable(),
  category: z.string().trim().max(100).optional().nullable(),
  vatNumber: z.string().trim().max(50).optional().nullable(),
  address: z.string().trim().max(500).optional().nullable(),
  iban: z.string().trim().max(50).optional().nullable(),
  email: z.string().trim().email("Email non valida").or(z.literal("")).optional().nullable(),
  phone: z.string().trim().max(50).optional().nullable(),
  logoUrl: z.string().trim().max(2000).optional().nullable(),
  defaultTaxDeductionRate: z.coerce.number().int().min(0).max(100).default(50),
  defaultPaymentTerms: z.string().trim().max(2000).optional().nullable(),
  defaultFollowupDays: z.coerce.number().int().min(0).max(365).default(3),
  defaultAutoFollowup: z.boolean().default(true),
});

export type CompanySettingsInput = z.infer<typeof companySettingsSchema>;
