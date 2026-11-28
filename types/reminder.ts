import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type { reminder } from "@/lib/db/schema";
import type { preventive } from "./preventive";
import type { Email } from "./email";
import type { Commercial } from "./commercial";

export type Reminder = InferSelectModel<typeof reminder>;
export type NewReminder = InferInsertModel<typeof reminder>;

export type ReminderWithRelations = Reminder & {
  preventive?: preventive;
  email?: Email;
  commercial?: Commercial;
};

export interface ReminderFilters {
  preventiveId?: number;
  commercialId?: string;
  status?: "pending" | "processing" | "sent" | "failed" | "cancelled";
}

export interface ProcessFollowupsResult {
  processed: number;
  sent: number;
  cancelled: number;
  failed: number;
  details: Array<{
    preventiveId: number;
    quoteNumber: string;
    recipient: string;
    status: "sent" | "cancelled" | "failed";
  }>;
}
