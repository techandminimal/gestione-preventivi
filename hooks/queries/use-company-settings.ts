"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/axios";
import type { CompanySettingsInput } from "@/schemas/company-settings";

export interface CompanySettingsData extends CompanySettingsInput {
  id: number;
}

const COMPANY_SETTINGS_KEY = ["company-settings"] as const;

export function useCompanySettings() {
  return useQuery({
    queryKey: COMPANY_SETTINGS_KEY,
    queryFn: async () => {
      const { data } = await apiClient.get<CompanySettingsData>("/company-settings");
      return data;
    },
  });
}

export function useUpdateCompanySettings() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CompanySettingsInput) => {
      const { data } = await apiClient.put<CompanySettingsData>("/company-settings", payload);
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(COMPANY_SETTINGS_KEY, data);
    },
  });
}
