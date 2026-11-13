import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type { email } from "@/lib/db/schema";
import type { preventive } from "./preventive";
import type { Commercial } from "./commercial";
import type { Reminder } from "./reminder";

export type Email = InferSelectModel<typeof email>;
export type NewEmail = InferInsertModel<typeof email>;

export type EmailWithRelations = Email & {
  preventive?: preventive;
  commercial?: Commercial;
  reminders?: Reminder[];
};
