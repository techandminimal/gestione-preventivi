import React from "react";
import type { StatCardProps } from "@/types/components";

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  iconBgColor = "bg-blue-50 text-blue-600",
}: StatCardProps) {
  return (
    <div
      className="surface-card p-5"
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">
            {title}
          </p>
          <p className="text-2xl font-bold text-slate-900 mt-1 tabular-nums">
            {value}
          </p>
          {subtitle && (
            <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
              {subtitle}
            </p>
          )}
        </div>
        <div className={`p-3 rounded-xl ${iconBgColor}`}>{icon}</div>
      </div>
    </div>
  );
}
