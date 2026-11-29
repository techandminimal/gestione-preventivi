"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  queryOptions,
} from "@tanstack/react-query";
import { quoteRequestKeys } from "@/lib/query/keys";
import { quoteRequestService } from "@/services/quote-request.service";
import type {
  QuoteRequestFilters,
} from "@/types/quote-request";
import type {
  ClaimQuoteRequestInput,
  CloseQuoteRequestInput,
  UpdateQuoteRequestInput,
} from "@/schemas/quote-request";

export const quoteRequestQueries = {
  list: (filters?: QuoteRequestFilters) =>
    queryOptions({
      queryKey: quoteRequestKeys.list(filters),
      queryFn: () => quoteRequestService.getAll(filters),
    }),
};

export function useQuoteRequests(filters?: QuoteRequestFilters) {
  return useQuery(quoteRequestQueries.list(filters));
}

export function useClaimQuoteRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number;
      data?: ClaimQuoteRequestInput;
    }) => quoteRequestService.claim(id, data),
    onSuccess: (updated) => {
      queryClient.setQueryData(quoteRequestKeys.detail(updated.id), updated);
      queryClient.invalidateQueries({ queryKey: quoteRequestKeys.lists() });
    },
  });
}

export function useCloseQuoteRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number;
      data?: CloseQuoteRequestInput;
    }) => quoteRequestService.close(id, data),
    onSuccess: (updated) => {
      queryClient.setQueryData(quoteRequestKeys.detail(updated.id), updated);
      queryClient.invalidateQueries({ queryKey: quoteRequestKeys.lists() });
    },
  });
}

export function useUpdateQuoteRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: number;
      data: UpdateQuoteRequestInput;
    }) => quoteRequestService.update(id, data),
    onSuccess: (updated) => {
      queryClient.setQueryData(quoteRequestKeys.detail(updated.id), updated);
      queryClient.invalidateQueries({ queryKey: quoteRequestKeys.lists() });
    },
  });
}
