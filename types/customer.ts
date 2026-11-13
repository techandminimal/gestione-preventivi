import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type { customer } from "@/lib/db/schema";
import type { preventive } from "./preventive";

export type Customer = InferSelectModel<typeof customer>;


export type CustomerWithPreventivi = Customer & {
  preventivi?: preventive[];
};
