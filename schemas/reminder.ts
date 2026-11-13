import { z } from "zod";

export const createReminderSchema = z.object({
  preventiveId: z
    .number()
    .int()
    .positive({ error: "preventive ID must be a positive integer" }),
  emailsId: z
    .number()
    .int()
    .positive({ error: "Email ID must be a positive integer" }),
  commercialId: z
    .string()
    .trim()
    .min(1, { error: "Commercial ID is required" }),
  text: z.string().trim().min(1, { error: "Reminder text is required" }),
  triggerType: z
    .string()
    .trim()
    .min(1, { error: "Trigger type is required" })
    .max(30, { error: "Trigger type is too long" }),
  scheduledAt: z.coerce.date({ error: "Scheduled date is required" }),
  status: z
    .string()
    .trim()
    .max(20, { error: "Status is too long" })
    .default("pending"),
});

export const updateReminderSchema = createReminderSchema.partial();

export type CreateReminderInput = z.infer<typeof createReminderSchema>;
export type UpdateReminderInput = z.infer<typeof updateReminderSchema>;
