import React from "react";
import type { StatCardProps } from "@/types/components";
import { cn } from "@/lib/utils";

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  iconBgColor = "bg-[#4F7FEA]/18 text-[#93B4FF] border border-[#4F7FEA]/30",
}: StatCardProps) {
  return (
    <div className="stat-card surface-card p-5 flex flex-col justify-between transition-all duration-200 ease-out hover:-translate-y-px">
      <div className="flex items-start justify-between">
        <div
          className={cn(
            "w-10 h-10 rounded-xl flex items-center justify-center",
            iconBgColor
          )}
        >
          {icon}
        </div>
      </div>

      <div className="mt-4">
        <p className="text-xs font-medium text-[var(--text-muted)] uppercase tracking-wider">
          {title}
        </p>
        <p className="text-2xl font-semibold text-[var(--text-primary)] mt-1 tabular-nums">
          {value}
        </p>
        {subtitle && (
          <p className="text-xs text-[var(--text-muted)] mt-1">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
