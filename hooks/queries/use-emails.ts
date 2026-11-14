"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  queryOptions,
} from "@tanstack/react-query";
import { emailKeys, preventivoKeys } from "@/lib/query/keys";
import { emailService, EmailFilters } from "@/services/email.service";
import { CreateEmailInput } from "@/schemas/email";

export const emailQueries = {
  list: (filters?: EmailFilters) =>
    queryOptions({
      queryKey: emailKeys.list(filters),
      queryFn: () => emailService.getAll(filters),
    }),
  detail: (id: number) =>
    queryOptions({
      queryKey: emailKeys.detail(id),
      queryFn: () => emailService.getById(id),
      enabled: !isNaN(id) && id > 0,
    }),
};

export function useEmails(filters?: EmailFilters) {
  return useQuery(emailQueries.list(filters));
}

export function useSendEmail() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateEmailInput) => emailService.create(payload),
    onSettled: (_data, _err, variables) => {
      queryClient.invalidateQueries({ queryKey: emailKeys.lists() });
      queryClient.invalidateQueries({
        queryKey: preventivoKeys.detail(variables.preventiveId),
      });
      queryClient.invalidateQueries({ queryKey: preventivoKeys.lists() });
    },
  });
}
