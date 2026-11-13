import { z } from "zod";

export const createCustomerSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, { error: "Name is required" })
        .max(150, { error: "Name is too long" }),
    email: z
        .email({ error: "Invalid email address" })
        .max(150, { error: "Email is too long" }),
    phone: z
        .string()
        .trim()
        .max(30, { error: "Phone number is too long" })
        .optional(),
    vatNumber: z
        .string()
        .trim()
        .max(30, { error: "VAT number is too long" })
        .optional(),
});

export const updateCustomerSchema = createCustomerSchema.partial();

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
