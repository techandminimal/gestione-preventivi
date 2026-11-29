import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type { paymentRecord } from "@/lib/db/schema";
import type { Commessa } from "./commessa";
import type { Preventive } from "./preventive";
import type { Customer } from "./customer";

export const PAYMENT_STATUSES = [
  "in_attesa",
  "parziale",
  "incassato",
  "scaduto",
] as const;

export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export const INSTALLMENT_TYPES = [
  "acconto",
  "saldo",
  "rata",
] as const;

export type InstallmentType = (typeof INSTALLMENT_TYPES)[number];

export type PaymentRecord = InferSelectModel<typeof paymentRecord>;
export type NewPaymentRecord = InferInsertModel<typeof paymentRecord>;

export type PaymentRecordWithRelations = PaymentRecord & {
  commessa?: Commessa & {
    preventive?: Preventive & {
      customer?: Customer;
    };
  };
};

export interface PaymentSummary {
  totalAcceptedQuotes: number;
  totalInvoicedRegistered: number;
  totalCollected: number;
  totalResidual: number;
}
