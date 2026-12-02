import type { CommessaMarginResult } from "@/types";

export type { CommessaMarginResult };

function toNumber(value: string | number | null | undefined): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = parseFloat(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export function calculateCommessaMargin(
  revenueInput: string | number | null | undefined,
  supplierCostInput: string | number | null | undefined,
  installationCostInput: string | number | null | undefined
): CommessaMarginResult {
  const revenue = toNumber(revenueInput);
  const supplierCost = toNumber(supplierCostInput);
  const installationCost = toNumber(installationCostInput);
  const totalCosts = supplierCost + installationCost;
  const netMargin = revenue - totalCosts;
  const marginPercent = revenue > 0 ? Math.round((netMargin / revenue) * 1000) / 10 : 0;

  return {
    revenue,
    supplierCost,
    installationCost,
    totalCosts,
    netMargin,
    marginPercent,
  };
}
