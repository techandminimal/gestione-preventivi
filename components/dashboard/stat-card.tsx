import React from "react";
import type { StatCardProps } from "@/types/components";

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  iconBgColor = "bg-[#2563eb]/20 text-[#93c5fd] border border-[#60a5fa]/30",
}: StatCardProps) {
  return (
    <div className="stat-card surface-card p-5 flex flex-col justify-between">
      <div className="flex items-start justify-between">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center ${iconBgColor}`}
        >
          {icon}
        </div>
      </div>

      <div className="mt-4">
        <p className="text-xs font-semibold text-[#93b4dc] uppercase tracking-wider">
          {title}
        </p>
        <p className="text-2xl font-bold text-[#f8fafc] mt-1 tabular-nums">
          {value}
        </p>
        {subtitle && (
          <p className="text-xs text-[#93b4dc] mt-1">{subtitle}</p>
        )}
      </div>
    </div>
  );
}
