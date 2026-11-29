import { z } from "zod";
import {
  APPOINTMENT_TYPES,
  APPOINTMENT_STATUSES,
} from "@/types/appointment";

export const appointmentTypeSchema = z.enum(APPOINTMENT_TYPES);
export const appointmentStatusSchema = z.enum(APPOINTMENT_STATUSES);

export const createAppointmentSchema = z.object({
  customerId: z.number().int().positive({ error: "Cliente obbligatorio" }),
  commessaId: z.number().int().positive().optional().nullable(),
  preventiveId: z.number().int().positive().optional().nullable(),
  type: appointmentTypeSchema,
  title: z
    .string()
    .trim()
    .min(2, { error: "Titolo appuntamento troppo breve" })
    .max(200),
  status: appointmentStatusSchema.default("confermato"),
  startDate: z.coerce.date({ error: "Data e ora inizio non valide" }),
  durationMinutes: z
    .number()
    .int()
    .min(15, { error: "Durata minima 15 minuti" })
    .max(1440, { error: "Durata massima 24 ore" })
    .default(60),
  address: z.string().trim().optional().nullable(),
  assignedTeam: z.string().trim().optional().nullable(),
  notes: z.string().trim().optional().nullable(),
});

export const updateAppointmentSchema = createAppointmentSchema.partial();

export type CreateAppointmentInput = z.infer<typeof createAppointmentSchema>;
export type UpdateAppointmentInput = z.infer<typeof updateAppointmentSchema>;
