import React from "react";
import { cn } from "@/lib/utils";

export type BadgeVariant = "default" | "accent" | "positive" | "negative" | "warning";

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  default:
    "bg-[var(--surface-elevated)] text-[var(--text-muted)] border border-[var(--border)]",
  accent:
    "bg-[#4F7FEA]/18 text-[#93B4FF] border border-[#4F7FEA]/35",
  positive:
    "bg-[#34D399]/15 text-[var(--positive)] border border-[#34D399]/30",
  negative:
    "bg-[#F0626A]/15 text-[var(--negative)] border border-[#F0626A]/30",
  warning:
    "bg-amber-400/15 text-amber-300 border border-amber-400/30",
};

export function Badge({
  variant = "default",
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium tabular-nums",
        variantClasses[variant],
        className
      )}
      {...props}
    />
  );
}
