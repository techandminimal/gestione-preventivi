import apiClient from "@/lib/axios";
import {
  Commessa,
  CommessaWithRelations,
  CommessaFilters,
} from "@/types/commessa";
import {
  CreateCommessaInput,
  UpdateCommessaInput,
} from "@/schemas/commessa";

export const commessaService = {
  async getAll(filters?: CommessaFilters): Promise<CommessaWithRelations[]> {
    const { data } = await apiClient.get<CommessaWithRelations[]>("/commessa", {
      params: filters,
    });
    return data;
  },

  async getById(id: number): Promise<CommessaWithRelations> {
    const { data } = await apiClient.get<CommessaWithRelations>(`/commessa/${id}`);
    return data;
  },

  async create(payload: CreateCommessaInput): Promise<Commessa> {
    const { data } = await apiClient.post<Commessa>("/commessa", payload);
    return data;
  },

  async update(id: number, payload: UpdateCommessaInput): Promise<Commessa> {
    const { data } = await apiClient.put<Commessa>(`/commessa/${id}`, payload);
    return data;
  },

  async delete(id: number): Promise<{ message: string }> {
    const { data } = await apiClient.delete<{ message: string }>(`/commessa/${id}`);
    return data;
  },
};

export default commessaService;
