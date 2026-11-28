import { z } from "zod";
import { PREVENTIVE_STATUSES } from "@/lib/preventive-workflow";

export const moduleItemSchema = z.object({
  id: z.string().optional(),
  code: z.string().optional(),
  category: z.enum(["infisso", "sicurezza", "complemento", "posa"]).optional(),
  parentCode: z.string().optional(),
  name: z.string(),
  dimensions: z.string().optional(),
  openingType: z.string().optional(),
  materialProfile: z.string().optional(),
  glassType: z.string().optional(),
  finishColor: z.string().optional(),
  accessories: z.string().optional(),
  description: z.string(),
  practicalBenefit: z.string(),
  quantity: z.number().int().positive().optional(),
  unitPrice: z.number().nonnegative().optional(),
});

export type ModuleItem = z.infer<typeof moduleItemSchema>;

export const createpreventiveSchema = z.object({
  quoteNumber: z
    .string()
    .trim()
    .min(1, { error: "Quote number is required" })
    .max(30, { error: "Quote number is too long" }),
  customerId: z
    .number()
    .int()
    .positive({ error: "Customer ID must be a positive integer" }),
  commercialId: z
    .string()
    .trim()
    .min(1, { error: "Commercial ID is required" }),
  status: z.enum(PREVENTIVE_STATUSES).default("draft"),
  totalAmount: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, { error: "Invalid total amount format" })
    .default("0.00"),
  setupFee: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, { error: "Invalid setup fee format" })
    .default("0.00")
    .optional(),
  installationFee: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, { error: "Invalid installation fee format" })
    .default("0.00")
    .optional(),
  monthlyFee: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, { error: "Invalid monthly fee format" })
    .default("0.00")
    .optional(),
  discountRate: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, { error: "Invalid discount rate format" })
    .default("0.00")
    .optional(),
  discountAmount: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, { error: "Invalid discount amount format" })
    .default("0.00")
    .optional(),
  taxDeductionRate: z.number().int().min(0).max(100).default(50).optional(),
  paymentTerms: z.string().optional(),
  notes: z.string().optional(),
  companyName: z.string().optional(),
  companyClaim: z.string().optional(),
  objective: z.string().optional(),
  timeline: z.string().optional(),
  recipientAddress: z.string().optional(),
  recipientContact: z.string().optional(),
  modules: z.array(moduleItemSchema).optional(),
  followupDays: z
    .number()
    .int()
    .min(0, { error: "Follow-up days cannot be negative" })
    .default(3),
  autoFollowup: z.boolean().default(false),
  pdfUrl: z.string().optional(),
  sentAt: z.coerce.date().optional(),
});

export const updatepreventiveSchema = createpreventiveSchema.partial();

export type CreatepreventiveInput = z.infer<typeof createpreventiveSchema>;
export type UpdatepreventiveInput = z.infer<typeof updatepreventiveSchema>;

// Aliases for consistency
export const createPreventivoSchema = createpreventiveSchema;
export const updatePreventivoSchema = updatepreventiveSchema;
export type CreatePreventivoInput = CreatepreventiveInput;
export type UpdatePreventivoInput = UpdatepreventiveInput;
export const createPreventiveSchema = createpreventiveSchema;
export const updatePreventiveSchema = updatepreventiveSchema;
export type CreatePreventiveInput = CreatepreventiveInput;
export type UpdatePreventiveInput = UpdatepreventiveInput;
