"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  queryOptions,
} from "@tanstack/react-query";
import { commessaKeys } from "@/lib/query/keys";
import { commessaService } from "@/services/commessa.service";
import type {
  CommessaFilters,
} from "@/types/commessa";
import type {
  CreateCommessaInput,
  UpdateCommessaInput,
} from "@/schemas/commessa";

export const commessaQueries = {
  list: (filters?: CommessaFilters) =>
    queryOptions({
      queryKey: commessaKeys.list(filters),
      queryFn: () => commessaService.getAll(filters),
    }),
  detail: (id: number) =>
    queryOptions({
      queryKey: commessaKeys.detail(id),
      queryFn: () => commessaService.getById(id),
      enabled: !isNaN(id) && id > 0,
    }),
};

export function useCommesse(filters?: CommessaFilters) {
  return useQuery(commessaQueries.list(filters));
}

export function useCommessa(id: number) {
  return useQuery(commessaQueries.detail(id));
}

export function useCreateCommessa() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateCommessaInput) => commessaService.create(payload),
    onSuccess: (newCommessa) => {
      queryClient.setQueryData(commessaKeys.detail(newCommessa.id), newCommessa);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: commessaKeys.lists() });
    },
  });
}

export function useUpdateCommessa() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number;
      data: UpdateCommessaInput;
    }) => commessaService.update(id, data),
    onSuccess: (updated) => {
      queryClient.setQueryData(commessaKeys.detail(updated.id), updated);
      queryClient.invalidateQueries({ queryKey: commessaKeys.lists() });
    },
  });
}

export function useDeleteCommessa() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => commessaService.delete(id),
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: commessaKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: commessaKeys.lists() });
    },
  });
}
