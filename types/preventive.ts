import type { InferInsertModel, InferSelectModel } from "drizzle-orm";
import type { preventivo } from "@/lib/db/schema";
import type { Customer } from "./customer";
import type { Commercial } from "./commercial";
import type { Service } from "./service";
import type { Email } from "./email";
import type { Reminder } from "./reminder";
import type { Commessa } from "./commessa";

export type PreventiveStatus =
  | "draft"
  | "sent"
  | "accepted"
  | "rejected"
  | "cancelled"
  | "failed";

export type Preventive = InferSelectModel<typeof preventivo>;
export type NewPreventive = InferInsertModel<typeof preventivo>;

export type PreventiveWithRelations = Preventive & {
  customer?: Customer;
  commercial?: Commercial;
  services?: Service[];
  emails?: Email[];
  reminders?: Reminder[];
  commessa?: Commessa;
};

export interface PreventivoFilters {
  customerId?: number;
  commercialId?: string;
  status?: PreventiveStatus;
}

export interface SignatureCertificate {
  decision: "accepted" | "rejected";
  signerName?: string;
  signerEmail?: string;
  signatureDataUrl?: string;
  signedAt: string;
  signerIp?: string;
  signerUserAgent?: string;
  documentHash?: string;
  otpVerified?: boolean;
  rejectionReason?: string;
}

export interface PublicQuoteResponse {
  preventivo: Preventive;
  customer: Customer | null;
  documentHash: string;
  signature: SignatureCertificate | null;
}

export interface MonthBucket {
  key: string;
  monthName: string;
  year: number;
  totalQuotes: number;
  acceptedQuotes: number;
  fornituraRevenue: number;
  posaRevenue: number;
  totalVolume: number;
}

// Aliases for compatibility
export type Preventivo = Preventive;
export type NewPreventivo = NewPreventive;
export type PreventivoWithRelations = PreventiveWithRelations;
export type preventive = Preventive;
export type Newpreventive = NewPreventive;
export type preventiveWithRelations = PreventiveWithRelations;
