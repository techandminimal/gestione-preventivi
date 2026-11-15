import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type { preventivo } from "@/lib/db/schema";
import type { Customer } from "./customer";
import type { Commercial } from "./commercial";
import type { Service } from "./service";
import type { Email } from "./email";
import type { Reminder } from "./reminder";

export type Preventive = InferSelectModel<typeof preventivo>;
export type NewPreventive = InferInsertModel<typeof preventivo>;

export type PreventiveWithRelations = Preventive & {
  customer?: Customer;
  commercial?: Commercial;
  services?: Service[];
  emails?: Email[];
  reminders?: Reminder[];
};

// Aliases for compatibility
export type Preventivo = Preventive;
export type NewPreventivo = NewPreventive;
export type PreventivoWithRelations = PreventiveWithRelations;
export type preventive = Preventive;
export type Newpreventive = NewPreventive;
export type preventiveWithRelations = PreventiveWithRelations;
