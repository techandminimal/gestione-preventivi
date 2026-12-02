import { pool } from "@/lib/db";

// Genera codici commessa COM-AAAA-NNN; se la query fallisce usa un suffisso casuale.
export async function generateCommessaCode(
  year = new Date().getFullYear()
): Promise<string> {
  const prefix = `COM-${year}-`;
  try {
    const result = await pool.query(
      `SELECT COALESCE(MAX(NULLIF(regexp_replace(code, '^COM-[0-9]{4}-', ''), '')::integer), 0) AS "lastNumber"
       FROM commessa
       WHERE code LIKE $1`,
      [`${prefix}%`]
    );

    const lastNumber = Number(result.rows[0]?.lastNumber ?? 0);
    return `${prefix}${String(lastNumber + 1).padStart(3, "0")}`;
  } catch {
    const fallbackRandom = Math.floor(100 + Math.random() * 900);
    return `${prefix}${fallbackRandom}`;
  }
}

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
  const marginPercent =
    revenue > 0 ? Math.round((netMargin / revenue) * 1000) / 10 : 0;

  return {
    revenue,
    supplierCost,
    installationCost,
    totalCosts,
    netMargin,
    marginPercent,
  };
}
