import apiClient from "@/lib/axios";
import type {
  AppointmentWithRelations,
  AppointmentFilters,
} from "@/types/appointment";
import type {
  CreateAppointmentInput,
  UpdateAppointmentInput,
} from "@/schemas/appointment";

export const appointmentService = {
  async getAll(
    filters?: AppointmentFilters
  ): Promise<AppointmentWithRelations[]> {
    const { data } = await apiClient.get<AppointmentWithRelations[]>(
      "/appointment",
      { params: filters }
    );
    return data;
  },

  async create(payload: CreateAppointmentInput): Promise<AppointmentWithRelations> {
    const { data } = await apiClient.post<AppointmentWithRelations>(
      "/appointment",
      payload
    );
    return data;
  },

  async update(
    id: number,
    payload: UpdateAppointmentInput
  ): Promise<AppointmentWithRelations> {
    const { data } = await apiClient.put<AppointmentWithRelations>(
      `/appointment/${id}`,
      payload
    );
    return data;
  },

  async delete(id: number): Promise<{ message: string }> {
    const { data } = await apiClient.delete<{ message: string }>(
      `/appointment/${id}`
    );
    return data;
  },
};

export default appointmentService;
