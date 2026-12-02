import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type { appointment } from "@/lib/db/schema";
import type { Customer } from "./customer";
import type { Commessa } from "./commessa";
import type { Preventive } from "./preventive";

export const APPOINTMENT_TYPES = [
  "sopralluogo",
  "rilievo",
  "consegna",
  "posa",
] as const;

export type AppointmentType = (typeof APPOINTMENT_TYPES)[number];

export const APPOINTMENT_STATUSES = [
  "proposto",
  "confermato",
  "completato",
  "riprogrammato",
] as const;

export type AppointmentStatus = (typeof APPOINTMENT_STATUSES)[number];

export type Appointment = InferSelectModel<typeof appointment>;
export type NewAppointment = InferInsertModel<typeof appointment>;

export type AppointmentWithRelations = Appointment & {
  customer?: Customer;
  commessa?: Commessa;
  preventive?: Preventive;
  hasConflict?: boolean;
  conflictDetails?: string[];
};

export interface AppointmentFilters {
  customerId?: number;
  commessaId?: number;
  preventiveId?: number;
  type?: AppointmentType;
  status?: AppointmentStatus;
  assignedTeam?: string;
  startDateFrom?: string;
  startDateTo?: string;
}

export interface ConflictCheckResult {
  hasConflict: boolean;
  conflicts: Array<{
    id: number;
    title: string;
    startDate: Date;
    durationMinutes: number;
    assignedTeam: string | null;
  }>;
}
