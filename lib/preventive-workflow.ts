export const PREVENTIVE_STATUSES = [
  "draft",
  "sent",
  "accepted",
  "rejected",
  "cancelled",
  "failed",
] as const;

import type { PreventiveStatus } from "@/types/preventive";
export type { PreventiveStatus } from "@/types/preventive";

export function canRespondToPreventive(status: PreventiveStatus): boolean {
  return status === "sent";
}
