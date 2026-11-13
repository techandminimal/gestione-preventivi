import apiClient from "@/lib/axios";
import { Customer } from "@/types/customer";
import { CreateCustomerInput, UpdateCustomerInput } from "@/schemas/customer";

export const customerService = {
  async getAll(): Promise<Customer[]> {
    const { data } = await apiClient.get<Customer[]>("/customer");
    return data;
  },

  async getById(id: number): Promise<Customer> {
    const { data } = await apiClient.get<Customer>(`/customer/${id}`);
    return data;
  },

  async create(payload: CreateCustomerInput): Promise<Customer> {
    const { data } = await apiClient.post<Customer>("/customer", payload);
    return data;
  },

  async update(id: number, payload: UpdateCustomerInput): Promise<Customer> {
    const { data } = await apiClient.put<Customer>(`/customer/${id}`, payload);
    return data;
  },

  async delete(id: number): Promise<{ message: string }> {
    const { data } = await apiClient.delete<{ message: string }>(`/customer/${id}`);
    return data;
  },
};

export default customerService;
