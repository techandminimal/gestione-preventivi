import apiClient from "@/lib/axios";
import type {
  PriceListCategory,
  PriceListItem,
  PriceListPayload,
} from "@/types/price-list";

export const priceListService = {
  getAll: async () => {
    const { data } = await apiClient.get<PriceListItem[]>("/price-list");
    return data;
  },
  create: async (payload: PriceListPayload) => {
    const { data } = await apiClient.post<PriceListItem>("/price-list", payload);
    return data;
  },
  update: async (id: number, payload: PriceListPayload) => {
    const { data } = await apiClient.put<PriceListItem>(`/price-list/${id}`, payload);
    return data;
  },
  remove: async (id: number) => {
    await apiClient.delete(`/price-list/${id}`);
    return id;
  },
  getCategories: async () => {
    const { data } = await apiClient.get<PriceListCategory[]>("/price-list/categories");
    return data;
  },
  createCategory: async (name: string) => {
    const { data } = await apiClient.post<PriceListCategory>("/price-list/categories", { name });
    return data;
  },
  renameCategory: async (oldName: string, newName: string) => {
    const { data } = await apiClient.put<PriceListCategory>("/price-list/categories", {
      oldName,
      newName,
    });
    return data;
  },
  deleteCategory: async (name: string) => {
    await apiClient.delete(`/price-list/categories?name=${encodeURIComponent(name)}`);
    return name;
  },
};
