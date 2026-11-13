import { z } from "zod";

export const createServiceSchema = z.object({
  preventiveId: z
    .number()
    .int()
    .positive({ error: "preventive ID must be a positive integer" }),
  name: z
    .string()
    .trim()
    .min(1, { error: "Service name is required" })
    .max(150, { error: "Service name is too long" }),
  description: z.string().trim().optional(),
  quantity: z
    .number()
    .int()
    .positive({ error: "Quantity must be at least 1" })
    .default(1),
  unitPrice: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, { error: "Invalid unit price format" }),
});

export const updateServiceSchema = createServiceSchema.partial();

export type CreateServiceInput = z.infer<typeof createServiceSchema>;
export type UpdateServiceInput = z.infer<typeof updateServiceSchema>;
