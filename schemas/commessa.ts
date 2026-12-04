import { z } from "zod";
import { COMMESSA_PHASES } from "@/types/commessa";

export const commessaPhaseSchema = z
  .string()
  .trim()
  .min(1, { error: "La fase è obbligatoria" })
  .max(50, { error: "La fase è troppo lunga (max 50 caratteri)" });

export const createCommessaSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1, { error: "Il codice commessa è obbligatorio" })
    .max(50, { error: "Il codice commessa è troppo lungo" })
    .optional(),
  preventiveId: z
    .number()
    .int()
    .positive({ error: "ID preventivo non valido" }),
  phase: commessaPhaseSchema.default("rilievo"),
  assignedTechnicianId: z.string().trim().optional().nullable(),
  supplierCost: z.coerce.number().min(0).optional(),
  installationCost: z.coerce.number().min(0).optional(),
  notes: z.string().trim().optional().nullable(),
  rilievoPlannedAt: z.coerce.date().optional().nullable(),
  rilievoActualAt: z.coerce.date().optional().nullable(),
  produzionePlannedAt: z.coerce.date().optional().nullable(),
  produzioneActualAt: z.coerce.date().optional().nullable(),
  consegnaPlannedAt: z.coerce.date().optional().nullable(),
  consegnaActualAt: z.coerce.date().optional().nullable(),
  posaPlannedAt: z.coerce.date().optional().nullable(),
  posaActualAt: z.coerce.date().optional().nullable(),
});

export const updateCommessaSchema = createCommessaSchema
  .omit({ preventiveId: true })
  .partial();

export type CreateCommessaInput = z.infer<typeof createCommessaSchema>;
export type UpdateCommessaInput = z.infer<typeof updateCommessaSchema>;
