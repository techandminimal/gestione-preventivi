"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  queryOptions,
} from "@tanstack/react-query";
import { paymentKeys } from "@/lib/query/keys";
import { paymentService } from "@/services/payment.service";
import type {
  CreatePaymentRecordInput,
  UpdatePaymentRecordInput,
} from "@/schemas/payment";

export const paymentQueries = {
  list: (filters?: { commessaId?: number; status?: string }) =>
    queryOptions({
      queryKey: paymentKeys.list(filters),
      queryFn: () => paymentService.getAll(filters),
    }),
};

export function usePayments(filters?: { commessaId?: number; status?: string }) {
  return useQuery(paymentQueries.list(filters));
}

export function useCreatePayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreatePaymentRecordInput) => paymentService.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentKeys.lists() });
    },
  });
}

export function useUpdatePayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number;
      data: UpdatePaymentRecordInput;
    }) => paymentService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentKeys.lists() });
    },
  });
}

export function useDeletePayment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: number) => paymentService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentKeys.lists() });
    },
  });
}
