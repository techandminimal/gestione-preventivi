"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { priceListService } from "@/services/price-list.service";
import type { PriceListPayload } from "@/types/price-list";
import { priceListKeys } from "@/lib/query/keys";

export type { PriceListPayload };

export function usePriceList() {
  return useQuery({
    queryKey: priceListKeys.lists(),
    queryFn: () => priceListService.getAll(),
  });
}

export function useCreatePriceListItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: PriceListPayload) => priceListService.create(payload),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: priceListKeys.lists() });
    },
  });
}

export function useUpdatePriceListItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: number; payload: PriceListPayload }) =>
      priceListService.update(id, payload),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: priceListKeys.lists() });
    },
  });
}

export function useDeletePriceListItem() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => priceListService.remove(id),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: priceListKeys.lists() });
    },
  });
}

export function usePriceListCategories() {
  return useQuery({
    queryKey: [...priceListKeys.all, "categories"] as const,
    queryFn: () => priceListService.getCategories(),
  });
}

export function useCreatePriceListCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => priceListService.createCategory(name),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: [...priceListKeys.all, "categories"] });
    },
  });
}

export function useRenamePriceListCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ oldName, newName }: { oldName: string; newName: string }) =>
      priceListService.renameCategory(oldName, newName),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: [...priceListKeys.all, "categories"] });
      queryClient.invalidateQueries({ queryKey: priceListKeys.lists() });
    },
  });
}

export function useDeletePriceListCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (name: string) => priceListService.deleteCategory(name),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: [...priceListKeys.all, "categories"] });
      queryClient.invalidateQueries({ queryKey: priceListKeys.lists() });
    },
  });
}
