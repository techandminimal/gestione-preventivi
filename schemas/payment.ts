import { z } from "zod";
import { PAYMENT_STATUSES, INSTALLMENT_TYPES } from "@/types/payment";

export const paymentStatusSchema = z.enum(PAYMENT_STATUSES);
export const installmentTypeSchema = z.enum(INSTALLMENT_TYPES);

export const createPaymentRecordSchema = z.object({
  preventiveId: z.number().int().positive({ error: "Commessa obbligatoria" }),
  installmentType: installmentTypeSchema.default("acconto"),
  amountExpected: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, { error: "Formato importo previsto non valido" }),
  amountPaid: z
    .string()
    .regex(/^\d+(\.\d{1,2})?$/, { error: "Formato importo incassato non valido" })
    .default("0.00"),
  dueDate: z.coerce.date().optional().nullable(),
  paidAt: z.coerce.date().optional().nullable(),
  status: paymentStatusSchema.default("in_attesa"),
  invoiceReference: z
    .string()
    .trim()
    .max(150, { error: "Riferimento fattura troppo lungo" })
    .optional()
    .nullable(),
  paymentMethod: z.string().trim().default("bonifico").optional().nullable(),
  notes: z.string().trim().optional().nullable(),
});

export const updatePaymentRecordSchema = createPaymentRecordSchema.partial();

export type CreatePaymentRecordInput = z.infer<typeof createPaymentRecordSchema>;
export type UpdatePaymentRecordInput = z.infer<typeof updatePaymentRecordSchema>;
