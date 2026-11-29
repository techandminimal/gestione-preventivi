import apiClient from "@/lib/axios";
import type { PaymentRecordWithRelations, PaymentRecord } from "@/types/payment";
import type {
  CreatePaymentRecordInput,
  UpdatePaymentRecordInput,
} from "@/schemas/payment";

export const paymentService = {
  async getAll(filters?: { commessaId?: number; status?: string }): Promise<PaymentRecordWithRelations[]> {
    const { data } = await apiClient.get<PaymentRecordWithRelations[]>("/payment", {
      params: filters,
    });
    return data;
  },

  async create(payload: CreatePaymentRecordInput): Promise<PaymentRecord> {
    const { data } = await apiClient.post<PaymentRecord>("/payment", payload);
    return data;
  },

  async update(id: number, payload: UpdatePaymentRecordInput): Promise<PaymentRecord> {
    const { data } = await apiClient.put<PaymentRecord>(`/payment/${id}`, payload);
    return data;
  },

  async delete(id: number): Promise<{ message: string }> {
    const { data } = await apiClient.delete<{ message: string }>(`/payment/${id}`);
    return data;
  },
};

export default paymentService;
