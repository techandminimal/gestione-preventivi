import apiClient from "@/lib/axios";
import { Email } from "@/types/email";
import { CreateEmailInput, UpdateEmailInput } from "@/schemas/email";

export interface EmailFilters {
  preventivoId?: number;
  commercialId?: string;
}

export const emailService = {
  async getAll(filters?: EmailFilters): Promise<Email[]> {
    const { data } = await apiClient.get<Email[]>("/email", {
      params: filters,
    });
    return data;
  },

  async getById(id: number): Promise<Email> {
    const { data } = await apiClient.get<Email>(`/email/${id}`);
    return data;
  },

  async create(payload: CreateEmailInput): Promise<Email> {
    const { data } = await apiClient.post<Email>("/email", payload);
    return data;
  },

  async update(id: number, payload: UpdateEmailInput): Promise<Email> {
    const { data } = await apiClient.put<Email>(`/email/${id}`, payload);
    return data;
  },

  async delete(id: number): Promise<{ message: string }> {
    const { data } = await apiClient.delete<{ message: string }>(`/email/${id}`);
    return data;
  },
};

export default emailService;
