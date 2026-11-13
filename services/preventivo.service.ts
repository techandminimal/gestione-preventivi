import apiClient from "@/lib/axios";
import { Preventivo } from "@/types/preventivo";
import { CreatePreventivoInput, UpdatePreventivoInput } from "@/schemas/preventivo";

export interface PreventivoFilters {
  customerId?: number;
  commercialId?: string;
}

export const preventivoService = {
  async getAll(filters?: PreventivoFilters): Promise<Preventivo[]> {
    const { data } = await apiClient.get<Preventivo[]>("/preventivo", {
      params: filters,
    });
    return data;
  },

  async getById(id: number): Promise<Preventivo> {
    const { data } = await apiClient.get<Preventivo>(`/preventivo/${id}`);
    return data;
  },

  async create(payload: CreatePreventivoInput): Promise<Preventivo> {
    const { data } = await apiClient.post<Preventivo>("/preventivo", payload);
    return data;
  },

  async update(id: number, payload: UpdatePreventivoInput): Promise<Preventivo> {
    const { data } = await apiClient.put<Preventivo>(`/preventivo/${id}`, payload);
    return data;
  },

  async delete(id: number): Promise<{ message: string }> {
    const { data } = await apiClient.delete<{ message: string }>(`/preventivo/${id}`);
    return data;
  },
};

export default preventivoService;
