import React from "react";
import { cn } from "@/lib/utils";

type GlassPanelVariant = "card" | "elevated" | "shell" | "subtle";

export interface GlassPanelProps extends React.HTMLAttributes<HTMLElement> {
  as?: "div" | "section" | "aside" | "header" | "main" | "article";
  variant?: GlassPanelVariant;
  interactive?: boolean;
  children: React.ReactNode;
}

const variantClasses: Record<GlassPanelVariant, string> = {
  shell:
    "bg-[rgba(13,18,36,0.72)] backdrop-blur-2xl border border-[var(--border)] rounded-3xl shadow-[var(--shadow-glass)]",
  card:
    "bg-[var(--surface)] border border-[var(--border)] rounded-2xl",
  elevated:
    "bg-[var(--surface-elevated)] border border-[var(--border-strong)] rounded-2xl",
  subtle:
    "bg-[rgba(255,255,255,0.025)] border border-[var(--border)] rounded-xl",
};

export function GlassPanel({
  as: Component = "div",
  variant = "card",
  interactive = false,
  className,
  children,
  ...props
}: GlassPanelProps) {
  return (
    <Component
      className={cn(
        variantClasses[variant],
        interactive &&
          "transition-all duration-200 ease-out hover:bg-[var(--surface-elevated)] hover:border-[var(--border-strong)] hover:-translate-y-px",
        className
      )}
      {...props}
    >
      {children}
    </Component>
  );
}
