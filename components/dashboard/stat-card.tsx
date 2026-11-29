import React from "react";
import type { StatCardProps } from "@/types/components";

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  iconBgColor = "bg-[#f5f6f8] text-[#11141a]",
}: StatCardProps) {
  return (
    <div className="surface-card p-5 flex flex-col justify-between">
      <div className="flex items-start justify-between">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconBgColor}`}
        >
          {icon}
        </div>
      </div>

      <div className="mt-4">
        <p className="text-xs font-semibold text-[#667085] uppercase tracking-wider">
          {title}
        </p>
        <p className="text-2xl font-bold text-[#11141a] mt-1 tabular-nums">
          {value}
        </p>
        {subtitle && (
          <p className="text-xs text-[#667085] mt-1">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
