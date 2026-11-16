import { z } from "zod";

// Regex Telefono: ammette prefisso opzionale (+ o 00), cifre, spazi, trattini e parentesi. Almeno 5 cifre complessive.
const phoneRegex = /^(\+?[0-9\s\-\(\)\/]{5,30})$/;

// Regex P.IVA / Codice Fiscale italiano:
// - P.IVA: 11 cifre (es. 01234567890) oppure prefisso IT + 11 cifre (es. IT01234567890)
// - Codice Fiscale persone fisiche: 16 caratteri alfanumerici (es. RSSMRC78M12H501K)
// - Partite IVA / Codici comunitari europei: 2 lettere paese + da 8 a 12 caratteri alfanumerici
const vatOrFiscalCodeRegex = /^(IT)?[0-9]{11}$|^[A-Z]{6}[0-9]{2}[A-Z][0-9]{2}[A-Z][0-9]{3}[A-Z]$|^[A-Z]{2}[0-9A-Z]{8,12}$/i;

export const createCustomerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { message: "Il nome o la ragione sociale è obbligatorio" })
    .max(150, { message: "Il nome non può superare i 150 caratteri" }),
  email: z
    .email({ message: "Inserisci un indirizzo email valido" }),
  phone: z
    .string()
    .trim()
    .refine((val) => !val || phoneRegex.test(val), {
      message: "Il numero di telefono contiene caratteri non validi (sono consentite solo cifre, +, -, spazi)",
    })
    .optional(),
  vatNumber: z
    .string()
    .trim()
    .refine((val) => {
      if (!val) return true;
      const clean = val.replace(/\s+/g, "");
      return vatOrFiscalCodeRegex.test(clean);
    }, {
      message: "Partita IVA o Codice Fiscale non valido (es. 11 cifre numeriche o 16 caratteri per CF)",
    })
    .transform((val) => val ? val.replace(/\s+/g, "").toUpperCase() : val)
    .optional(),
  address: z.string().trim().optional(),
  contactPerson: z.string().trim().optional(),
});

export const updateCustomerSchema = createCustomerSchema.partial();

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
