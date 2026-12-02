import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type { commessa } from "@/lib/db/schema";
import type { Preventive } from "./preventive";
import type { Customer } from "./customer";

export const COMMESSA_PHASES = [
  "rilievo",
  "produzione",
  "consegna",
  "posa",
  "completata",
] as const;

export type CommessaPhase = (typeof COMMESSA_PHASES)[number];

export type Commessa = InferSelectModel<typeof commessa>;
export type NewCommessa = InferInsertModel<typeof commessa>;

export type CommessaWithRelations = Commessa & {
  preventive?: Preventive & {
    customer?: Customer;
  };
};

export interface CommessaFilters {
  preventiveId?: number;
  phase?: CommessaPhase;
  search?: string;
}

export interface CommessaMarginResult {
  revenue: number;
  supplierCost: number;
  installationCost: number;
  totalCosts: number;
  netMargin: number;
  marginPercent: number;
}
