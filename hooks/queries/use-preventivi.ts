"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  queryOptions,
} from "@tanstack/react-query";
import { preventivoKeys } from "@/lib/query/keys";
import {
  preventivoService,
  PreventivoFilters,
} from "@/services/preventivo.service";
import { Preventivo } from "@/types/preventivo";
import { UpdatePreventivoInput } from "@/schemas/preventivo";

/* -------------------------------------------------------------------------- */
/*                       Query Options Factories (TanStack v5)                */
/* -------------------------------------------------------------------------- */

export const preventivoQueries = {
  list: (filters?: PreventivoFilters) =>
    queryOptions({
      queryKey: preventivoKeys.list(filters),
      queryFn: () => preventivoService.getAll(filters),
    }),
  detail: (id: number) =>
    queryOptions({
      queryKey: preventivoKeys.detail(id),
      queryFn: () => preventivoService.getById(id),
      enabled: !isNaN(id) && id > 0,
    }),
};

/* -------------------------------------------------------------------------- */
/*                                Query Hooks                                 */
/* -------------------------------------------------------------------------- */

export function usePreventivi(filters?: PreventivoFilters) {
  return useQuery(preventivoQueries.list(filters));
}

export function usePreventivo(id: number) {
  return useQuery(preventivoQueries.detail(id));
}

/* -------------------------------------------------------------------------- */
/*                              Mutation Hooks                                */
/* -------------------------------------------------------------------------- */

export function useCreatePreventivo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: preventivoService.create,
    onSuccess: (newPreventivo) => {
      queryClient.setQueryData(preventivoKeys.detail(newPreventivo.id), newPreventivo);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: preventivoKeys.lists() });
    },
  });
}

export function useUpdatePreventivo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number;
      data: UpdatePreventivoInput & { resendEmail?: boolean };
    }) => preventivoService.update(id, data),
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey: preventivoKeys.detail(id) });
      await queryClient.cancelQueries({ queryKey: preventivoKeys.lists() });

      const previousPreventivo = queryClient.getQueryData<Preventivo>(
        preventivoKeys.detail(id)
      );
      const previousLists = queryClient.getQueriesData<Preventivo[]>({
        queryKey: preventivoKeys.lists(),
      });

      queryClient.setQueryData<Preventivo>(preventivoKeys.detail(id), (old) => {
        if (!old) return undefined;
        return {
          ...old,
          ...data,
          status: data.status ?? old.status,
          totalAmount: data.totalAmount ?? old.totalAmount,
        };
      });

      queryClient.setQueriesData<Preventivo[]>(
        { queryKey: preventivoKeys.lists() },
        (old) => {
          if (!old) return [];
          return old.map((item) =>
            item.id === id
              ? {
                  ...item,
                  ...data,
                  status: data.status ?? item.status,
                  totalAmount: data.totalAmount ?? item.totalAmount,
                }
              : item
          );
        }
      );

      return { previousPreventivo, previousLists };
    },
    onError: (_err, { id }, context) => {
      if (context?.previousPreventivo) {
        queryClient.setQueryData(preventivoKeys.detail(id), context.previousPreventivo);
      }
      if (context?.previousLists) {
        for (const [key, data] of context.previousLists) {
          queryClient.setQueryData(key, data);
        }
      }
    },
    onSettled: (_data, _err, { id }) => {
      queryClient.invalidateQueries({ queryKey: preventivoKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: preventivoKeys.lists() });
    },
  });
}

export function useDeletePreventivo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => preventivoService.delete(id),
    onMutate: async (id: number) => {
      await queryClient.cancelQueries({ queryKey: preventivoKeys.lists() });
      await queryClient.cancelQueries({ queryKey: preventivoKeys.detail(id) });

      const previousLists = queryClient.getQueriesData<Preventivo[]>({
        queryKey: preventivoKeys.lists(),
      });

      queryClient.setQueriesData<Preventivo[]>(
        { queryKey: preventivoKeys.lists() },
        (old) => (old ? old.filter((item) => item.id !== id) : [])
      );

      return { previousLists };
    },
    onError: (_err, _id, context) => {
      if (context?.previousLists) {
        for (const [key, data] of context.previousLists) {
          queryClient.setQueryData(key, data);
        }
      }
    },
    onSettled: (_data, _err, id) => {
      queryClient.removeQueries({ queryKey: preventivoKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: preventivoKeys.lists() });
    },
  });
}
