"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  queryOptions,
} from "@tanstack/react-query";
import { emailKeys, preventivoKeys, reminderKeys } from "@/lib/query/keys";
import { reminderService, ReminderFilters } from "@/services/reminder.service";
import { CreateReminderInput, UpdateReminderInput } from "@/schemas/reminder";

export const reminderQueries = {
  list: (filters?: ReminderFilters) =>
    queryOptions({
      queryKey: reminderKeys.list(filters),
      queryFn: () => reminderService.getAll(filters),
    }),
  detail: (id: number) =>
    queryOptions({
      queryKey: reminderKeys.detail(id),
      queryFn: () => reminderService.getById(id),
      enabled: !isNaN(id) && id > 0,
    }),
};

export function useReminders(filters?: ReminderFilters) {
  return useQuery(reminderQueries.list(filters));
}

export function useCreateReminder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateReminderInput) =>
      reminderService.create(payload),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: reminderKeys.lists() });
      queryClient.invalidateQueries({ queryKey: emailKeys.lists() });
    },
  });
}

export function useUpdateReminder() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateReminderInput }) =>
      reminderService.update(id, data),
    onSettled: (_data, _err, { id }) => {
      queryClient.invalidateQueries({ queryKey: reminderKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: reminderKeys.lists() });
    },
  });
}

export function useProcessFollowups() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => reminderService.processDue(),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: reminderKeys.lists() });
      queryClient.invalidateQueries({ queryKey: emailKeys.lists() });
      queryClient.invalidateQueries({ queryKey: preventivoKeys.lists() });
    },
  });
}
