import { z } from "zod";

export const createEmailSchema = z.object({
  preventiveId: z
    .number()
    .int()
    .positive({ error: "preventive ID must be a positive integer" }),
  commercialId: z
    .string()
    .trim()
    .min(1, { error: "Commercial ID is required" }),
  mittente: z
    .email({ error: "Invalid sender email address" })
    .max(150, { error: "Sender email is too long" })
    .optional(),
  destinatario: z
    .email({ error: "Invalid recipient email address" })
    .max(150, { error: "Recipient email is too long" })
    .optional(),
  object: z
    .string()
    .trim()
    .min(1, { error: "Email subject is required" })
    .max(255, { error: "Email subject is too long" })
    .optional(),
  body: z.string().trim().optional(),
  emailType: z
    .string()
    .trim()
    .max(30, { error: "Email type is too long" })
    .default("initial_quote"),
  status: z
    .string()
    .trim()
    .max(20, { error: "Status is too long" })
    .default("queued"),
  sentAt: z.coerce.date().optional(),
});

export const updateEmailSchema = createEmailSchema.partial();

export type CreateEmailInput = z.infer<typeof createEmailSchema>;
export type UpdateEmailInput = z.infer<typeof updateEmailSchema>;
