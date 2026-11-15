import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type { email } from "@/lib/db/schema";
import type { preventive } from "./preventive";
import type { Commercial } from "./commercial";
import type { Reminder } from "./reminder";
import type { Customer } from "./customer";

export type Email = InferSelectModel<typeof email>;
export type NewEmail = InferInsertModel<typeof email>;

export type EmailWithRelations = Email & {
  preventive?: preventive;
  commercial?: Commercial;
  reminders?: Reminder[];
};

export interface EmailFilters {
  preventiveId?: number;
  commercialId?: string;
  status?: string;
}

export interface EmailAttachment {
  filename: string;
  content: Buffer;
  contentType: string;
}

export interface SendEmailOptions {
  to: string;
  toName?: string;
  subject: string;
  htmlContent: string;
  fromOverride?: string;
  attachments?: EmailAttachment[];
}

export interface BuildPreventivoEmailOptions {
  preventivo: preventive;
  customer: Customer;
  customMessage?: string;
  emailType?: string;
}
