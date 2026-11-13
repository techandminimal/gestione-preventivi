import { z } from "zod";

export const createpreventiveSchema = z.object({
  quoteNumber: z
    .string()
    .trim()
    .min(1, { error: "Quote number is required" })
    .max(30, { error: "Quote number is too long" }),
  customerId: z
    .number()
    .int()
    .positive({ error: "Customer ID must be a positive integer" }),
  commercialId: z
    .string()
    .trim()
    .min(1, { error: "Commercial ID is required" }),
  status: z
    .string()
    .trim()
    .max(30, { error: "Status is too long" })
    .default("draft"),
  totalAmount: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, { error: "Invalid total amount format" })
    .default("0.00"),
  followupDays: z
    .number()
    .int()
    .min(0, { error: "Follow-up days cannot be negative" })
    .default(3),
  autoFollowup: z.boolean().default(false),
  pdfUrl: z.url({ error: "Invalid PDF URL" }).optional(),
  sentAt: z.coerce.date().optional(),
});

export const updatepreventiveSchema = createpreventiveSchema.partial();

export type CreatepreventiveInput = z.infer<typeof createpreventiveSchema>;
export type UpdatepreventiveInput = z.infer<typeof updatepreventiveSchema>;

// Aliases for consistency
export const createPreventivoSchema = createpreventiveSchema;
export const updatePreventivoSchema = updatepreventiveSchema;
export type CreatePreventivoInput = CreatepreventiveInput;
export type UpdatePreventivoInput = UpdatepreventiveInput;
