import { z } from "zod";

export const createPriceListItemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "Il nome della voce è obbligatorio" })
    .max(150, { error: "Nome troppo lungo" }),
  description: z.string().trim().optional().nullable(),
  practicalBenefit: z.string().trim().optional().nullable(),
  timeline: z.string().trim().optional().nullable(),
  category: z.string().trim().max(80).default(""),
  unitPrice: z.coerce.number().min(0, { error: "Il prezzo deve essere >= 0" }),
  unit: z.string().trim().max(30).default("pz"),
  isActive: z.boolean().default(true),
});

export const updatePriceListItemSchema = createPriceListItemSchema.partial();

export type CreatePriceListItemInput = z.infer<typeof createPriceListItemSchema>;
export type UpdatePriceListItemInput = z.infer<typeof updatePriceListItemSchema>;

export const createPriceListCategorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "Nome categoria obbligatorio" })
    .max(80, { error: "Nome categoria troppo lungo" }),
});

export const renamePriceListCategorySchema = z.object({
  oldName: z.string().trim().min(1).max(80),
  newName: z
    .string()
    .trim()
    .min(1, { error: "Nuovo nome obbligatorio" })
    .max(80, { error: "Nome categoria troppo lungo" }),
});
