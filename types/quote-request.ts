import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type { quoteRequest } from "@/lib/db/schema";
import type { Preventive } from "./preventive";
import type { Commercial } from "./commercial";
import type { Customer } from "./customer";

export const QUOTE_REQUEST_TYPES = [
  "question",
  "change_request",
  "survey",
] as const;

export type QuoteRequestType = (typeof QUOTE_REQUEST_TYPES)[number];

export const QUOTE_REQUEST_STATUSES = [
  "open",
  "in_progress",
  "closed",
] as const;

export type QuoteRequestStatus = (typeof QUOTE_REQUEST_STATUSES)[number];

export type QuoteRequest = InferSelectModel<typeof quoteRequest>;
export type NewQuoteRequest = InferInsertModel<typeof quoteRequest>;

export type QuoteRequestWithRelations = QuoteRequest & {
  preventive?: Preventive & {
    customer?: Customer;
  };
  commercial?: Commercial;
};

export interface QuoteRequestFilters {
  preventiveId?: number;
  commercialId?: string;
  status?: QuoteRequestStatus;
  type?: QuoteRequestType;
}
