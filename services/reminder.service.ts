import apiClient from "@/lib/axios";
import { Reminder } from "@/types/reminder";
import { CreateReminderInput, UpdateReminderInput } from "@/schemas/reminder";

export interface ReminderFilters {
  preventivoId?: number;
  commercialId?: string;
  status?: string;
}

export const reminderService = {
  async getAll(filters?: ReminderFilters): Promise<Reminder[]> {
    const { data } = await apiClient.get<Reminder[]>("/reminder", {
      params: filters,
    });
    return data;
  },

  async getById(id: number): Promise<Reminder> {
    const { data } = await apiClient.get<Reminder>(`/reminder/${id}`);
    return data;
  },

  async create(payload: CreateReminderInput): Promise<Reminder> {
    const { data } = await apiClient.post<Reminder>("/reminder", payload);
    return data;
  },

  async update(id: number, payload: UpdateReminderInput): Promise<Reminder> {
    const { data } = await apiClient.put<Reminder>(`/reminder/${id}`, payload);
    return data;
  },

  async delete(id: number): Promise<{ message: string }> {
    const { data } = await apiClient.delete<{ message: string }>(`/reminder/${id}`);
    return data;
  },
};

export default reminderService;
