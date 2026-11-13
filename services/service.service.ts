import apiClient from "@/lib/axios";
import { Service } from "@/types/service";
import { CreateServiceInput, UpdateServiceInput } from "@/schemas/service";

export interface ServiceFilters {
  preventivoId?: number;
}

export const serviceService = {
  async getAll(filters?: ServiceFilters): Promise<Service[]> {
    const { data } = await apiClient.get<Service[]>("/service", {
      params: filters,
    });
    return data;
  },

  async getById(id: number): Promise<Service> {
    const { data } = await apiClient.get<Service>(`/service/${id}`);
    return data;
  },

  async create(payload: CreateServiceInput): Promise<Service> {
    const { data } = await apiClient.post<Service>("/service", payload);
    return data;
  },

  async update(id: number, payload: UpdateServiceInput): Promise<Service> {
    const { data } = await apiClient.put<Service>(`/service/${id}`, payload);
    return data;
  },

  async delete(id: number): Promise<{ message: string }> {
    const { data } = await apiClient.delete<{ message: string }>(`/service/${id}`);
    return data;
  },
};

export default serviceService;
