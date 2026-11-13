"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  queryOptions,
} from "@tanstack/react-query";
import { customerKeys } from "@/lib/query/keys";
import { customerService } from "@/services/customer.service";
import { Customer } from "@/types/customer";
import { UpdateCustomerInput } from "@/schemas/customer";

/* -------------------------------------------------------------------------- */
/*                       Query Options Factories (TanStack v5)                */
/* -------------------------------------------------------------------------- */

export const customerQueries = {
  list: (filters?: Record<string, unknown>) =>
    queryOptions({
      queryKey: customerKeys.list(filters),
      queryFn: () => customerService.getAll(),
    }),
  detail: (id: number) =>
    queryOptions({
      queryKey: customerKeys.detail(id),
      queryFn: () => customerService.getById(id),
      enabled: !isNaN(id) && id > 0,
    }),
};

/* -------------------------------------------------------------------------- */
/*                                Query Hooks                                 */
/* -------------------------------------------------------------------------- */

export function useCustomers(filters?: Record<string, unknown>) {
  return useQuery(customerQueries.list(filters));
}

export function useCustomer(id: number) {
  return useQuery(customerQueries.detail(id));
}

/* -------------------------------------------------------------------------- */
/*                              Mutation Hooks                                */
/* -------------------------------------------------------------------------- */

export function useCreateCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: customerService.create,
    onSuccess: (newCustomer) => {
      // Inserisce subito il record nella cache di dettaglio
      queryClient.setQueryData(customerKeys.detail(newCustomer.id), newCustomer);
    },
    onSettled: () => {
      // Invalida le liste per ricaricare l'elenco aggiornato
      queryClient.invalidateQueries({ queryKey: customerKeys.lists() });
    },
  });
}

export function useUpdateCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: number; data: UpdateCustomerInput }) =>
      customerService.update(id, data),
    onMutate: async ({ id, data }) => {
      await queryClient.cancelQueries({ queryKey: customerKeys.detail(id) });
      await queryClient.cancelQueries({ queryKey: customerKeys.lists() });

      const previousCustomer = queryClient.getQueryData<Customer>(
        customerKeys.detail(id)
      );
      const previousCustomerLists = queryClient.getQueriesData<Customer[]>({
        queryKey: customerKeys.lists(),
      });

      // Update ottimistico del dettaglio
      queryClient.setQueryData<Customer>(customerKeys.detail(id), (old) => {
        if (!old) return undefined;
        return {
          ...old,
          ...data,
          phone: data.phone !== undefined ? data.phone : old.phone,
          vatNumber: data.vatNumber !== undefined ? data.vatNumber : old.vatNumber,
        };
      });

      // Update ottimistico in tutte le liste attive
      queryClient.setQueriesData<Customer[]>(
        { queryKey: customerKeys.lists() },
        (old) => {
          if (!old) return [];
          return old.map((item) =>
            item.id === id
              ? {
                  ...item,
                  ...data,
                  phone: data.phone !== undefined ? data.phone : item.phone,
                  vatNumber: data.vatNumber !== undefined ? data.vatNumber : item.vatNumber,
                }
              : item
          );
        }
      );

      return { previousCustomer, previousCustomerLists };
    },
    onError: (_err, { id }, context) => {
      if (context?.previousCustomer) {
        queryClient.setQueryData(customerKeys.detail(id), context.previousCustomer);
      }
      if (context?.previousCustomerLists) {
        for (const [key, data] of context.previousCustomerLists) {
          queryClient.setQueryData(key, data);
        }
      }
    },
    onSettled: (_data, _err, { id }) => {
      queryClient.invalidateQueries({ queryKey: customerKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: customerKeys.lists() });
    },
  });
}

export function useDeleteCustomer() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => customerService.delete(id),
    onMutate: async (id: number) => {
      await queryClient.cancelQueries({ queryKey: customerKeys.lists() });
      await queryClient.cancelQueries({ queryKey: customerKeys.detail(id) });

      const previousCustomerLists = queryClient.getQueriesData<Customer[]>({
        queryKey: customerKeys.lists(),
      });

      // Rimozione immediata ottimistica dalla cache
      queryClient.setQueriesData<Customer[]>(
        { queryKey: customerKeys.lists() },
        (old) => (old ? old.filter((item) => item.id !== id) : [])
      );

      return { previousCustomerLists };
    },
    onError: (_err, _id, context) => {
      if (context?.previousCustomerLists) {
        for (const [key, data] of context.previousCustomerLists) {
          queryClient.setQueryData(key, data);
        }
      }
    },
    onSettled: (_data, _err, id) => {
      queryClient.removeQueries({ queryKey: customerKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: customerKeys.lists() });
    },
  });
}
