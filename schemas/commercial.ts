import { z } from "zod";

export const createCommercialSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, { error: "Name is required" })
    .max(100, { error: "Name is too long" }),
  email: z
    .email({ error: "Invalid email address" })
    .max(150, { error: "Email is too long" }),
  phone: z
    .string()
    .trim()
    .max(30, { error: "Phone number is too long" })
    .optional(),
  role: z
    .string()
    .trim()
    .max(20, { error: "Role is too long" })
    .default("sales"),
  isActive: z.boolean().default(true),
  image: z.url({ error: "Invalid image URL" }).optional(),
});

export const updateCommercialSchema = createCommercialSchema.partial();

export type CreateCommercialInput = z.infer<typeof createCommercialSchema>;
export type UpdateCommercialInput = z.infer<typeof updateCommercialSchema>;
