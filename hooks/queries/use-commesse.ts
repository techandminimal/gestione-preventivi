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

export interface CommessaPhaseItem {
  id?: number;
  key: string;
  label: string;
  position?: number;
}

export function useCommessaPhases() {
  return useQuery<CommessaPhaseItem[]>({
    queryKey: ["commessa-phases"],
    queryFn: async () => {
      const res = await fetch("/api/commessa/phases");
      if (!res.ok) throw new Error("Errore nel caricamento delle fasi");
      return res.json();
    },
  });
}

export function useSaveCommessaPhases() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (phases: CommessaPhaseItem[]) => {
      const res = await fetch("/api/commessa/phases", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phases }),
      });
      if (!res.ok) throw new Error("Errore nel salvataggio delle fasi");
      return res.json() as Promise<CommessaPhaseItem[]>;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["commessa-phases"] });
    },
  });
}
