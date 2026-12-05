"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/services/api-client";
import { priceListKeys } from "@/lib/query/keys";
import type { PriceListItem } from "@/types/price-list";

export interface PriceListPayload {
  name: string;
  description: string;
  practicalBenefit: string;
  category: string;
  unitPrice: number;
  unit: string;
  isActive: boolean;
}

export function usePriceList() {
  return useQuery({
    queryKey: priceListKeys.lists(),
    queryFn: async () => {
      const { data } = await apiClient.get<PriceListItem[]>("/price-list");
      return data;
    },
  });
}

export function useCreatePriceListItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: PriceListPayload) => {
      const { data } = await apiClient.post<PriceListItem>("/price-list", payload);
      return data;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: priceListKeys.lists() });
    },
  });
}

export function useUpdatePriceListItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, payload }: { id: number; payload: PriceListPayload }) => {
      const { data } = await apiClient.put<PriceListItem>(`/price-list/${id}`, payload);
      return data;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: priceListKeys.lists() });
    },
  });
}

export function useDeletePriceListItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      await apiClient.delete(`/price-list/${id}`);
      return id;
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: priceListKeys.lists() });
    },
  });
}
