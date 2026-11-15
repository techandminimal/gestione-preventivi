import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type { service } from "@/lib/db/schema";
import type { preventive } from "./preventive";

export type Service = InferSelectModel<typeof service>;
export type NewService = InferInsertModel<typeof service>;

export type ServiceWithpreventive = Service & {
  preventive?: preventive;
};

export interface ServiceFilters {
  preventiveId?: number;
}
