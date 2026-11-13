import apiClient from "@/lib/axios";
import { Commercial } from "@/types/commercial";
import { CreateCommercialInput, UpdateCommercialInput } from "@/schemas/commercial";

export const commercialService = {
  async getAll(): Promise<Commercial[]> {
    const { data } = await apiClient.get<Commercial[]>("/commercial");
    return data;
  },

  async getById(id: string): Promise<Commercial> {
    const { data } = await apiClient.get<Commercial>(`/commercial/${id}`);
    return data;
  },

  async create(payload: CreateCommercialInput): Promise<Commercial> {
    const { data } = await apiClient.post<Commercial>("/commercial", payload);
    return data;
  },

  async update(id: string, payload: UpdateCommercialInput): Promise<Commercial> {
    const { data } = await apiClient.put<Commercial>(`/commercial/${id}`, payload);
    return data;
  },

  async delete(id: string): Promise<{ message: string }> {
    const { data } = await apiClient.delete<{ message: string }>(`/commercial/${id}`);
    return data;
  },
};

export default commercialService;
