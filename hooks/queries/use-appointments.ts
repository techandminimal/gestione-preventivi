"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  queryOptions,
} from "@tanstack/react-query";
import { appointmentKeys } from "@/lib/query/keys";
import { appointmentService } from "@/services/appointment.service";
import type { AppointmentFilters } from "@/types/appointment";
import type {
  CreateAppointmentInput,
  UpdateAppointmentInput,
} from "@/schemas/appointment";

export const appointmentQueries = {
  list: (filters?: AppointmentFilters) =>
    queryOptions({
      queryKey: appointmentKeys.list(filters),
      queryFn: () => appointmentService.getAll(filters),
    }),
};

export function useAppointments(filters?: AppointmentFilters) {
  return useQuery(appointmentQueries.list(filters));
}

export function useCreateAppointment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateAppointmentInput) =>
      appointmentService.create(payload),
    onSuccess: (newApt) => {
      queryClient.setQueryData(appointmentKeys.detail(newApt.id), newApt);
      queryClient.invalidateQueries({ queryKey: appointmentKeys.lists() });
    },
  });
}

export function useUpdateAppointment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number;
      data: UpdateAppointmentInput;
    }) => appointmentService.update(id, data),
    onSuccess: (updated) => {
      queryClient.setQueryData(appointmentKeys.detail(updated.id), updated);
      queryClient.invalidateQueries({ queryKey: appointmentKeys.lists() });
    },
  });
}

export function useDeleteAppointment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => appointmentService.delete(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: appointmentKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: appointmentKeys.lists() });
    },
  });
}
