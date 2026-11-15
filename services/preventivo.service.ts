import apiClient from "@/lib/axios";
import { Preventivo } from "@/types/preventive";
import { CreatePreventivoInput, UpdatePreventivoInput } from "@/schemas/preventive";

export interface PreventivoFilters {
  customerId?: number;
  commercialId?: string;
}

export const preventivoService = {
  async getAll(filters?: PreventivoFilters): Promise<Preventivo[]> {
    const { data } = await apiClient.get<Preventivo[]>("/preventive", {
      params: filters,
    });
    return data;
  },

  async getById(id: number): Promise<Preventivo> {
    const { data } = await apiClient.get<Preventivo>(`/preventive/${id}`);
    return data;
  },

  async create(payload: CreatePreventivoInput): Promise<Preventivo> {
    const { data } = await apiClient.post<Preventivo>("/preventive", payload);
    return data;
  },

  async update(
    id: number,
    payload: UpdatePreventivoInput & { resendEmail?: boolean }
  ): Promise<Preventivo> {
    const { data } = await apiClient.put<Preventivo>(`/preventive/${id}`, payload);
    return data;
  },

  async delete(id: number): Promise<{ message: string }> {
    const { data } = await apiClient.delete<{ message: string }>(`/preventive/${id}`);
    return data;
  },
};

export default preventivoService;
