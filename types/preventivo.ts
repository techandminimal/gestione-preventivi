import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type { preventivo } from "@/lib/db/schema";
import type { Customer } from "./customer";
import type { Commercial } from "./commercial";
import type { Service } from "./service";
import type { Email } from "./email";
import type { Reminder } from "./reminder";

export type Preventivo = InferSelectModel<typeof preventivo>;
export type NewPreventivo = InferInsertModel<typeof preventivo>;

export type PreventivoWithRelations = Preventivo & {
  customer?: Customer;
  commercial?: Commercial;
  services?: Service[];
  emails?: Email[];
  reminders?: Reminder[];
};

export type preventive = Preventivo;
export type Newpreventive = NewPreventivo;
export type preventiveWithRelations = PreventivoWithRelations;
