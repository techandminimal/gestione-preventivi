import { z } from "zod";
import {
  QUOTE_REQUEST_TYPES,
  QUOTE_REQUEST_STATUSES,
} from "@/types/quote-request";

export const quoteRequestTypeSchema = z.enum(QUOTE_REQUEST_TYPES);
export const quoteRequestStatusSchema = z.enum(QUOTE_REQUEST_STATUSES);

export const publicCreateQuoteRequestSchema = z
  .object({
    token: z.string().min(1, { error: "Token di autorizzazione obbligatorio" }),
    type: quoteRequestTypeSchema,
    text: z
      .string()
      .trim()
      .min(3, { error: "Inserisci un messaggio dettagliato (almeno 3 caratteri)" }),
    proposedAvailability: z
      .array(z.string().trim().min(1))
      .optional()
      .nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.type === "survey") {
      if (
        !data.proposedAvailability ||
        data.proposedAvailability.filter(Boolean).length === 0
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Proponi almeno una data o fascia oraria per il sopralluogo",
          path: ["proposedAvailability"],
        });
      }
    }
  });

export const claimQuoteRequestSchema = z.object({
  internalNotes: z.string().trim().optional(),
});

export const closeQuoteRequestSchema = z.object({
  internalNotes: z.string().trim().optional(),
  scheduledAt: z.coerce.date().optional().nullable(),
});

export const updateQuoteRequestSchema = z.object({
  status: quoteRequestStatusSchema.optional(),
  internalNotes: z.string().trim().optional().nullable(),
  scheduledAt: z.coerce.date().optional().nullable(),
});

export type PublicCreateQuoteRequestInput = z.infer<
  typeof publicCreateQuoteRequestSchema
>;
export type ClaimQuoteRequestInput = z.infer<typeof claimQuoteRequestSchema>;
export type CloseQuoteRequestInput = z.infer<typeof closeQuoteRequestSchema>;
export type UpdateQuoteRequestInput = z.infer<typeof updateQuoteRequestSchema>;
