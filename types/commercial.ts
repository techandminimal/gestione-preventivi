import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type { user } from "@/lib/db/schema";
import type { preventive } from "./preventive";
import type { Email } from "./email";
import type { Reminder } from "./reminder";

export type Commercial = InferSelectModel<typeof user>;
export type NewCommercial = InferInsertModel<typeof user>;

export type CommercialWithRelations = Commercial & {
  preventivi?: preventive[];
  emails?: Email[];
  reminders?: Reminder[];
};
